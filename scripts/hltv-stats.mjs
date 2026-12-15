// Importa os stats da página de jogadores da HLTV salva no navegador (Ctrl+S, "somente HTML").
// Uso: npm run hltv-stats                     (lê dados/hltv-stats.html)
//      npm run hltv-stats -- outro-arquivo.html
//
// Página: https://www.hltv.org/stats/players?startDate=2026-01-01&endDate=2026-12-31
// Gera src/stats.json só com os jogadores que estão na base do bolão.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PLAYERS } from '../src/data.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const input = process.argv[2] || `${ROOT}dados/hltv-stats.html`;
const html = await readFile(input, 'utf8');

const start = html.search(/<table class="stats-table player-ratings-table/);
if (start < 0) throw new Error('Não achei a tabela de stats (player-ratings-table) nesse HTML.');
const table = html.slice(start, html.indexOf('</table>', start));

// período: vem do link de cada jogador (…?startDate=2026-01-01&amp;endDate=2026-12-31)
const period = table.match(/startDate=(\d{4}-\d{2}-\d{2})&amp;endDate=(\d{4}-\d{2}-\d{2})/);
const br = (iso) => iso.split('-').reverse().join('/');

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const cell = (row, cls) => row.match(new RegExp(`<td class="[^"]*\\b${cls}\\b[^"]*"([^>]*)>([\\s\\S]*?)</td>`));
const sortNum = (row, cls) => { const m = cell(row, cls); const v = m?.[1].match(/data-sort="([-\d.]+)"/)?.[1]; return v == null ? undefined : Number(v); };

const rows = table.split('<tr').slice(1).filter((r) => r.includes('playerCol') && r.includes('<td'));
const all = {};
for (const row of rows) {
  const nick = decode(row.match(/<td class="playerCol[^"]*">[\s\S]*?<a [^>]*>([^<]+)<\/a>/)?.[1] || '');
  if (!nick) continue;
  const details = [...row.matchAll(/<td class="statsDetail[^"]*">([\d.]+)<\/td>/g)].map((m) => Number(m[1]));
  const rating = Number(cell(row, 'ratingCol')?.[2].replace(/<[^>]+>/g, ''));
  all[nick.toLowerCase()] = {
    rating: Number.isFinite(rating) ? rating : undefined,
    maps: details[0],
    rounds: details[1],
    netKills: sortNum(row, 'netKillsCol'),
    roundSwing: sortNum(row, 'roundSwingCol'),
    ecoSwing: sortNum(row, 'ecoSwingCol'),
    hltv: `https://www.hltv.org${decode(row.match(/<a href="(\/stats\/players\/[^"]+)"/)?.[1] || '')}`,
  };
}

const jogadores = {};
const missing = [];
for (const p of PLAYERS) {
  const s = all[p.id];
  if (s) jogadores[p.id] = s;
  else missing.push(p.nick);
}

const out = {
  _fonte: 'HLTV, Rating 3.0',
  _periodo: period ? `${br(period[1])} a ${br(period[2])}` : '',
  jogadores: Object.fromEntries(Object.entries(jogadores).sort(([, a], [, b]) => b.rating - a.rating)),
};
await writeFile(`${ROOT}src/stats.json`, `${JSON.stringify(out, null, 1)}\n`);
console.log(`${rows.length} jogadores na página, ${Object.keys(jogadores).length} de ${PLAYERS.length} da base com stats (${out._periodo}).`);
if (missing.length) console.log(`Sem stats (nick diferente na HLTV ou poucos mapas): ${missing.length}, ex.: ${missing.slice(0, 25).join(', ')}`);
