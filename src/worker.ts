/// <reference lib="webworker" />
import { unzipSync, strFromU8 } from 'fflate';
import type { Dataset, WorkerIn, WorkerOut } from './types';
import { F_SKIP, F_SHUFFLE, F_OFFLINE, F_INCOGNITO } from './types';
import { generateDemo } from './demo';

const post = (m: WorkerOut, t?: Transferable[]) => (self as any).postMessage(m, t || []);
const progress = (pct: number, msg: string) => post({ type: 'progress', pct, msg });

export function platformGroup(p: string | null | undefined): string {
  if (!p) return 'Невідомо';
  const s = p.toLowerCase();
  if (s.includes('web_player') || s.startsWith('web')) return 'Веб-плеєр';
  if (s.includes('android') && (s.includes('tv') || s.includes('bravia'))) return 'Smart TV';
  if (s.includes('android')) return 'Android';
  if (s.includes('ios') || s.includes('iphone') || s.includes('ipad')) return 'iPhone / iPad';
  if (s.includes('windows')) return 'Windows';
  if (s.includes('os x') || s.includes('osx') || s.includes('macos') || s.includes('mac os')) return 'macOS';
  if (s.includes('linux')) return 'Linux';
  if (s.includes('cast') || s.includes('chromecast')) return 'Chromecast';
  if (s.includes('ps4') || s.includes('ps5') || s.includes('playstation') || s.includes('xbox')) return 'Консоль';
  if (s.includes('tv') || s.includes('tizen') || s.includes('webos') || s.includes('roku')) return 'Smart TV';
  if (s.includes('amazon') || s.includes('echo') || s.includes('sonos') || s.includes('speaker') || s.includes('google_home') || s.includes('partner')) return 'Колонка / авто';
  if (s.includes('car') || s.includes('auto')) return 'Колонка / авто';
  if (s.includes('watch') || s.includes('wear')) return 'Годинник';
  return 'Інше';
}

class Interner {
  map = new Map<string, number>(); list: string[] = [];
  get(s: string): number {
    let i = this.map.get(s);
    if (i === undefined) { i = this.list.length; this.list.push(s); this.map.set(s, i); }
    return i;
  }
}

interface Row { ts: number; ms: number; tr: number; ar: number; al: number; ep: number; sh: number; kind: number; pf: number; cc: number; rs: number; re: number; fl: number }

export class Builder {
  rows: Row[] = [];
  artists = new Interner(); shows = new Interner(); platforms = new Interner(); countries = new Interner(); reasons = new Interner();
  trackMap = new Map<string, number>(); tracks: { n: string; a: number; al: number; uri: string }[] = [];
  albumMap = new Map<string, number>(); albums: { n: string; a: number }[] = [];
  epMap = new Map<string, number>(); episodes: { n: string; s: number }[] = [];
  seen = new Set<string>();
  extended = false;
  constructor() { this.reasons.get('unknown'); this.countries.get('ZZ'); }

  album(name: string, a: number) {
    const k = a + '\u0001' + name; let i = this.albumMap.get(k);
    if (i === undefined) { i = this.albums.length; this.albums.push({ n: name, a }); this.albumMap.set(k, i); }
    return i;
  }
  track(name: string, a: number, al: number, uri: string) {
    const k = uri || (a + '\u0001' + name.toLowerCase());
    let i = this.trackMap.get(k);
    if (i === undefined) {
      // merge uri-less with existing name match
      const k2 = a + '\u0001' + name.toLowerCase();
      if (uri && this.trackMap.has(k2)) { i = this.trackMap.get(k2)!; this.trackMap.set(k, i); if (!this.tracks[i].uri) this.tracks[i].uri = uri; return i; }
      i = this.tracks.length; this.tracks.push({ n: name, a, al, uri }); this.trackMap.set(k, i);
      if (uri) this.trackMap.set(k2, i);
    } else if (this.tracks[i].al < 0 && al >= 0) this.tracks[i].al = al;
    return i;
  }
  episode(name: string, s: number) {
    const k = s + '\u0001' + name; let i = this.epMap.get(k);
    if (i === undefined) { i = this.episodes.length; this.episodes.push({ n: name, s }); this.epMap.set(k, i); }
    return i;
  }

  /** Extended streaming history record (Streaming_History_Audio_*.json / endsong_*.json) */
  addExtended(r: any) {
    const end = Date.parse(r.ts);
    const ms = Math.max(0, +r.ms_played || 0);
    if (!isFinite(end)) return;
    const ts = end - ms;
    let kind = -1, tr = -1, ar = -1, al = -1, ep = -1, sh = -1;
    const tname = r.master_metadata_track_name, aname = r.master_metadata_album_artist_name;
    if (tname && aname) {
      kind = 0; ar = this.artists.get(aname);
      al = r.master_metadata_album_album_name ? this.album(r.master_metadata_album_album_name, ar) : -1;
      tr = this.track(tname, ar, al, (r.spotify_track_uri || '').replace('spotify:track:', ''));
    } else if (r.episode_name && r.episode_show_name) {
      kind = 1; sh = this.shows.get(r.episode_show_name); ep = this.episode(r.episode_name, sh);
    } else if (r.audiobook_title) {
      kind = 2; sh = this.shows.get(r.audiobook_title); ep = this.episode(r.audiobook_chapter_title || r.audiobook_title, sh);
    } else return;
    const key = ts + '|' + (tr >= 0 ? 't' + tr : 'e' + ep);
    if (this.seen.has(key)) return; this.seen.add(key);
    let fl = 0;
    const reasonEnd = r.reason_end || 'unknown';
    if (r.skipped === true || r.skipped === 1 || (kind === 0 && reasonEnd === 'fwdbtn')) fl |= F_SKIP;
    if (r.shuffle) fl |= F_SHUFFLE;
    if (r.offline) fl |= F_OFFLINE;
    if (r.incognito_mode) fl |= F_INCOGNITO;
    this.rows.push({ ts, ms, tr, ar, al, ep, sh, kind, pf: this.platforms.get(platformGroup(r.platform)), cc: this.countries.get((r.conn_country || 'ZZ').toUpperCase()), rs: this.reasons.get(r.reason_start || 'unknown'), re: this.reasons.get(reasonEnd), fl });
    this.extended = true;
  }

  /** Basic "Account data" StreamingHistory_music_*.json / StreamingHistory_podcast_*.json */
  addBasic(r: any) {
    if (!r.endTime) return;
    const end = Date.parse(r.endTime.replace(' ', 'T') + 'Z');
    const ms = Math.max(0, +r.msPlayed || 0);
    if (!isFinite(end)) return;
    const ts = end - ms;
    let kind: number, tr = -1, ar = -1, ep = -1, sh = -1;
    if (r.trackName && r.artistName) {
      if (r.artistName === 'Unknown Artist' && r.trackName === 'Unknown Track') return;
      kind = 0; ar = this.artists.get(r.artistName); tr = this.track(r.trackName, ar, -1, '');
    } else if (r.podcastName && r.episodeName) {
      kind = 1; sh = this.shows.get(r.podcastName); ep = this.episode(r.episodeName, sh);
    } else return;
    const key = ts + '|' + (tr >= 0 ? 't' + tr : 'e' + ep);
    if (this.seen.has(key)) return; this.seen.add(key);
    this.rows.push({ ts, ms, tr, ar, al: -1, ep, sh, kind, pf: this.platforms.get('Невідомо'), cc: 0, rs: 0, re: 0, fl: 0 });
  }

  build(source: string, files: number): Dataset {
    const rows = this.rows; rows.sort((a, b) => a.ts - b.ts);
    const n = rows.length;
    const d: Dataset = {
      n, ts: new Float64Array(n), ms: new Uint32Array(n), tr: new Int32Array(n), ar: new Int32Array(n), al: new Int32Array(n), ep: new Int32Array(n), sh: new Int32Array(n),
      kind: new Uint8Array(n), pf: new Uint16Array(n), cc: new Uint16Array(n), rs: new Uint8Array(n), re: new Uint8Array(n), fl: new Uint8Array(n),
      hour: new Uint8Array(n), dow: new Uint8Array(n), day: new Int32Array(n), mon: new Int32Array(n),
      tracks: this.tracks, artists: this.artists.list, albums: this.albums, shows: this.shows.list, episodes: this.episodes,
      platforms: this.platforms.list, countries: this.countries.list, reasons: this.reasons.list, extended: this.extended, source, files,
    };
    const cache = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const r = rows[i];
      d.ts[i] = r.ts; d.ms[i] = r.ms; d.tr[i] = r.tr; d.ar[i] = r.ar; d.al[i] = r.al; d.ep[i] = r.ep; d.sh[i] = r.sh;
      d.kind[i] = r.kind; d.pf[i] = r.pf; d.cc[i] = r.cc; d.rs[i] = r.rs; d.re[i] = r.re; d.fl[i] = r.fl;
      // local calendar info, cached per UTC hour (timezone offsets are whole hours or half-hours; use 30-min buckets)
      const b = Math.floor(r.ts / 1800000);
      let c = cache.get(b);
      if (!c) {
        const dt = new Date(b * 1800000 + 1);
        const y = dt.getFullYear(), m = dt.getMonth(), dd = dt.getDate();
        c = [dt.getHours(), (dt.getDay() + 6) % 7, Math.round(Date.UTC(y, m, dd) / 86400000), y * 12 + m];
        cache.set(b, c);
      }
      d.hour[i] = c[0]; d.dow[i] = c[1]; d.day[i] = c[2]; d.mon[i] = c[3];
    }
    return d;
  }
}

function isJsonName(name: string) { return /\.json$/i.test(name) && !/(^|\/)__MACOSX\//.test(name) && !/(^|\/)\._/.test(name); }
function classify(name: string): 'ext' | 'basic' | null {
  const base = name.split('/').pop() || name;
  if (/^Streaming_History_(Audio|Video)_/i.test(base) || /^endsong/i.test(base)) return 'ext';
  if (/^StreamingHistory/i.test(base)) return 'basic';
  return null;
}

async function parse(files: { name: string; buf: ArrayBuffer }[]) {
  const jsons: { name: string; text: () => string }[] = [];
  let fi = 0;
  for (const f of files) {
    fi++;
    progress(5 + (fi / files.length) * 20, `Розпаковую ${f.name}…`);
    const u8 = new Uint8Array(f.buf);
    const isZip = u8[0] === 0x50 && u8[1] === 0x4b;
    if (isZip) {
      let entries: Record<string, Uint8Array>;
      try { entries = unzipSync(u8, { filter: (e) => isJsonName(e.name) && classify(e.name) !== null }); }
      catch { throw new Error(`Не вдалося розпакувати «${f.name}». Архів пошкоджений?`); }
      for (const [name, data] of Object.entries(entries)) jsons.push({ name, text: () => strFromU8(data) });
    } else if (/\.json$/i.test(f.name) || u8[0] === 0x5b || u8[0] === 0x7b) {
      jsons.push({ name: f.name, text: () => new TextDecoder().decode(u8) });
    }
  }
  const ext = jsons.filter((j) => classify(j.name) === 'ext' || (classify(j.name) === null));
  const basic = jsons.filter((j) => classify(j.name) === 'basic');
  const b = new Builder();
  const all = [...ext, ...basic];
  if (!all.length) throw new Error('У файлах не знайдено історії прослуховувань. Потрібні файли Streaming_History_Audio_*.json (розширена історія) або StreamingHistory_music_*.json.');
  let k = 0, used = 0;
  for (const j of all) {
    k++;
    progress(25 + (k / all.length) * 55, `Читаю ${j.name.split('/').pop()} (${k}/${all.length})…`);
    let arr: any;
    try { arr = JSON.parse(j.text()); } catch { continue; }
    if (!Array.isArray(arr) || !arr.length) continue;
    const sample = arr[0];
    if (sample && ('ms_played' in sample)) { if (b.extended || true) { arr.forEach((r: any) => b.addExtended(r)); used++; } }
    else if (sample && ('msPlayed' in sample)) {
      // basic data only when no extended data available (it duplicates the last year)
      if (!b.extended) { arr.forEach((r: any) => b.addBasic(r)); used++; }
    }
  }
  if (!b.rows.length) throw new Error('Файли прочитані, але записів про прослуховування в них немає.');
  progress(85, 'Рахую час, дні й години…');
  const d = b.build(b.extended ? 'Розширена історія' : 'Базові дані акаунта', used);
  progress(100, 'Готово');
  return d;
}

function transfer(d: Dataset): Transferable[] {
  return [d.ts, d.ms, d.tr, d.ar, d.al, d.ep, d.sh, d.kind, d.pf, d.cc, d.rs, d.re, d.fl, d.hour, d.dow, d.day, d.mon].map((a) => a.buffer);
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  try {
    let d: Dataset;
    if (e.data.type === 'demo') {
      progress(10, 'Генерую демо-історію…');
      const recs = generateDemo();
      progress(60, 'Обробляю…');
      const b = new Builder(); recs.forEach((r) => b.addExtended(r));
      d = b.build('Демо-дані', 1);
    } else d = await parse(e.data.files);
    post({ type: 'done', data: d }, transfer(d));
  } catch (err: any) {
    post({ type: 'error', msg: err?.message || String(err) });
  }
};
