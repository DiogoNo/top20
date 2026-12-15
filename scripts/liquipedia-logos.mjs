// Baixa do Liquipedia o logo de cada time da base (os 100 primeiros da VRS).
// Uso: npm run liquipedia-logos            (baixa só os que faltam)
//      npm run liquipedia-logos -- --force (baixa todos de novo)
//
// Gera:
//   src/logos.json        -> time do app -> { logo, logoDark, wide, page, credit }
//   public/logos/lp/*.png -> logos (fora do git: marcas dos times, uso pessoal/estudo)
//
// Precisa do src/liquipedia.json (npm run liquipedia): é dele que sai o nome da página de cada time
// ("Vitality" no app -> "Team Vitality" no Liquipedia), pelo time atual dos jogadores do elenco.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { PLAYERS } from '../src/data.js';
import { ROOT, WIKI, fetchPages, fetchFiles, parseInfobox, exists, download } from './lib-liquipedia.mjs';

const OUT_JSON = `${ROOT}src/logos.json`;
const DIR = `${ROOT}public/logos/lp`;
const FORCE = process.argv.includes('--force');
const SIZE = 64; // largura da miniatura em px (o app mostra em 16-20 px; 64 fica nítido em tela de alta densidade)

const LP = JSON.parse(await readFile(`${ROOT}src/liquipedia.json`, 'utf8'));

// time do app -> página do Liquipedia mais citada entre os jogadores do elenco
const votes = {};
for (const p of PLAYERS) {
  const t = LP[p.id]?.team;
  if (!t || p.team === '—') continue;
  votes[p.team] ??= {};
  votes[p.team][t] = (votes[p.team][t] || 0) + 1;
}
const teams = [...new Set(PLAYERS.map((p) => p.team).filter((t) => t && t !== '—'))];
const pageOf = Object.fromEntries(teams.map((t) => [t, Object.entries(votes[t] || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || t]));
console.log(`${teams.length} times na base`);

// 1) infobox de cada time: |image= (fundo claro) e |imagedark= (fundo escuro).
// Tenta a página do elenco e, se ela não tiver logo, a página com o nome do time no app
// (ex.: jogadores em "Fluxo W7M", logo em "Fluxo").
const pages = await fetchPages(WIKI, [...new Set([...Object.values(pageOf), ...teams])]);
const info = {};
const notFound = [];
for (const t of teams) {
  const found = [pageOf[t], t].map((name) => {
    const pg = pages.get(name);
    const box = pg && parseInfobox(pg.text, 'team');
    return (box?.image || box?.imagedark) && { pg, light: box.image || box.imagedark, dark: box.imagedark || box.image };
  }).find(Boolean);
  if (!found) { notFound.push(t); continue; }
  info[t] = { page: `https://liquipedia.net/counterstrike/${encodeURIComponent(found.pg.title.replace(/ /g, '_'))}`, light: found.light, dark: found.dark };
}

// 2) prefere a versão só com o símbolo, que fica legível em 16 px:
//    "FURIA Esports full lightmode.png" -> "FURIA Esports allmode.png" -> "FURIA Esports lightmode.png" -> o próprio arquivo
const candidates = (f) => [...new Set([f.replace(/ full (lightmode|darkmode|allmode)\.png$/i, ' allmode.png'), f.replace(/ full(?= )/i, ''), f])];
const files = await fetchFiles([...new Set(Object.values(info).flatMap((v) => [...candidates(v.light), ...candidates(v.dark)]))], SIZE);
const pick = (f) => candidates(f).find((c) => files.has(c));

// 3) baixa (versão clara e escura; se forem o mesmo arquivo, baixa uma vez só)
await mkdir(DIR, { recursive: true });
const out = {};
let baixados = 0;
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const save = async (name, file) => {
  if (!FORCE && await exists(`${DIR}/${file}`)) return true;
  try { await download(files.get(name).url, `${DIR}/${file}`); baixados++; return true; } catch (e) { console.warn(`  falhou ${file}: ${e.message}`); return false; }
};
for (const [t, v] of Object.entries(info)) {
  const light = pick(v.light), dark = pick(v.dark);
  if (!light) { notFound.push(t); continue; }
  if (!(await save(light, `${slug(t)}.png`))) continue;
  const darkFile = dark && dark !== light && (await save(dark, `${slug(t)}-dark.png`)) ? `${slug(t)}-dark.png` : `${slug(t)}.png`;
  out[t] = {
    logo: `/logos/lp/${slug(t)}.png`,
    logoDark: `/logos/lp/${darkFile}`,
    wide: / full /i.test(light) || undefined, // só existe a versão com o nome escrito
    page: v.page,
    credit: files.get(light).credit,
  };
}

const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(OUT_JSON, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`Pronto: ${Object.keys(sorted).length} de ${teams.length} times com logo (${baixados} arquivos baixados agora).`);
console.log(`Só com o nome escrito (sem versão só do símbolo): ${Object.entries(sorted).filter(([, v]) => v.wide).map(([t]) => t).join(', ') || 'nenhum'}`);
if (notFound.length) console.log(`Sem logo: ${notFound.join(', ')}`);
