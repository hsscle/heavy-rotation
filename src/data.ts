import type { Dataset } from './types';
import { F_SKIP } from './types';
import { lang, L } from './i18n';

export type Kind = 'music' | 'podcast' | 'all';
export interface Period { id: string; from: number; to: number; label: string }

export const S: {
  d: Dataset; minPlay: number; kind: Kind; period: Period; covers: boolean;
  firstDay: number; lastDay: number; years: number[];
  trackFirst: Int32Array; artistFirst: Int32Array; trackMax: Uint32Array; trackPlays: Uint32Array;
} = {} as any;

const listeners = new Set<() => void>();
export const onChange = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
export const emit = () => { cache.clear(); listeners.forEach((f) => f()); };
const cache = new Map<string, any>();
export function memo<T>(key: string, f: () => T): T {
  const k = key + '|' + stateKey();
  if (cache.has(k)) return cache.get(k);
  const v = f(); cache.set(k, v); return v;
}
export const stateKey = () => `${S.kind}|${S.minPlay}|${S.period.from}|${S.period.to}`;

export function init(d: Dataset) {
  S.d = d;
  S.minPlay = +(localStorage.getItem('ss.minPlay') ?? 30000);
  S.covers = localStorage.getItem('ss.covers') !== '0';
  S.kind = d.kind.some((k) => k === 0) ? 'music' : 'all';
  S.firstDay = d.day[0]; S.lastDay = d.day[d.n - 1];
  const ys = new Set<number>(); for (let i = 0; i < d.n; i += 1) ys.add(Math.floor(d.mon[i] / 12));
  S.years = [...ys].sort((a, b) => a - b);
  // global per-track/artist facts
  const nt = d.tracks.length, na = d.artists.length;
  S.trackFirst = new Int32Array(nt).fill(-1); S.artistFirst = new Int32Array(na).fill(-1);
  S.trackMax = new Uint32Array(nt); S.trackPlays = new Uint32Array(nt);
  for (let i = 0; i < d.n; i++) {
    const t = d.tr[i]; if (t < 0) continue;
    if (S.trackFirst[t] < 0) S.trackFirst[t] = i;
    const a = d.ar[i]; if (S.artistFirst[a] < 0) S.artistFirst[a] = i;
    if (d.ms[i] > S.trackMax[t]) S.trackMax[t] = d.ms[i];
    if (d.ms[i] >= 30000) S.trackPlays[t]++;
  }
  S.period = periodOf('all');
  cache.clear();
}

// ---------- dates ----------
export const dayToDate = (day: number) => new Date(day * 86400000); // use getUTC*
export const dateToDay = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / 86400000);
const M_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const M_NOM = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const M_SH = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const M_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const D_UK = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота', 'Неділя'];
const D_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const mGen = (m: number) => (lang === 'en' ? M_EN[m] : M_GEN[m]);
export const mNom = (m: number) => (lang === 'en' ? M_EN[m] : M_NOM[m]);
export const mShort = (m: number) => (lang === 'en' ? M_EN[m].slice(0, 3) : M_SH[m]);
export const dowName = (i: number) => (lang === 'en' ? D_EN[i] : D_UK[i]);
export const dowShort = (i: number) => (lang === 'en' ? D_EN[i].slice(0, 3) : ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'][i]);
export function fmtDay(day: number, withYear = true) {
  const dt = dayToDate(day); const y = withYear ? ' ' + dt.getUTCFullYear() : '';
  return lang === 'en' ? `${M_EN[dt.getUTCMonth()].slice(0, 3)} ${dt.getUTCDate()}${withYear ? ', ' + dt.getUTCFullYear() : ''}` : `${dt.getUTCDate()} ${M_GEN[dt.getUTCMonth()]}${y}`;
}
export const fmtMon = (mon: number) => `${mShort(mon % 12)} ${Math.floor(mon / 12)}`;
export function fmtTime(ts: number) { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }

export function periodOf(id: string, from?: number, to?: number): Period {
  const LD = S.lastDay, F = S.firstDay;
  if (id === 'all') return { id, from: F, to: LD, label: L('Весь час', 'All time') };
  if (/^y\d{4}$/.test(id)) { const y = +id.slice(1); return { id, from: Math.max(F, dateToDay(y, 0, 1)), to: Math.min(LD, dateToDay(y, 11, 31)), label: String(y) }; }
  if (id === '6m') return { id, from: Math.max(F, LD - 182), to: LD, label: L('6 місяців', '6 months') };
  if (id === '30d') return { id, from: Math.max(F, LD - 29), to: LD, label: L('Місяць', 'Month') };
  if (id === '7d') return { id, from: Math.max(F, LD - 6), to: LD, label: L('Тиждень', 'Week') };
  const a = Math.max(F, Math.min(from!, to!)), b = Math.min(LD, Math.max(from!, to!));
  return { id: 'custom', from: a, to: b, label: `${fmtDay(a)} — ${fmtDay(b)}` };
}

// ---------- selection ----------
function lowerDay(day: number) { const a = S.d.day; let lo = 0, hi = S.d.n; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < day) lo = m + 1; else hi = m; } return lo; }

/** Indices for a day range + current kind filter. Data is sorted by time so day is (almost) monotonic. */
export function rangeIdx(from: number, to: number, kind: Kind = S.kind): Int32Array {
  const d = S.d;
  const lo = Math.max(0, lowerDay(from) - 50), hi = Math.min(d.n, lowerDay(to + 1) + 50);
  const out = new Int32Array(hi - lo); let k = 0;
  for (let i = lo; i < hi; i++) {
    const dd = d.day[i]; if (dd < from || dd > to) continue;
    if (kind === 'music' ? d.kind[i] !== 0 : kind === 'podcast' ? d.kind[i] === 0 : false) continue;
    out[k++] = i;
  }
  return out.subarray(0, k);
}
export const sel = () => memo('sel', () => rangeIdx(S.period.from, S.period.to));
export const isPlay = (i: number) => S.d.ms[i] >= S.minPlay;
export const isSkip = (i: number) => (S.d.fl[i] & F_SKIP) !== 0;

// ---------- names ----------
export type Ent = 'track' | 'artist' | 'album' | 'show' | 'episode';
export const nameOf = (e: Ent, id: number): string => {
  const d = S.d;
  if (id < 0) return '—';
  switch (e) {
    case 'track': return d.tracks[id].n;
    case 'artist': return d.artists[id];
    case 'album': return d.albums[id].n;
    case 'show': return d.shows[id];
    case 'episode': return d.episodes[id].n;
  }
};
export const subOf = (e: Ent, id: number): string => {
  const d = S.d;
  if (e === 'track') return d.artists[d.tracks[id].a];
  if (e === 'album') return d.artists[d.albums[id].a];
  if (e === 'episode') return d.shows[d.episodes[id].s];
  return '';
};
export const keyArr = (e: Ent): Int32Array => ({ track: S.d.tr, artist: S.d.ar, album: S.d.al, show: S.d.sh, episode: S.d.ep }[e]);
export const tableSize = (e: Ent) => ({ track: S.d.tracks.length, artist: S.d.artists.length, album: S.d.albums.length, show: S.d.shows.length, episode: S.d.episodes.length }[e]);

// ---------- aggregation ----------
export interface Agg { plays: Uint32Array; ms: Float64Array; skips: Uint32Array; first: Int32Array; last: Int32Array; size: number }
export function aggregate(idx: Int32Array, e: Ent): Agg {
  const key = keyArr(e), size = tableSize(e), d = S.d;
  const a: Agg = { plays: new Uint32Array(size), ms: new Float64Array(size), skips: new Uint32Array(size), first: new Int32Array(size).fill(-1), last: new Int32Array(size).fill(-1), size };
  for (let j = 0; j < idx.length; j++) {
    const i = idx[j], k = key[i]; if (k < 0) continue;
    a.ms[k] += d.ms[i];
    if (d.ms[i] >= S.minPlay) a.plays[k]++;
    if (d.fl[i] & F_SKIP) a.skips[k]++;
    if (a.first[k] < 0) a.first[k] = i;
    a.last[k] = i;
  }
  return a;
}
export type Metric = 'ms' | 'plays';
export interface TopRow { id: number; plays: number; ms: number; skips: number; first: number; last: number }
export function top(a: Agg, metric: Metric, n: number, filter?: (id: number) => boolean): TopRow[] {
  const ids: number[] = [];
  for (let k = 0; k < a.size; k++) if (a.ms[k] > 0 && (!filter || filter(k))) ids.push(k);
  const m = metric === 'ms' ? a.ms : a.plays, alt = metric === 'ms' ? a.plays : a.ms;
  ids.sort((x, y) => m[y] - m[x] || alt[y] - alt[x]);
  return ids.slice(0, n).map((id) => ({ id, plays: a.plays[id], ms: a.ms[id], skips: a.skips[id], first: a.first[id], last: a.last[id] }));
}
export const agg = (e: Ent) => memo('agg' + e, () => aggregate(sel(), e));

// ---------- totals ----------
export interface Totals { ms: number; plays: number; streams: number; tracks: number; artists: number; albums: number; shows: number; days: number; activeDays: number; skips: number; first: number; last: number }
export function totals(idx: Int32Array): Totals {
  const d = S.d; let ms = 0, plays = 0, skips = 0;
  const tr = new Set<number>(), ar = new Set<number>(), al = new Set<number>(), sh = new Set<number>(), days = new Set<number>();
  for (let j = 0; j < idx.length; j++) {
    const i = idx[j]; ms += d.ms[i]; if (d.ms[i] >= S.minPlay) plays++; if (d.fl[i] & F_SKIP) skips++;
    if (d.tr[i] >= 0) tr.add(d.tr[i]); if (d.ar[i] >= 0) ar.add(d.ar[i]); if (d.al[i] >= 0) al.add(d.al[i]); if (d.sh[i] >= 0) sh.add(d.sh[i]);
    days.add(d.day[i]);
  }
  const first = idx.length ? d.day[idx[0]] : S.period.from, last = idx.length ? d.day[idx[idx.length - 1]] : S.period.to;
  return { ms, plays, streams: idx.length, tracks: tr.size, artists: ar.size, albums: al.size, shows: sh.size, days: S.period.to - S.period.from + 1, activeDays: days.size, skips, first, last };
}
export const tot = () => memo('tot', () => totals(sel()));

export function byHour(idx: Int32Array) { const h = new Float64Array(24); for (const i of idx) h[S.d.hour[i]] += S.d.ms[i]; return h; }
export function byDow(idx: Int32Array) { const h = new Float64Array(7); for (const i of idx) h[S.d.dow[i]] += S.d.ms[i]; return h; }
export function heat(idx: Int32Array) { const h = new Float64Array(7 * 24); for (const i of idx) h[S.d.dow[i] * 24 + S.d.hour[i]] += S.d.ms[i]; return h; }
export function byDay(idx: Int32Array) { const m = new Map<number, number>(); for (const i of idx) m.set(S.d.day[i], (m.get(S.d.day[i]) || 0) + S.d.ms[i]); return m; }
export function byMonth(idx: Int32Array) { const m = new Map<number, number>(); for (const i of idx) m.set(S.d.mon[i], (m.get(S.d.mon[i]) || 0) + S.d.ms[i]); return m; }
export function monthRange(): number[] {
  const a = dayToDate(S.period.from), b = dayToDate(S.period.to);
  const out: number[] = []; for (let m = a.getUTCFullYear() * 12 + a.getUTCMonth(); m <= b.getUTCFullYear() * 12 + b.getUTCMonth(); m++) out.push(m); return out;
}

export function streaks(days: Iterable<number>) {
  const arr = [...days].sort((a, b) => a - b); let best = 0, bestEnd = 0, cur = 0, prev = -9;
  for (const d of arr) { cur = d === prev + 1 ? cur + 1 : 1; if (cur > best) { best = cur; bestEnd = d; } prev = d; }
  return { best, bestStart: bestEnd - best + 1, bestEnd, current: arr.length && arr[arr.length - 1] >= S.lastDay - 1 ? cur : 0 };
}

export function sessions(idx: Int32Array, gapMs = 30 * 60000) {
  const d = S.d; const out: { a: number; b: number; ms: number; n: number }[] = [];
  let a = -1, endT = 0, ms = 0, n = 0, b = -1;
  for (const i of idx) {
    if (a < 0 || d.ts[i] - endT > gapMs) { if (a >= 0) out.push({ a, b, ms, n }); a = i; ms = 0; n = 0; }
    ms += d.ms[i]; n++; b = i; endT = Math.max(endT, d.ts[i] + d.ms[i]);
  }
  if (a >= 0) out.push({ a, b, ms, n });
  return out;
}

/** Max plays of one track within a single day */
export function obsessions(idx: Int32Array, n = 10) {
  const d = S.d; const m = new Map<number, number>();
  for (const i of idx) { const t = d.tr[i]; if (t < 0 || d.ms[i] < S.minPlay) continue; const k = t * 100000 + (d.day[i] - S.firstDay); m.set(k, (m.get(k) || 0) + 1); }
  const arr = [...m.entries()].sort((a, b) => b[1] - a[1]);
  const out: { tr: number; day: number; plays: number }[] = []; const used = new Set<number>();
  for (const [k, v] of arr) { const t = Math.floor(k / 100000); if (used.has(t)) continue; used.add(t); out.push({ tr: t, day: (k % 100000) + S.firstDay, plays: v }); if (out.length >= n) break; }
  return out;
}

export function shareOf(a: number, b: number) { return b > 0 ? a / b : 0; }
