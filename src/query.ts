// Query engine + a small natural-language parser (UA / EN / surzhyk-tolerant).
import { S, rangeIdx, dateToDay, dayToDate, nameOf, subOf, dowName, mNom, fmtMon, type Kind } from './data';
import { F_SKIP, F_SHUFFLE } from './types';
import { L } from './i18n';

export type Group = 'track' | 'artist' | 'album' | 'show' | 'hour' | 'dow' | 'month' | 'year' | 'platform' | 'country' | 'day' | 'none';
export interface Q {
  mode: 'top' | 'total' | 'first' | 'last' | 'day';
  group: Group; metric: 'ms' | 'plays' | 'skips' | 'unique';
  from: number; to: number; hours: [number, number] | null; dows: number[] | null;
  artist: number | null; track: number | null; artistText: string; trackText: string;
  skips: 'any' | 'only' | 'none'; shuffle: 'any' | 'only' | 'none'; kind: Kind; limit: number;
}
export const defaultQ = (): Q => ({ mode: 'top', group: 'artist', metric: 'ms', from: S.firstDay, to: S.lastDay, hours: null, dows: null, artist: null, track: null, artistText: '', trackText: '', skips: 'any', shuffle: 'any', kind: 'music', limit: 15 });

export interface Row { key: number; label: string; sub: string; ms: number; plays: number; skips: number; uniq: number; ent?: string }

export function filterIdx(q: Q): number[] {
  const d = S.d; const base = rangeIdx(q.from, q.to, q.kind);
  const at = q.artistText.trim().toLowerCase(), tt = q.trackText.trim().toLowerCase();
  const out: number[] = [];
  for (const i of base) {
    if (q.hours) { const h = d.hour[i]; const [a, b] = q.hours; if (a <= b ? h < a || h > b : h < a && h > b) continue; }
    if (q.dows && !q.dows.includes(d.dow[i])) continue;
    if (q.artist !== null && d.ar[i] !== q.artist) continue;
    if (q.track !== null && d.tr[i] !== q.track) continue;
    if (at && !(d.ar[i] >= 0 ? d.artists[d.ar[i]] : d.sh[i] >= 0 ? d.shows[d.sh[i]] : '').toLowerCase().includes(at)) continue;
    if (tt && !(d.tr[i] >= 0 ? d.tracks[d.tr[i]].n : d.ep[i] >= 0 ? d.episodes[d.ep[i]].n : '').toLowerCase().includes(tt)) continue;
    const sk = (d.fl[i] & F_SKIP) !== 0; if (q.skips === 'only' && !sk) continue; if (q.skips === 'none' && sk) continue;
    const sh = (d.fl[i] & F_SHUFFLE) !== 0; if (q.shuffle === 'only' && !sh) continue; if (q.shuffle === 'none' && sh) continue;
    out.push(i);
  }
  return out;
}

export function run(q: Q): { rows: Row[]; idx: number[]; total: Row } {
  const d = S.d; const idx = filterIdx(q);
  const total: Row = { key: -1, label: '', sub: '', ms: 0, plays: 0, skips: 0, uniq: 0 };
  const m = new Map<number, Row>(); const uniqSets = new Map<number, Set<number>>(); const allTracks = new Set<number>();
  const keyOf = (i: number): number => {
    switch (q.group) {
      case 'track': return d.tr[i] >= 0 ? d.tr[i] : -1;
      case 'artist': return d.ar[i] >= 0 ? d.ar[i] : -1;
      case 'album': return d.al[i];
      case 'show': return d.sh[i];
      case 'hour': return d.hour[i]; case 'dow': return d.dow[i]; case 'month': return d.mon[i]; case 'year': return Math.floor(d.mon[i] / 12);
      case 'platform': return d.pf[i]; case 'country': return d.cc[i]; case 'day': return d.day[i]; default: return 0;
    }
  };
  for (const i of idx) {
    const ply = d.ms[i] >= S.minPlay ? 1 : 0, sk = d.fl[i] & F_SKIP ? 1 : 0;
    total.ms += d.ms[i]; total.plays += ply; total.skips += sk; if (d.tr[i] >= 0) allTracks.add(d.tr[i]);
    const k = keyOf(i); if (k < 0) continue;
    let r = m.get(k); if (!r) { r = { key: k, label: '', sub: '', ms: 0, plays: 0, skips: 0, uniq: 0 }; m.set(k, r); }
    r.ms += d.ms[i]; r.plays += ply; r.skips += sk;
    if (d.tr[i] >= 0) { let u = uniqSets.get(k); if (!u) { u = new Set(); uniqSets.set(k, u); } u.add(d.tr[i]); }
  }
  total.uniq = allTracks.size;
  const rows = [...m.values()];
  rows.forEach((r) => { r.uniq = uniqSets.get(r.key)?.size || 0; [r.label, r.sub, r.ent] = labelOf(q.group, r.key); });
  const chrono = ['hour', 'dow', 'month', 'year', 'day'].includes(q.group);
  if (chrono) rows.sort((a, b) => a.key - b.key);
  else rows.sort((a, b) => metricOf(b, q.metric) - metricOf(a, q.metric));
  return { rows: chrono ? rows : rows.slice(0, q.limit), idx, total };
}
export const metricOf = (r: Row, m: Q['metric']) => (m === 'ms' ? r.ms : m === 'plays' ? r.plays : m === 'skips' ? r.skips : r.uniq);
function labelOf(g: Group, k: number): [string, string, string?] {
  const d = S.d;
  switch (g) {
    case 'track': return [nameOf('track', k), subOf('track', k), 'track'];
    case 'artist': return [nameOf('artist', k), '', 'artist'];
    case 'album': return [nameOf('album', k), subOf('album', k), 'album'];
    case 'show': return [nameOf('show', k), '', 'show'];
    case 'hour': return [String(k).padStart(2, '0') + ':00', ''];
    case 'dow': return [dowName(k), ''];
    case 'month': return [fmtMon(k), ''];
    case 'year': return [String(k), ''];
    case 'platform': return [d.platforms[k], ''];
    case 'country': return [d.countries[k], ''];
    case 'day': { const dt = dayToDate(k); return [dt.toISOString().slice(0, 10), ''] }
    default: return [L('Разом', 'Total'), ''];
  }
}

// ------------------------------------------------------------------ NL parser
const MONTHS: [RegExp, number][] = [
  [/січ|січень|january|jan\b|январ/, 0], [/лют|february|feb\b|феврал/, 1], [/берез|march|mar\b|март/, 2], [/квіт|april|apr\b|апрел/, 3], [/трав|may\b|мая|май/, 4], [/черв|june|jun\b|июн/, 5],
  [/лип|july|jul\b|июл/, 6], [/серп|august|aug\b|август/, 7], [/верес|september|sep\b|сентябр/, 8], [/жовт|october|oct\b|октябр/, 9], [/листоп|november|nov\b|ноябр/, 10], [/груд|december|dec\b|декабр/, 11],
];
const DOWS: [RegExp, number][] = [[/понеділ|monday|понедельн/, 0], [/вівтор|tuesday|вторн/, 1], [/серед|wednesday|сред/, 2], [/четвер|thursday|четверг/, 3], [/п.?ятниц|friday|пятниц/, 4], [/субот|saturday|суббот/, 5], [/неділ|sunday|воскрес/, 6]];

let nameIndex: { a: [string, number][]; t: [string, number][] } | null = null;
function names() {
  if (nameIndex && (nameIndex as any).n === S.d.n) return nameIndex;
  const a = S.d.artists.map((n, i) => [n.toLowerCase(), i] as [string, number]).filter(([n]) => n.length >= 2).sort((x, y) => y[0].length - x[0].length);
  const t = S.d.tracks.map((tr, i) => [tr.n.toLowerCase(), i] as [string, number]).filter(([n]) => n.length >= 3).sort((x, y) => y[0].length - x[0].length);
  nameIndex = { a, t }; (nameIndex as any).n = S.d.n; return nameIndex;
}
const contains = (hay: string, needle: string) => { const i = hay.indexOf(needle); if (i < 0) return false; const b = hay[i - 1], e = hay[i + needle.length]; const w = (c?: string) => !c || /[\s«»"'.,!?()\-:;]/.test(c); return w(b) && w(e); };

export interface Parsed { q: Q; understood: string[]; ok: boolean }
export function parse(text: string): Parsed {
  const s = ' ' + text.toLowerCase().replace(/[’`ʼ]/g, "'") + ' ';
  const q = defaultQ(); const u: string[] = [];
  q.kind = S.kind === 'podcast' ? 'podcast' : 'music';
  // entity / mode
  if (/подкаст|podcast|епізод|episode/.test(s)) { q.kind = 'podcast'; q.group = 'show'; }
  if (/трек|пісн|песн|song|track/.test(s)) q.group = 'track';
  if (/альбом|album/.test(s)) q.group = 'album';
  if (/артист|виконав|співак|исполнит|artist|singer|band|гурт/.test(s)) q.group = 'artist';
  if (/скільки|сколько|how much|how many|скіки|скікі/.test(s)) { q.mode = 'total'; }
  if (/вперше|впервые|first time|коли.{0,12}перш|when.{0,10}first|перший раз/.test(s)) q.mode = 'first';
  if (/востаннє|в последний|last time|останній раз/.test(s)) q.mode = 'last';
  if (/раз|plays|times|прослуховуван/.test(s) && !/першн|перш|first/.test(s)) q.metric = 'plays';
  if (/скіп|скип|skip/.test(s)) { q.metric = 'skips'; q.skips = 'only'; if (q.group === 'artist' && !/артист|artist/.test(s)) q.group = 'track'; }
  if (/о котрій|в который|which hour|what time|годин[иах]? доби|по годинах/.test(s)) { q.group = 'hour'; q.mode = 'top'; }
  if (/день тижня|днях тижня|weekday|по днях/.test(s)) { q.group = 'dow'; q.mode = 'top'; }
  if (/по місяцях|by month|помісячно/.test(s)) { q.group = 'month'; q.mode = 'top'; }
  if (/по роках|by year/.test(s)) { q.group = 'year'; q.mode = 'top'; }
  if (/пристро|device|платформ/.test(s)) q.group = 'platform';
  const lim = s.match(/(?:топ|top)[\s-]*(\d{1,3})/); if (lim) q.limit = Math.min(200, +lim[1]);

  // explicit date: 14.02.2023 / 2023-02-14 / 14 лютого 2023
  let day: number | null = null;
  let m1 = s.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/); if (m1) { const y = +m1[3] < 100 ? 2000 + +m1[3] : +m1[3]; day = dateToDay(y, +m1[2] - 1, +m1[1]); }
  m1 = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (!day && m1) day = dateToDay(+m1[1], +m1[2] - 1, +m1[3]);
  if (!day) { const md = s.match(/(\d{1,2})\s+([a-zа-яіїєґ']+)(?:\s+(\d{4}))?/); if (md) { const mo = MONTHS.find(([r]) => r.test(md[2])); if (mo) { const y = md[3] ? +md[3] : dayToDate(S.lastDay).getUTCFullYear(); day = dateToDay(y, mo[1], +md[1]); if (!md[3] && day > S.lastDay) day = dateToDay(y - 1, mo[1], +md[1]); } } }
  if (day !== null) { q.from = day; q.to = day; u.push(L('дата', 'date') + ': ' + dayToDate(day).toISOString().slice(0, 10)); if (q.mode === 'top' && !/топ|top/.test(s)) q.mode = 'day'; }
  else {
    const yr = s.match(/\b(20\d{2}|19\d{2})\b/);
    const mo = MONTHS.find(([r]) => r.test(s));
    let y = yr ? +yr[1] : null;
    if (!y && /минул(ого|ий) року|прошл(ого|ый) год|last year/.test(s)) y = dayToDate(S.lastDay).getUTCFullYear() - 1;
    if (!y && /цього року|этого года|this year|цей рік/.test(s)) y = dayToDate(S.lastDay).getUTCFullYear();
    if (mo && !/по місяцях|by month/.test(s)) { const yy = y ?? dayToDate(S.lastDay).getUTCFullYear(); q.from = dateToDay(yy, mo[1], 1); q.to = dateToDay(yy, mo[1] + 1, 0); u.push(`${mNom(mo[1])} ${yy}`); }
    else if (y) { q.from = dateToDay(y, 0, 1); q.to = dateToDay(y, 11, 31); u.push(String(y)); }
    if (/останні(х)? (\d+) дн|last (\d+) days/.test(s)) { const n = +(s.match(/(\d+) (?:дн|days)/)![1]); q.from = S.lastDay - n + 1; q.to = S.lastDay; u.push(L(`останні ${n} днів`, `last ${n} days`)); }
  }
  q.from = Math.max(S.firstDay, q.from); q.to = Math.min(S.lastDay, q.to);
  // time of day
  const hm = s.match(/\s(?:о|об|at|around)\s+(\d{1,2})(?::00)?(?!\d|[.:/]\d)\s*(ночі|ранку|утра|дня|вечора|вечера|am|pm)?/);
  if (hm && +hm[1] <= 24 && !/\d{1,2}\s+(січ|лют|бер|кві|тра|чер|лип|сер|вер|жов|лис|гру)/.test(hm[0])) { let h = +hm[1] % 24; const p = hm[2] || ''; if (/pm|вечор|вечер|дня/.test(p) && h < 12) h += 12; q.hours = [h, h]; u.push(`${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59`); }
  else if (/вночі|ночью|at night|ніч|night|ночн/.test(s)) { q.hours = [0, 4]; u.push(L('ніч 00–05', 'night 00–05')); }
  else if (/вранці|ранок|утром|morning|ранков/.test(s)) { q.hours = [5, 11]; u.push(L('ранок 05–12', 'morning 05–12')); }
  else if (/вдень|днем|afternoon|удень/.test(s)) { q.hours = [12, 17]; u.push(L('день 12–18', 'afternoon 12–18')); }
  else if (/ввечері|вечір|вечером|evening/.test(s)) { q.hours = [18, 23]; u.push(L('вечір 18–24', 'evening 18–24')); }
  const dw = DOWS.filter(([r]) => r.test(s)).map(([, k]) => k); if (/вихідн|выходн|weekend/.test(s)) dw.push(5, 6); if (/будн|weekday/.test(s) && !/день тижня/.test(s)) dw.push(0, 1, 2, 3, 4);
  if (dw.length && q.group !== 'dow') { q.dows = [...new Set(dw)]; u.push(q.dows.map(dowName).join(', ')); }
  // names
  const N = names();
  let artist: number | null = null, track: number | null = null;
  for (const [n, i] of N.a) if (n.length >= 3 || /[a-z]/.test(n) ? contains(s, n) : false) { artist = i; break; }
  for (const [n, i] of N.t) if (contains(s, n) && (artist === null || S.d.tracks[i].a === artist || n.length > (S.d.artists[artist]?.length || 0))) { track = i; break; }
  if (track !== null && (q.group === 'track' || /«|"/.test(s) || artist === null || S.d.tracks[track].a === artist)) { q.track = track; u.push('«' + S.d.tracks[track].n + '»'); if (q.group === 'track' && q.mode === 'top') q.mode = 'total'; }
  else if (artist !== null) { q.artist = artist; u.push(S.d.artists[artist]); if (q.group === 'artist') q.group = 'track'; if (q.mode === 'top' && /скільки|сколько|how/.test(s)) q.mode = 'total'; }
  if (q.mode === 'total') q.group = 'none';
  const ok = u.length > 0 || /топ|top|скільки|сколько|how|коли|when|найбільш|most|скіп|skip|о котрій|what time/.test(s);
  return { q, understood: u, ok };
}
