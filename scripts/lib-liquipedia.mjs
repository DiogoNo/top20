// Acesso à API do Liquipedia, compartilhado pelos scripts de fotos e de logos.
// Regras: User-Agent identificável, gzip, no máximo 1 requisição a cada 2 s.
// https://liquipedia.net/api-terms-of-use

import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const WIKI = 'https://liquipedia.net/counterstrike/api.php';
export const COMMONS = 'https://liquipedia.net/commons/api.php';
export const UA = 'top20-bolao-estudo/1.0 (projeto pessoal de estudo)';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
export async function api(base, params) {
  const wait = last + 2100 - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  const url = `${base}?${new URLSearchParams({ format: 'json', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } });
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  return res.json();
}

export const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
export const exists = (f) => access(f).then(() => true, () => false);

// texto wiki -> texto simples (tira templates, tags, links)
export const clean = (s = '') => s.replace(/\{\{[^}]*\}\}/g, '').replace(/<[^>]+>/g, '').replace(/\[https?:\/\/\S+ ([^\]]+)\]/g, '$1').replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1').replace(/'''?/g, '').trim();

// lê os campos "|chave=valor" de um {{Infobox <tipo> ...}} (para no team_history / fim do bloco)
export function parseInfobox(text, type) {
  const start = text.search(new RegExp(`\\{\\{Infobox ${type}`, 'i'));
  if (start < 0) return null;
  const f = {};
  for (const line of text.slice(start).split('\n').slice(1)) {
    if (line.startsWith('}}') || line.startsWith('|team_history')) break;
    const m = line.match(/^\|\s*([a-z_0-9]+)\s*=\s*(.*)$/);
    if (m) f[m[1]] = m[2].replace(/<!--.*?-->|<ref.*?(<\/ref>|\/>)/g, '').trim();
  }
  return f;
}

// busca o texto de várias páginas (50 por requisição), seguindo redirecionamentos.
// Devolve Map(título pedido -> { title, text })
export async function fetchPages(base, titles) {
  const out = new Map();
  for (const group of chunks(titles, 50)) {
    const d = await api(base, { action: 'query', titles: group.join('|'), redirects: 1, prop: 'revisions', rvprop: 'content', rvslots: 'main' });
    const q = d.query || {};
    const follow = new Map([...(q.normalized || []), ...(q.redirects || [])].map((r) => [r.from, r.to]));
    const pages = new Map(Object.values(q.pages || {}).map((pg) => [pg.title, pg]));
    for (const t of group) {
      let title = t;
      for (let i = 0; i < 3 && follow.has(title); i++) title = follow.get(title);
      const text = pages.get(title)?.revisions?.[0]?.slots?.main?.['*'];
      if (text) out.set(t, { title, text });
    }
  }
  return out;
}

// endereço (miniatura) e crédito de arquivos do commons do Liquipedia.
// Devolve Map(nome do arquivo -> { url, credit })
export async function fetchFiles(files, width) {
  const out = new Map();
  for (const group of chunks(files, 50)) {
    const d = await api(COMMONS, { action: 'query', titles: group.map((f) => `File:${f}`).join('|'), redirects: 1, prop: 'imageinfo|revisions', iiprop: 'url', iiurlwidth: width, rvprop: 'content', rvslots: 'main' });
    const q = d.query || {};
    // segue normalização e redirecionamentos a partir do nome pedido (vários nomes podem cair no mesmo arquivo)
    const follow = new Map([...(q.normalized || []), ...(q.redirects || [])].map((r) => [r.from, r.to]));
    const pages = new Map(Object.values(q.pages || {}).map((pg) => [pg.title, pg]));
    for (const f of group) {
      let title = `File:${f}`;
      for (let i = 0; i < 3 && follow.has(title); i++) title = follow.get(title);
      const pg = pages.get(title);
      const ii = pg?.imageinfo?.[0];
      if (!ii) continue;
      const text = pg.revisions?.[0]?.slots?.main?.['*'] || '';
      const field = (k) => clean(text.match(new RegExp(`\\|\\s*${k}\\s*=([^\\n|]*)`))?.[1]);
      const author = field('author'), owner = field('copyright');
      out.set(f, {
        url: ii.thumburl || ii.url,
        credit: [author, owner && owner !== author ? `© ${owner}` : ''].filter(Boolean).join(', ') || undefined,
      });
    }
  }
  return out;
}

export async function download(url, file) {
  await sleep(1000);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ao baixar ${url}`);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}
