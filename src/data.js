import { VRS_TEAMS } from './vrs.js';
// Gerado por `npm run liquipedia` (foto, nome, nascimento, país e função de cada jogador)
import LIQUIPEDIA from './liquipedia.json' with { type: 'json' };
// Stats de 2026 por jogador (id = nick em minúsculas): { rating, kd, adr, kast, maps }
import STATS_FILE from './stats.json' with { type: 'json' };
// Gerado por `npm run liquipedia-logos` (logo de cada time). Logos em TEAM_LOGOS têm prioridade.
import LP_LOGOS from './logos.json' with { type: 'json' };

export const STATS_SOURCE = { fonte: STATS_FILE._fonte, periodo: STATS_FILE._periodo };

// Base de dados da temporada 2026 de CS2 (atualizada em 14/12/2026).
// Para editar: adicione/remova jogadores em PLAYERS e títulos em EVENTS.

export const SEASON = 2026;
export const UPDATED_AT = '14/12/2026';

// Principais torneios de 2026 (S-tier / grandes eventos)
// Principais torneios de 2026 (S-tier / grandes eventos), com datas e colocações conhecidas.
// placements: { time: colocação } — só os times cuja colocação foi confirmada (em geral top 4 a top 8).
export const EVENTS = {
  bountyWinter: { name: 'BLAST Bounty Winter 2026', date: 'jan', start: '2026-01-22', end: '2026-01-25', winner: 'PARIVISION', runnerUp: 'Falcons',
    placements: { PARIVISION: '1', Falcons: '2', Vitality: '3-4', FURIA: '3-4', HEROIC: '5-8', GamerLegion: '5-8' } },
  krakow: { name: 'IEM Kraków 2026', date: 'fev', start: '2026-01-28', end: '2026-02-08', winner: 'Vitality', runnerUp: 'FURIA',
    placements: { Vitality: '1', FURIA: '2', Astralis: '7-8' } },
  cluj: { name: 'PGL Cluj-Napoca 2026', date: 'fev', start: '2026-02-14', end: '2026-02-22', winner: 'Vitality', runnerUp: 'PARIVISION',
    placements: { Vitality: '1', PARIVISION: '2', NAVI: '5-8' } },
  epl23: { name: 'ESL Pro League S23', date: 'mar', start: '2026-03-13', end: '2026-03-15', winner: 'NAVI', runnerUp: 'Aurora',
    placements: { NAVI: '1', Aurora: '2', Astralis: '3', FUT: '4', Spirit: '5-8', Legacy: '5-8' } },
  openSpring: { name: 'BLAST Open Spring 2026', date: 'mar', start: '2026-03-18', end: '2026-03-29', winner: 'Vitality', runnerUp: 'NAVI',
    placements: { Vitality: '1', NAVI: '2', Aurora: '3-4', PARIVISION: '3-4' } },
  pglBucharestApr: { name: 'PGL Bucharest 2026', date: 'abr', start: '2026-04-04', end: '2026-04-11', winner: 'FUT', runnerUp: 'Astralis',
    placements: { FUT: '1', Astralis: '2', Legacy: '9-11' } },
  rio: { name: 'IEM Rio 2026', date: 'abr', start: '2026-04-13', end: '2026-04-19', winner: 'Vitality', runnerUp: 'Spirit',
    placements: { Vitality: '1', Spirit: '2', Falcons: '3', FURIA: '4', MOUZ: '5-8', Legacy: '13-16' } },
  rivalsSpring: { name: 'BLAST Rivals Spring 2026', date: 'mai', start: '2026-04-29', end: '2026-05-03', winner: 'Vitality', runnerUp: 'NAVI',
    placements: { Vitality: '1', NAVI: '2', GamerLegion: '3-4', FaZe: '3-4', Astralis: '5-6', G2: '5-6', FUT: '7-8', FURIA: '7-8' } },
  astana: { name: 'PGL Astana 2026', date: 'mai', start: '2026-05-09', end: '2026-05-17', winner: 'Spirit', runnerUp: 'Falcons',
    placements: { Spirit: '1', Falcons: '2', MOUZ: '3', magic: '4' } },
  atlanta: { name: 'IEM Atlanta 2026', date: 'mai', start: '2026-05-11', end: '2026-05-17', winner: 'NAVI', runnerUp: 'GamerLegion',
    placements: { NAVI: '1', GamerLegion: '2', B8: '7-8' } },
  cac: { name: 'CS Asia Championships 2026', date: 'mai', start: '2026-05-20', end: '2026-05-24', winner: 'Legacy', runnerUp: 'Falcons',
    placements: { Legacy: '1', Falcons: '2', MOUZ: '3', MIBR: '4' } },
  cologne: { name: 'IEM Cologne Major 2026', date: 'jun', start: '2026-06-02', end: '2026-06-21', winner: 'Falcons', runnerUp: 'FURIA', major: true,
    placements: { Falcons: '1', FURIA: '2', Spirit: '3-4', G2: '5-8', NAVI: '9-11', FUT: '9-11', 'The MongolZ': '9-11' } },
  bountySummer: { name: 'BLAST Bounty Summer 2026', date: 'ago', start: '2026-07-30', end: '2026-08-02', winner: 'MOUZ', runnerUp: 'Spirit',
    placements: { MOUZ: '1', Spirit: '2', FaZe: '3-4', Astralis: '3-4', Liquid: '5-8', 'The MongolZ': '5-8' } },
  ewc: { name: 'Esports World Cup 2026', date: 'ago', start: '2026-08-12', end: '2026-08-23', winner: 'Spirit', runnerUp: 'FUT',
    placements: { Spirit: '1', FUT: '2' } },
  openFall: { name: 'BLAST Open Fall 2026', date: 'set', start: '2026-08-26', end: '2026-09-06', winner: 'Spirit', runnerUp: 'MOUZ',
    placements: { Spirit: '1', MOUZ: '2', Falcons: '3-4' } },
  starseries: { name: 'StarLadder StarSeries Fall 2026', date: 'set', start: '2026-09-17', end: '2026-09-20', winner: 'Vitality', runnerUp: 'Aurora',
    placements: { Vitality: '1', Aurora: '2', FURIA: '3' } },
  epl24: { name: 'ESL Pro League S24', date: 'out', start: '2026-10-03', end: '2026-10-11', winner: 'Vitality', runnerUp: 'MOUZ',
    placements: { Vitality: '1', MOUZ: '2', Aurora: '3' } },
  thunderpick: { name: 'Thunderpick World Championship 2026', date: 'out', start: '2026-10-14', end: '2026-10-18', winner: 'FURIA', runnerUp: 'BetBoom',
    placements: { FURIA: '1', BetBoom: '2' } },
  pglMasters: { name: 'PGL Masters Bucharest 2026', date: 'out', start: '2026-10-24', end: '2026-10-31', winner: 'FURIA', runnerUp: 'Nemiga',
    placements: { FURIA: '1', Nemiga: '2', MOUZ: '3', Vitality: '4' } },
  beijing: { name: 'IEM Beijing 2026', date: 'nov', start: '2026-11-02', end: '2026-11-08', winner: 'MOUZ', runnerUp: 'The MongolZ',
    placements: { MOUZ: '1', 'The MongolZ': '2', NAVI: '3', BetBoom: '4' } },
  rivalsHK: { name: 'BLAST Rivals Hong Kong 2026', date: 'nov', start: '2026-11-11', end: '2026-11-15', winner: 'FURIA', runnerUp: 'Spirit',
    placements: { FURIA: '1', Spirit: '2', Falcons: '3-4' } },
  singapore: { name: 'PGL Major Singapore 2026', date: 'dez', start: '2026-11-24', end: '2026-12-13', winner: 'FURIA', runnerUp: 'NAVI', major: true,
    placements: { FURIA: '1', NAVI: '2', '100 Thieves': '15-16' } },
};

// "22–25 jan" / "28 jan – 8 fev"
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const fmtRange = (a, b) => {
  const [, ma, da] = a.split('-').map(Number); const [, mb, db] = b.split('-').map(Number);
  return ma === mb ? `${da}–${db} ${MES[ma - 1]}` : `${da} ${MES[ma - 1]} – ${db} ${MES[mb - 1]}`;
};

// Títulos/vices por time (aplicados a todos os jogadores do time, salvo exceções no jogador)
const TEAM_RESULTS = {
  Vitality: { titles: ['krakow', 'cluj', 'openSpring', 'rio', 'rivalsSpring', 'starseries', 'epl24'], finals: [] },
  FURIA: { titles: ['thunderpick', 'pglMasters', 'rivalsHK', 'singapore'], finals: ['cologne'] },
  Spirit: { titles: ['astana', 'ewc', 'openFall'], finals: ['rio', 'bountySummer', 'rivalsHK'] },
  NAVI: { titles: ['epl23', 'atlanta'], finals: ['openSpring', 'rivalsSpring', 'singapore'] },
  MOUZ: { titles: ['bountySummer', 'beijing'], finals: ['openFall', 'epl24'] },
  Falcons: { titles: ['cologne'], finals: ['bountyWinter'] },
  G2: { titles: [], finals: [], note: 'Semifinal no PGL Major Singapore' },
  Aurora: { titles: [], finals: ['starseries'], note: '3º lugar na ESL Pro League S24' },
  FaZe: { titles: [], finals: [], note: 'Top 4 no BLAST Bounty Summer' },
  PARIVISION: { titles: ['bountyWinter'], finals: ['cluj'] },
  FUT: { titles: ['pglBucharestApr'], finals: ['ewc'] },
  Legacy: { titles: ['cac'], finals: [] },
  BetBoom: { titles: [], finals: ['thunderpick'] },
  Nemiga: { titles: [], finals: ['pglMasters'] },
  'The MongolZ': { titles: [], finals: ['beijing'] },
  Astralis: { titles: [], finals: ['pglBucharestApr'], note: 'Top 4 no BLAST Bounty Summer' },
};

// Nome do time na VRS -> nome usado aqui
const TEAM_ALIAS = { 'Natus Vincere': 'NAVI', BETBOOM: 'BetBoom' };

// Logos dos times: coloque o arquivo em public/logos/ e registre aqui, ex.: Falcons: '/logos/falcons.svg'.
// Use só logos que o time libera (kit de imprensa / autorização). Sem logo, aparece o quadradinho com a cor do time.
export const TEAM_LOGOS = {
};

const TEAM_COLORS = {
  PARIVISION: '#38bdf8', FUT: '#fb923c', Legacy: '#4ade80', BetBoom: '#facc15', Nemiga: '#60a5fa', 'The MongolZ': '#f97316', Astralis: '#ef4444',
  Vitality: '#f5d90a', FURIA: '#111111', Spirit: '#7ea8ff', NAVI: '#ffe14d',
  MOUZ: '#ff4655', Falcons: '#22c55e', G2: '#ef4444', Aurora: '#a78bfa', FaZe: '#f87171',
};

// role: IGL | AWP | Rifler
// photo (opcional): URL de uma foto que você tenha direito de usar, ex.: photo: '/fotos/zywoo.jpg'
// (coloque o arquivo em public/fotos/). Sem photo, aparece um avatar com as iniciais na cor do time.
const RAW_PLAYERS = [
  // Vitality
  { nick: 'ZywOo', name: 'Mathieu Herbaut', country: 'FR', team: 'Vitality', role: 'AWP', mvps: ['starseries', 'epl24'], highlight: '6 MVPs em 2026 e 34 na carreira (recorde)' },
  { nick: 'ropz', name: 'Robin Kool', country: 'EE', team: 'Vitality', role: 'Rifler', highlight: 'Recordista de títulos da ESL Pro League (6)' },
  { nick: 'flameZ', name: 'Shahar Shushan', country: 'IL', team: 'Vitality', role: 'Rifler' },
  { nick: 'mezii', name: 'William Merriman', country: 'GB', team: 'Vitality', role: 'Rifler' },
  { nick: 'apEX', name: 'Dan Madesclaire', country: 'FR', team: 'Vitality', role: 'IGL' },
  // FURIA
  { nick: 'molodoy', name: 'Danil Golubenko', country: 'KZ', team: 'FURIA', role: 'AWP', mvps: ['singapore'], highlight: 'MVP do PGL Major Singapore' },
  { nick: 'KSCERATO', name: 'Kaike Cerato', country: 'BR', team: 'FURIA', role: 'Rifler' },
  { nick: 'yuurih', name: 'Yuri Boian', country: 'BR', team: 'FURIA', role: 'Rifler' },
  { nick: 'YEKINDAR', name: 'Mareks Gaļinskis', country: 'LV', team: 'FURIA', role: 'Rifler' },
  { nick: 'FalleN', name: 'Gabriel Toledo', country: 'BR', team: 'FURIA', role: 'IGL', highlight: '3º Major da carreira, no ano da despedida' },
  // Spirit
  { nick: 'donk', name: 'Danil Kryshkovets', country: 'RU', team: 'Spirit', role: 'Rifler', mvps: ['ewc', 'openFall'], highlight: 'MVP da EWC e do BLAST Open Fall' },
  { nick: 'sh1ro', name: 'Dmitry Sokolov', country: 'RU', team: 'Spirit', role: 'AWP' },
  { nick: 'zont1x', name: 'Myroslav Plakhotja', country: 'UA', team: 'Spirit', role: 'Rifler' },
  { nick: 'tN1R', name: 'Andrey Tatarinovich', country: 'BY', team: 'Spirit', role: 'Rifler' },
  { nick: 'magixx', name: 'Boris Vorobiev', country: 'RU', team: 'Spirit', role: 'IGL' },
  // NAVI
  { nick: 'w0nderful', name: 'Ihor Zhdanov', country: 'UA', team: 'NAVI', role: 'AWP' },
  { nick: 'b1t', name: 'Valeriy Vakhovskiy', country: 'UA', team: 'NAVI', role: 'Rifler' },
  { nick: 'iM', name: 'Mihai Ivan', country: 'RO', team: 'NAVI', role: 'Rifler' },
  { nick: 'makazze', name: 'Drin Shaqiri', country: 'XK', team: 'NAVI', role: 'Rifler' },
  { nick: 'Aleksib', name: 'Aleksi Virolainen', country: 'FI', team: 'NAVI', role: 'IGL' },
  // MOUZ
  { nick: 'torzsi', name: 'Ádám Torzsás', country: 'HU', team: 'MOUZ', role: 'AWP', mvps: ['bountySummer'], highlight: 'MVP do BLAST Bounty Summer (bo3.gg)' },
  { nick: 'Spinx', name: 'Lotan Giladi', country: 'IL', team: 'MOUZ', role: 'Rifler' },
  { nick: 'xertioN', name: 'Dorian Berman', country: 'IL', team: 'MOUZ', role: 'IGL', mvps: ['beijing'], highlight: 'MVP do IEM Beijing como IGL' },
  { nick: 'xelex', name: 'Adrian Vincze', country: 'HU', team: 'MOUZ', role: 'Rifler' },
  { nick: 'PR', name: 'Oldřich Nový', country: 'CZ', team: 'MOUZ', role: 'Rifler' },
  // Falcons
  { nick: 'm0NESY', name: 'Ilya Osipov', country: 'RU', team: 'Falcons', role: 'AWP' },
  { nick: 'NiKo', name: 'Nikola Kovač', country: 'BA', team: 'Falcons', role: 'Rifler', highlight: 'Primeiro Major da carreira, na 17ª tentativa' },
  { nick: 'kyousuke', name: 'Maksim Lukin', country: 'RU', team: 'Falcons', role: 'Rifler', highlight: '2º campeão de Major mais jovem da história' },
  { nick: 'TeSeS', name: 'René Madsen', country: 'DK', team: 'Falcons', role: 'Rifler' },
  { nick: 'karrigan', name: 'Finn Andersen', country: 'DK', team: 'Falcons', role: 'IGL' },
  // G2
  { nick: 'huNter-', name: 'Nemanja Kovač', country: 'BA', team: 'G2', role: 'Rifler' },
  { nick: 'HeavyGod', name: 'Nikita Martynenko', country: 'IL', team: 'G2', role: 'Rifler' },
  { nick: 'matys', name: 'Matúš Šimko', country: 'SK', team: 'G2', role: 'AWP' },
  { nick: 'NertZ', name: 'Guy Iluz', country: 'IL', team: 'G2', role: 'Rifler' },
  { nick: 'r1nkle', name: 'Ihor Mykhailov', country: 'UA', team: 'G2', role: 'Rifler' },
  // Aurora
  { nick: 'Wicadia', name: 'Ali Haydar Yalçın', country: 'TR', team: 'Aurora', role: 'Rifler' },
  // FaZe
  { nick: 'broky', name: 'Helvijs Saukants', country: 'LV', team: 'FaZe', role: 'AWP' },
  { nick: 'frozen', name: 'David Čerňanský', country: 'SK', team: 'FaZe', role: 'Rifler' },
  { nick: 'jcobbb', name: 'Jakub Pietruszewski', country: 'PL', team: 'FaZe', role: 'Rifler' },
];


// Nacionalidade dos jogadores vindos do ranking da Valve (só quando há certeza; sem país = sem bandeira)
const COUNTRY = {
  // por time inteiro (times de um país só)
  team: {
    BetBoom: 'RU', '1win': 'RU', B8: 'UA', FlyQuest: 'AU', Imperial: 'BR', MIBR: 'BR', paiN: 'BR', Fluxo: 'BR',
    'Lynn Vision': 'CN', TYLOO: 'CN', 'Chinggis Warriors': 'MN', Legacy: 'BR',
  },
  // por jogador
  nick: {
    jimpphat: 'FI', kyxsan: 'MK', woxic: 'TR', xantares: 'TR',
    '910': 'MN', blitz: 'MN', nin9: 'MN', techno: 'MN',
    dziugss: 'LT', sunpayus: 'ES', xfl0ud: 'TR',
    xant3r: 'BY', adamb: 'SE', krimbo: 'DE', sjuush: 'DK', stavn: 'DK', xkacpersky: 'PL',
    fl1t: 'RU', hobbit: 'KZ', jame: 'RU', xielo: 'RU', zweih: 'RU',
    phzy: 'SE', siuhy: 'PL', staehr: 'DK', device: 'DK', rain: 'NO',
    elige: 'US', malbsmd: 'GT', naf: 'CA', jt: 'ZA',
    blamef: 'DK', faven: 'DE', jdc: 'DE', tabsen: 'DE',
    brollan: 'SE', chr1zn: 'DK', jottaaa: 'TR', mistem: 'TR',
    jba: 'US', lake: 'US', s1n: 'DE', 'slaxz-': 'DE', swisher: 'US',
    shock: 'CZ', twistzz: 'CA',
    aquars: 'RU', b1st: 'RU', mir: 'RU', patsi: 'RU', aw: 'RU',
    fl4mus: 'RU', rez: 'SE', tauson: 'DK',
    s1mple: 'UA', mzinho: 'MN', senzu: 'MN', magisk: 'DK',
    grim: 'US', nitr0: 'US', sonic: 'ZA', hallzerk: 'NO', jeorge: 'US',
    headtr1ck: 'UA', krimz: 'SE',
    autimatic: 'US', brehze: 'US', cerq: 'BG', fang: 'CA', stewie2k: 'US',
    djon8: 'RU', flouzer: 'RU', ayuki: 'RU', bluewh1te: 'RU', executor: 'RU', el1an: 'RU', finw: 'RU',
    ewjerkz: 'PT', mutiris: 'PT', story: 'PT', twist: 'SE',
  },
};

// Junta os elencos da VRS (top 100) com os jogadores detalhados acima
const teamRank = {};
const vrsPlayers = [];
for (const [rank, rawTeam, roster] of VRS_TEAMS) {
  const team = TEAM_ALIAS[rawTeam] || rawTeam;
  teamRank[team] = rank;
  for (const nick of roster) vrsPlayers.push({ nick, team, rank });
}
const curated = new Map(RAW_PLAYERS.map((p) => [p.nick.toLowerCase(), p]));
const merged = [...RAW_PLAYERS];
for (const v of vrsPlayers) {
  const c = curated.get(v.nick.toLowerCase());
  if (c) { if (c.team === v.team) c.teamRank = v.rank; continue; }
  curated.set(v.nick.toLowerCase(), v);
  merged.push({ nick: v.nick, team: v.team, teamRank: v.rank, country: COUNTRY.nick[v.nick.toLowerCase()] || COUNTRY.team[v.team] });
}

const hue = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);

const ageOn = (iso) => {
  const b = new Date(`${iso}T12:00:00`), now = new Date();
  return now.getFullYear() - b.getFullYear() - (now < new Date(now.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
};

export const PLAYERS = merged.map((p) => {
  if (p.teamRank == null) p.teamRank = teamRank[p.team] ?? 999;
  // o que está escrito aqui no data.js vale mais que o Liquipedia
  const lp = LIQUIPEDIA[p.nick.toLowerCase()];
  if (lp) {
    p = {
      ...p,
      photo: p.photo || lp.photo,
      photoCredit: p.photo ? p.photoCredit : lp.photoCredit,
      name: p.name || lp.name,
      country: p.country || lp.country,
      role: p.role || lp.role,
      age: lp.birthDate ? ageOn(lp.birthDate) : undefined,
      proSince: lp.since,
      liquipedia: lp.page,
    };
  }
  const tr = TEAM_RESULTS[p.team] || { titles: [], finals: [] };
  const titles = (p.titles || tr.titles).map((k) => ({ key: k, ...EVENTS[k] }));
  const finals = (p.finals || tr.finals).map((k) => ({ key: k, ...EVENTS[k] }));
  const mvps = (p.mvps || []).map((k) => ({ key: k, ...EVENTS[k] }));
  const history = Object.entries(EVENTS)
    .filter(([, e]) => e.placements?.[p.team])
    .map(([k, e]) => ({ key: k, ...e, place: e.placements[p.team] }))
    .sort((a, b) => a.start.localeCompare(b.start));
  return {
    ...p,
    id: p.nick.toLowerCase(),
    stats: STATS_FILE.jogadores[p.nick.toLowerCase()],
    color: TEAM_COLORS[p.team] || `hsl(${hue(p.team)} 55% 62%)`,
    // logo do time: o de TEAM_LOGOS (oficial) vale pros dois fundos; senão, o do Liquipedia (claro e escuro)
    logo: TEAM_LOGOS[p.team] || LP_LOGOS[p.team]?.logo,
    logoDark: TEAM_LOGOS[p.team] || LP_LOGOS[p.team]?.logoDark,
    logoWide: !TEAM_LOGOS[p.team] && LP_LOGOS[p.team]?.wide,
    titles,
    finals,
    mvps,
    history,
    majors: titles.filter((t) => t.major).length,
    note: [tr.note, p.extraNote].filter(Boolean).join('. ') || undefined,
  };
});

export const flag = (cc) =>
  !cc ? '' : cc === 'XK' ? '🇽🇰' : cc.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
