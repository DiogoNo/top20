// Baixa do Liquipedia (API MediaWiki pública) a foto e os dados do perfil de cada jogador da base.
// Uso: npm run liquipedia            (atualiza os dados; baixa só as fotos que ainda não existem)
//      npm run liquipedia -- --force (baixa todas as fotos de novo)
//
// Gera:
//   src/liquipedia.json  -> dados por jogador (nome, nascimento, país, funções, crédito da foto)
//   public/fotos/*.jpg   -> fotos (fora do git: são de uso pessoal/estudo, não têm licença livre)

import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { PLAYERS } from '../src/data.js';
import { ROOT, WIKI, api, fetchPages, fetchFiles, parseInfobox, exists, download } from './lib-liquipedia.mjs';

const OUT_JSON = `${ROOT}src/liquipedia.json`;
const FOTOS = `${ROOT}public/fotos`;
const FORCE = process.argv.includes('--force');
const THUMB = 256;

// "Russia" -> "RU" (tabela montada a partir do próprio Intl)
const dn = new Intl.DisplayNames('en', { type: 'region' });
const COUNTRY_CODE = {};
for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
  const cc = String.fromCharCode(a, b);
  // o primeiro código ganha (FR antes de FX "França metropolitana", RU antes de SU "União Soviética")
  // pula códigos obsoletos (DD -> DE, CS -> RS, VD -> VN), que o Intl exibe com o nome do país atual
  try { if (!Intl.getCanonicalLocales(`und-${cc}`)[0].endsWith(cc)) continue; } catch { continue; }
  try { const name = dn.of(cc)?.toLowerCase(); if (name && name !== cc.toLowerCase() && !COUNTRY_CODE[name]) COUNTRY_CODE[name] = cc; } catch { /* código inválido */ }
}
Object.assign(COUNTRY_CODE, {
  'united states': 'US', usa: 'US', 'united kingdom': 'GB', 'czech republic': 'CZ', czechia: 'CZ', kosovo: 'XK',
  'bosnia and herzegovina': 'BA', 'north macedonia': 'MK', macedonia: 'MK', 'south korea': 'KR', korea: 'KR', turkey: 'TR', türkiye: 'TR',
});

// "2002-7-18" -> "2002-07-18"; datas incompletas ("1999-??-??") ficam de fora
const birth = (d = '') => {
  const m = d.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : undefined;
};
const ROLE = (roles = '') => {
  const r = roles.toLowerCase().split(/\s*,\s*/);
  return r.includes('igl') ? 'IGL' : r[0] === 'awp' ? 'AWP' : r[0] ? 'Rifler' : undefined;
};

console.log(`${PLAYERS.length} jogadores na base`);

// 1) perfil de cada jogador
const profile = (pg, info) => ({
  page: `https://liquipedia.net/counterstrike/${encodeURIComponent(pg.title.replace(/ /g, '_'))}`,
  name: info.romanized_name || info.name || undefined,
  birthDate: birth(info.birth_date),
  country: COUNTRY_CODE[(info.country || '').toLowerCase()],
  role: ROLE(info.roles),
  roles: info.roles || undefined,
  team: info.team || undefined,
  since: (info.years_active || '').match(/\d{4}/)?.[0],
  imageFile: info.image || undefined,
});
const pages = await fetchPages(WIKI, PLAYERS.map((p) => p.nick));
const first = new Map(); // id -> { pg, info }
for (const p of PLAYERS) {
  const pg = pages.get(p.nick);
  const info = pg && parseInfobox(pg.text, 'player');
  if (info) first.set(p.id, { pg, info });
}

// 2) confere se o perfil é da pessoa certa. Vários nicks têm homônimos ("alex", "Zero", "ryu"):
//    a página sem sufixo pode ser de outro jogador. O time é a prova: no Liquipedia ele tem que bater
//    com o do app ("Vitality" ~ "Team Vitality") ou com o time da maioria do elenco (pega "WBT Academy" = "WhiteBIT Academy").
const norm = (s = '') => s.toLowerCase().replace(/^team /, '').replace(/ (esports|gaming|clan|club|academy)$/, '').replace(/[^a-z0-9]/g, '');
const votes = {};
for (const p of PLAYERS) {
  const t = first.get(p.id)?.info.team;
  if (t) { votes[p.team] ??= {}; votes[p.team][t] = (votes[p.team][t] || 0) + 1; }
}
const majority = Object.fromEntries(Object.entries(votes).map(([t, v]) => [t, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]]));
const sameTeam = (p, lpTeam) => !!lpTeam && [p.team, majority[p.team]].some((t) => {
  const a = norm(t), b = norm(lpTeam);
  return a && b && (a === b || a.includes(b) || b.includes(a));
});
// suspeito: time não bate E (a página avisa que há homônimo, ou o perfil não está ativo); ou nem achou perfil
const suspect = (p) => {
  const f = first.get(p.id);
  if (!f) return true;
  if (sameTeam(p, f.info.team)) return false;
  return /\{\{for\|/i.test(f.pg.text) || !/active/i.test(f.info.status || '');
};
const suspects = PLAYERS.filter(suspect);
console.log(`  ${first.size} perfis achados, ${suspects.length} para conferir (homônimos ou sem perfil)`);

// candidatos: páginas "Nick (…)" (ex.: "alex (Spanish player)", "Zero (Su Jingshen)")
const candidates = new Map();
for (const p of suspects) {
  const base = first.get(p.id)?.pg.title || p.nick.charAt(0).toUpperCase() + p.nick.slice(1);
  const d = await api(WIKI, { action: 'query', list: 'allpages', apprefix: `${base} (`, apnamespace: 0, aplimit: 30 });
  candidates.set(p.id, (d.query?.allpages || []).map((x) => x.title));
}
const candPages = await fetchPages(WIKI, [...new Set([...candidates.values()].flat())]);

const out = {};
const notFound = [];
const fixed = [];
for (const p of PLAYERS) {
  if (!suspects.includes(p)) { const f = first.get(p.id); out[p.id] = profile(f.pg, f.info); continue; }
  const hit = (candidates.get(p.id) || []).map((t) => {
    const pg = candPages.get(t);
    const info = pg && parseInfobox(pg.text, 'player');
    return info && sameTeam(p, info.team) && { pg, info };
  }).find(Boolean);
  if (hit) { out[p.id] = profile(hit.pg, hit.info); fixed.push(`${p.nick} -> ${hit.pg.title}`); }
  else notFound.push(p.nick);
}
if (fixed.length) console.log(`  homônimos resolvidos: ${fixed.join(', ')}`);
console.log(`  perfis: ${Object.keys(out).length} ok, ${notFound.length} sem perfil confiável`);

// 2) endereço da miniatura e crédito de cada foto
const files = await fetchFiles([...new Set(Object.values(out).map((v) => v.imageFile).filter(Boolean))], THUMB);
for (const v of Object.values(out)) {
  const f = files.get(v.imageFile);
  if (f) { v.thumbUrl = f.url; v.photoCredit = f.credit; }
}
console.log(`  fotos com endereço: ${Object.values(out).filter((v) => v.thumbUrl).length}`);

// 3) baixa as miniaturas (1 por segundo). Baixa de novo quando a foto de origem mudou
//    (ex.: o perfil era de um homônimo e foi corrigido).
const prev = JSON.parse(await readFile(OUT_JSON, 'utf8').catch(() => '{}'));
await mkdir(FOTOS, { recursive: true });
let baixadas = 0;
for (const [id, v] of Object.entries(out)) {
  if (!v.thumbUrl) continue;
  const file = `${id.replace(/[^a-z0-9_-]/gi, '_')}.${(v.thumbUrl.match(/\.(jpe?g|png|webp)$/i)?.[1] || 'jpg').toLowerCase()}`;
  v.photo = `/fotos/${file}`;
  if (!FORCE && prev[id]?.imageFile === v.imageFile && await exists(`${FOTOS}/${file}`)) continue;
  try { await download(v.thumbUrl, `${FOTOS}/${file}`); } catch (e) { console.warn(`  falhou ${id}: ${e.message}`); delete v.photo; continue; }
  if (++baixadas % 25 === 0) console.log(`  baixadas ${baixadas}...`);
}

// apaga fotos que não são mais de ninguém (perfil descartado ou trocado de extensão)
const used = new Set(Object.values(out).map((v) => v.photo?.replace('/fotos/', '')).filter(Boolean));
let apagadas = 0;
for (const f of await readdir(FOTOS)) if (!used.has(f)) { await unlink(`${FOTOS}/${f}`); apagadas++; }
if (apagadas) console.log(`  ${apagadas} fotos antigas apagadas`);

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(OUT_JSON, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`\nPronto: ${Object.keys(sorted).length} perfis, ${Object.values(sorted).filter((v) => v.photo).length} com foto (${baixadas} baixadas agora).`);
if (notFound.length) console.log(`Sem perfil (não achado, ou só achou homônimo de outro time): ${notFound.join(', ')}`);
