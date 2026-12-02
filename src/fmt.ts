import { lang, L, plural } from './i18n';
import { hash, esc } from './fx';
import { S } from './data';

export const num = (n: number) => Math.round(n).toLocaleString(lang === 'en' ? 'en-US' : 'uk-UA');
export const num1 = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'uk-UA', { maximumFractionDigits: 1 });
export const mins = (ms: number) => ms / 60000;
export const hrs = (ms: number) => ms / 3600000;
export const pct = (x: number, d = 0) => (x * 100).toLocaleString(lang === 'en' ? 'en-US' : 'uk-UA', { maximumFractionDigits: d }) + '%';
export function dur(ms: number, short = false): string {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} ${short ? L('хв', 'm') : plural(m, ['хвилина', 'хвилини', 'хвилин'], ['minute', 'minutes'])}`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h >= 48 || short) return `${num(h)} ${L('год', 'h')}${!short || h >= 48 ? '' : ''}${h < 48 && r ? ` ${r} ${L('хв', 'm')}` : ''}`;
  return `${h} ${L('год', 'h')}${r ? ` ${r} ${L('хв', 'm')}` : ''}`;
}
export const minsLabel = (n: number) => plural(n, ['хвилина', 'хвилини', 'хвилин'], ['minute', 'minutes']);
export const playsLabel = (n: number) => plural(n, ['прослуховування', 'прослуховування', 'прослуховувань'], ['play', 'plays']);
export const timesLabel = (n: number) => plural(n, ['раз', 'рази', 'разів'], ['time', 'times']);
export const daysLabel = (n: number) => plural(n, ['день', 'дні', 'днів'], ['day', 'days']);
export const tracksLabel = (n: number) => plural(n, ['трек', 'треки', 'треків'], ['track', 'tracks']);
export const artistsLabel = (n: number) => plural(n, ['артист', 'артисти', 'артистів'], ['artist', 'artists']);

(window as any).__fmt = { int: (v: number) => num(v), min: (v: number) => num(v), h: (v: number) => num(v), pct: (v: number) => Math.round(v) + '%' };

/** Unique sigil per name — generative cover fallback. */
export function sigil(name: string, size = 64): string {
  const h = hash(name);
  const pts = 3 + (h % 6), rot = (h >> 3) % 360, inner = 0.38 + ((h >> 7) % 30) / 100, ring = (h >> 11) % 3;
  const hot = (h >> 13) % 4 === 0;
  const R = 26, cx = 32, cy = 32; const star: string[] = [];
  for (let i = 0; i < pts * 2; i++) { const a = (i / (pts * 2)) * Math.PI * 2 + (rot * Math.PI) / 180; const r = i % 2 ? R * inner : R; star.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`); }
  const ch = (name.trim()[0] || '?').toUpperCase();
  const fg = hot ? '#ff3a2c' : '#ece4d8';
  return `<svg class="sigil-art" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect width="64" height="64" fill="#0d0a0b"/>
  <g fill="none" stroke="${fg}" stroke-opacity=".55" stroke-width=".8">${ring > 0 ? `<circle cx="32" cy="32" r="29"/>` : ''}${ring > 1 ? `<circle cx="32" cy="32" r="22" stroke-dasharray="1 3"/>` : ''}<polygon points="${star.join(' ')}"/>${(h >> 15) % 2 ? '<path d="M32 4V60M4 32H60" stroke-opacity=".25"/>' : ''}</g>
  <text x="32" y="${/[A-Za-z]/.test(ch) ? 41 : 39}" text-anchor="middle" font-family="${/[A-Za-z]/.test(ch) ? 'Fraktur' : 'Ruslan'}" font-size="${/[A-Za-z]/.test(ch) ? 25 : 20}" fill="${fg}">${esc(ch)}</text></svg>`;
}

// ---- cover art via Spotify oEmbed (public, CORS-enabled). Fails silently → sigil stays. ----
const coverCache: Record<string, string> = (() => { try { return JSON.parse(localStorage.getItem('ss.covers.c') || '{}'); } catch { return {}; } })();
let saveT = 0; const saveCache = () => { clearTimeout(saveT); saveT = window.setTimeout(() => { try { localStorage.setItem('ss.covers.c', JSON.stringify(coverCache)); } catch { /* quota */ } }, 800); };
let failures = 0; const queue: (() => Promise<void>)[] = []; let active = 0; let pauseUntil = 0;
const pump = () => { while (active < 3 && queue.length) { active++; queue.shift()!().finally(() => { active--; setTimeout(pump, Math.max(0, pauseUntil - Date.now())); }); } };
/** set by the Spotify login module: finds a picture by name when the archive has no track ids, or a real artist photo */
let searcher: ((e: string, name: string, artist: string) => Promise<string | null>) | null = null;
export function setCoverSearch(f: typeof searcher) { searcher = f; }
export const coverSearchOn = () => !!searcher;
function enqueue(key: string, job: () => Promise<string | null>): Promise<string | null> {
  if (coverCache[key] !== undefined) return Promise.resolve(coverCache[key] || null);
  return new Promise((res) => { queue.push(async () => { if (Date.now() < pauseUntil) await new Promise((r) => setTimeout(r, pauseUntil - Date.now())); try { const u = await job(); coverCache[key] = u || ''; saveCache(); failures = 0; res(u); } catch (e) { if (String(e) === 'rate') { pauseUntil = Date.now() + 4000; queue.push(async () => { try { const u = await job(); coverCache[key] = u || ''; saveCache(); res(u); } catch { res(null); } }); } else { failures++; res(null); } } }); pump(); });
}
export function coverFor(uri: string): Promise<string | null> {
  if (!uri || uri.startsWith('demo') || !S.covers || failures > 25) return Promise.resolve(null);
  return enqueue(uri, async () => { const r = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent('https://open.spotify.com/track/' + uri)}`); if (r.status === 429) throw 'rate'; if (!r.ok) throw 'http'; const j = await r.json(); return j.thumbnail_url || null; });
}
function coverByName(e: string, name: string, artist: string): Promise<string | null> {
  if (!searcher || !S.covers || !name) return Promise.resolve(null);
  return enqueue(`q:${e}:${name}|${artist}`, () => searcher!(e, name, artist));
}
/** Replace sigils with real covers where [data-uri] is present. */
export function hydrateCovers(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-uri], [data-qe]').forEach((el) => {
    if (!el.dataset.uri) el.dataset.uri = '';
    const uri = el.dataset.uri!; delete el.dataset.uri;
    const e = el.dataset.qe || '', n = el.dataset.qn || '', a = el.dataset.qa || '';
    // logged in: artists get their real photo; anything without a track id is looked up by name
    const job = searcher && e === 'artist' ? coverByName(e, n, a).then((u) => u || coverFor(uri)) : coverFor(uri).then((u) => u || coverByName(e, n, a));
    job.then((url) => {
      if (!url) return;
      delete el.dataset.qe; const img = new Image(); img.alt = ''; img.decoding = 'async';
      img.onload = () => { el.innerHTML = ''; el.appendChild(img); el.classList.add('has-img'); };
      img.src = url;
    });
  });
}
