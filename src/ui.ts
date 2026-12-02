import { L } from './i18n';
import { esc, $, $$, activate } from './fx';
import { S, nameOf, subOf, type Ent, type TopRow, fmtDay, rangeIdx, aggregate, top, byMonth, byHour, fmtMon, isPlay, sessions, obsessions, keyArr } from './data';
import { num, dur, pct, sigil, hydrateCovers, playsLabel, hrs } from './fmt';
import { chart, C, grid, barGrad, disposeAll } from './charts';
import { F_SKIP } from './types';
import { isRu } from './russia';
import { icon } from './icons';
import { IMG, type ImgKey } from './img';

const HEAD_IMG: Record<string, ImgKey> = { I: 'nave', II: 'angel', III: 'spires', IV: 'fall', V: 'profile', VI: 'lucifer', VII: 'nave', VIII: 'fall', IX: 'angel', X: 'profile', XI: 'lucifer', XII: 'spires', '✠': 'profile' };
const HEAD_ICON: Record<string, string> = { I: 'cross', II: 'crown', III: 'moon', IV: 'compass', V: 'eye', VI: 'sparkle', VII: 'ghost', VIII: 'hourglass', IX: 'candle', X: 'dice', XI: 'bat', XII: 'wave', '✠': 'key', '●': 'wave' };
const FUN_SUB: Record<string, string> = { VI: 'forecast', VII: 'ask', X: 'game', IX: 'relics' };
export function head(n: string, title: string, sub: string, extra = '') {
  void HEAD_IMG; void HEAD_ICON; void icon;
  const back = FUN_SUB[n] ? `<a class="v2-back" href="#fun" onclick="event.preventDefault();window.__go('fun')">← ${L('Розваги', 'Fun')}</a>` : '';
  return `${back}<header class="v2-head vhead2"><h1>${esc(title)}</h1>${sub ? `<p>${sub.replace(/ · /g, '. ')}</p>` : ''}${extra}</header>`;
}
export function frame(title: string, body: string, opts: { cls?: string; idx?: string; right?: string; i?: number } = {}) {
  return `<section class="frame rv ${opts.cls || ''}" style="--i:${opts.i ?? 0}"><div class="fhead"><div class="mono">${opts.idx ? `<span class="idx">${opts.idx}</span>` : ''}${title}</div>${opts.right || ''}</div><div class="fbody">${body}</div></section>`;
}
/** Big number tile. value is animated if numeric. */
export function stat(label: string, value: number, unit: string, note = '', fmtKey = 'int', cls = '') {
  return `<div class="stat ${cls}"><div class="mono ash">${label}</div><div class="tall-wrap"><span class="tall" data-count="${value}" data-fmt="${fmtKey}">0</span></div><div class="unit">${unit}</div>${note ? `<div class="note">${note}</div>` : ''}</div>`;
}
export function art(e: Ent, id: number, size = 44) {
  const d = S.d; let name = nameOf(e, id), uri = '';
  if (e === 'track') uri = d.tracks[id].uri;
  else if (e === 'album') { for (let t = 0; t < d.tracks.length; t++) if (d.tracks[t].al === id && d.tracks[t].uri) { uri = d.tracks[t].uri; break; } }
  else if (e === 'artist') { uri = topTrackUri(id); }
  if (e === 'artist') name = d.artists[id];
  const sub = e === 'track' ? d.artists[d.tracks[id].a] : e === 'album' ? subOf('album', id) : '';
  const q = e === 'track' || e === 'album' || e === 'artist' ? ` data-qe="${e}" data-qn="${esc(name)}" data-qa="${esc(sub || '')}"` : '';
  return `<span class="art art-${e}" ${uri ? `data-uri="${uri}"` : ''}${q} style="--s:${size}px">${sigil(name, size)}</span>`;
}
const artistTop = new Map<number, string>();
function topTrackUri(a: number) {
  if (artistTop.has(a)) return artistTop.get(a)!;
  let best = -1, bp = -1; const d = S.d;
  for (let t = 0; t < d.tracks.length; t++) if (d.tracks[t].a === a && d.tracks[t].uri && S.trackPlays[t] > bp) { bp = S.trackPlays[t]; best = t; }
  const u = best >= 0 ? d.tracks[best].uri : ''; artistTop.set(a, u); return u;
}

export function rankList(rows: TopRow[], e: Ent, metric: 'ms' | 'plays', o: { start?: number; compact?: boolean } = {}) {
  if (!rows.length) return empty();
  const max = metric === 'ms' ? rows[0].ms : rows[0].plays;
  return `<ol class="rank ${o.compact ? 'compact' : ''}" data-m="deal">${rows.map((r, i) => {
    const v = metric === 'ms' ? r.ms : r.plays;
    const sub = subOf(e, r.id);
    const ru = (e === 'artist' && isRu(S.d.artists[r.id])) || (e === 'track' && isRu(S.d.artists[S.d.tracks[r.id].a])) || (e === 'album' && isRu(S.d.artists[S.d.albums[r.id].a]));
    return `<li class="rv ${ru ? 'ru' : ''}" style="--i:${Math.min(i, 14)}"><button class="rrow" data-ent="${e}" data-id="${r.id}">${ru ? '<span class="rusiren" title="!">⚠</span>' : ''}
      <span class="rn">${String((o.start || 0) + i + 1).padStart(2, '0')}</span>${art(e, r.id, o.compact ? 36 : 44)}
      <span class="rname"><b>${esc(nameOf(e, r.id))}</b>${sub ? `<i>${esc(sub)}</i>` : ''}<span class="rbar"><span style="width:${Math.max(2, (v / (max || 1)) * 100).toFixed(1)}%"></span></span></span>
      <span class="rv1">${metric === 'ms' ? dur(r.ms, true) : num(r.plays)}<small>${metric === 'ms' ? num(r.plays) + ' ' + playsLabel(r.plays) : dur(r.ms, true)}</small></span>
    </button></li>`;
  }).join('')}</ol>`;
}
export const empty = (msg = L('У цьому періоді тиша. Жодного звуку.', 'Silence in this period. Not a sound.')) => `<div class="empty"><span class="frak">✝</span><p class="mono ash">${msg}</p></div>`;

/** wire list rows → detail modal */
export function bindRows(root: HTMLElement) {
  root.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('[data-ent][data-id]') as HTMLElement | null;
    if (!b) return;
    const e = b.dataset.ent as Ent; if ((e === 'artist' || e === 'track' || e === 'album') && (window as any).__open) (window as any).__open(e, +b.dataset.id!); else openDetail(e, +b.dataset.id!);
  });
}

// ---------------- detail modal ----------------
let modalCharts: any[] = [];
export function openDetail(e: Ent, id: number) {
  if (e !== 'track' && e !== 'artist' && e !== 'album' && e !== 'show') return;
  closeDetail(true);
  const d = S.d, all = rangeIdx(S.firstDay, S.lastDay, 'all');
  const key = keyArr(e);
  const idx: number[] = []; for (const i of all) if (key[i] === id) idx.push(i);
  const I = Int32Array.from(idx);
  let plays = 0, ms = 0, skips = 0, comp = 0, compN = 0;
  for (const i of I) { ms += d.ms[i]; if (isPlay(i)) plays++; if (d.fl[i] & F_SKIP) skips++; const t = d.tr[i]; if (t >= 0 && S.trackMax[t] > 60000) { comp += Math.min(1, d.ms[i] / S.trackMax[t]); compN++; } }
  const first = I.length ? I[0] : -1, last = I.length ? I[I.length - 1] : -1;
  const ob = e === 'track' ? obsessions(I, 1)[0] : null;
  const byDayMap = new Map<number, number>(); for (const i of I) if (isPlay(i)) byDayMap.set(d.day[i], (byDayMap.get(d.day[i]) || 0) + 1);
  let peakDay = -1, peakN = 0; byDayMap.forEach((v, k) => { if (v > peakN) { peakN = v; peakDay = k; } });
  const totalMs = (() => { let s = 0; for (const i of all) if (d.kind[i] === 0) s += d.ms[i]; return s; })();
  const name = nameOf(e, id), sub = subOf(e, id);
  let rank = 0;
  if (e === 'artist' || e === 'track') { const a = aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), e); const v = a.ms[id]; for (let k = 0; k < a.size; k++) if (a.ms[k] > v) rank++; rank++; }
  let extra = '';
  if (e === 'artist') {
    const a = aggregate(I, 'track'); const rows = top(a, 'plays', 8);
    extra = `<div class="mono ash dsec">${L('Найзаслуханіші треки', 'Most played tracks')}</div>${rankList(rows, 'track', 'plays', { compact: true })}`;
  }
  if (e === 'track') {
    // neighbours: what you play right before/after
    const nb = new Map<number, number>();
    for (const i of I) for (const j of [i - 1, i + 1]) { if (j < 0 || j >= d.n) continue; const t = d.tr[j]; if (t >= 0 && t !== id && Math.abs(d.ts[j] - d.ts[i]) < 20 * 60000) nb.set(t, (nb.get(t) || 0) + 1); }
    const nbs = [...nb.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5);
    if (nbs.length) extra = `<div class="mono ash dsec">${L('Ходить у парі з', 'Usually paired with')}</div><div class="pairs">${nbs.map(([t, c]) => `<button class="pair" data-ent="track" data-id="${t}">${art('track', t, 28)}<span><b>${esc(nameOf('track', t))}</b><i>${esc(subOf('track', t))} · ${c}×</i></span></button>`).join('')}</div>`;
  }
  const uri = e === 'track' ? d.tracks[id].uri : '';
  const html = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="mback"></div><div class="mcard frame hot">
    <button class="mclose" aria-label="${L('Закрити', 'Close')}">✕</button>
    <div class="dhead">${art(e, id, 112)}<div><div class="mono red">${{ track: L('Трек', 'Track'), artist: L('Артист', 'Artist'), album: L('Альбом', 'Album'), show: L('Подкаст', 'Podcast') }[e as 'track']}${rank ? ` · #${rank} ${L('за весь час', 'all time')}` : ''}</div><h3>${esc(name)}</h3>${e === 'artist' || e === 'track' ? `<button class="dpage" onclick="window.__closeDetail&&window.__closeDetail();window.__artist(${e === 'artist' ? id : d.tracks[id].a})">${L('Сторінка артиста за весь час', 'Artist page, all time')} ↗</button>` : ''}${sub ? `<button class="dsub" ${e === 'track' ? `data-ent="artist" data-id="${d.tracks[id].a}"` : ''}>${esc(sub)}</button>` : ''}</div></div>
    <div class="dstats">
      <div><span class="mono ash">${L('Прослуховувань', 'Plays')}</span><b>${num(plays)}</b></div>
      <div><span class="mono ash">${L('Час', 'Time')}</span><b>${dur(ms, true)}</b></div>
      <div><span class="mono ash">${L('Частка твого часу', 'Share of your time')}</span><b>${pct(ms / (totalMs || 1), 2)}</b></div>
      <div><span class="mono ash">${L('Скіпів', 'Skips')}</span><b>${pct(skips / (I.length || 1))}</b></div>
      ${compN ? `<div><span class="mono ash">${L('Дослуховуєш', 'Completion')}</span><b>${pct(comp / compN)}</b></div>` : ''}
      <div><span class="mono ash">${L('Вперше', 'First')}</span><b>${first >= 0 ? fmtDay(d.day[first]) : '—'}</b></div>
      <div><span class="mono ash">${L('Востаннє', 'Last')}</span><b>${last >= 0 ? fmtDay(d.day[last]) : '—'}</b></div>
      ${peakDay >= 0 ? `<div><span class="mono ash">${L('Рекордний день', 'Peak day')}</span><b>${fmtDay(peakDay)} · ${peakN}×</b></div>` : ''}
    </div>
    ${ob && ob.plays >= 5 ? `<p class="quip">${L(`${fmtDay(ob.day)} ти увімкнув його <b>${ob.plays} разів</b> за день. Ми не засуджуємо. Майже.`, `On ${fmtDay(ob.day)} you played it <b>${ob.plays} times</b> in one day. No judgement. Almost.`)}</p>` : ''}
    ${uri && !uri.startsWith('demo') ? `<div class="embed"><iframe title="Spotify" src="https://open.spotify.com/embed/track/${uri}?utm_source=generator&theme=0" width="100%" height="80" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe></div>` : ''}
    <div class="mono ash dsec">${L('По місяцях', 'By month')}</div><div class="ch" id="dch1" style="height:170px"></div>
    <div class="mono ash dsec">${L('О котрій годині', 'Hour of day')}</div><div class="ch" id="dch2" style="height:120px"></div>
    ${extra}
  </div></div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  document.body.classList.add('modal-open');
  const m = $('.modal');
  activate(m); hydrateCovers(m);
  const bm = byMonth(I); const ks = [...bm.keys()].sort((a, b) => a - b);
  const months: number[] = []; if (ks.length) for (let k = ks[0]; k <= ks[ks.length - 1]; k++) months.push(k);
  modalCharts.push(chart($('#dch1', m), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('хв', 'min') }, xAxis: { type: 'category', data: months.map(fmtMon) }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: months.map((k) => Math.round((bm.get(k) || 0) / 60000)), itemStyle: { color: barGrad() }, barMaxWidth: 14 }] }));
  const bh = byHour(I);
  modalCharts.push(chart($('#dch2', m), { grid: grid({ top: 6 }), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('хв', 'min') }, xAxis: { type: 'category', data: [...Array(24).keys()].map((h) => String(h).padStart(2, '0')) }, yAxis: { type: 'value', show: false }, series: [{ type: 'bar', data: [...bh].map((v) => Math.round(v / 60000)), itemStyle: { color: C.bone2 }, barMaxWidth: 10 }] }));
  const close = () => closeDetail();
  $('.mclose', m).onclick = close; $('.mback', m).onclick = close;
  bindRows($('.mcard', m));
  ($('.mclose', m) as HTMLElement).focus();
}
export function closeDetail(instant = false) {
  const m = $('.modal'); if (!m) return;
  modalCharts.forEach((c) => c?.dispose()); modalCharts = [];
  document.body.classList.remove('modal-open');
  if (instant) { m.remove(); return; }
  m.classList.add('closing'); setTimeout(() => m.remove(), 260);
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail(); });

export { disposeAll, $, $$ };
export const hours = (ms: number) => hrs(ms);
export { sessions };
(window as any).__closeDetail = () => closeDetail(true);
(window as any).__detail = (e: Ent, id: number) => openDetail(e, id);
