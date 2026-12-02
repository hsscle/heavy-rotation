// Library: a wall of covers + full pages for any artist, track or album (all-time numbers).
import { L } from '../i18n';
import { esc, $, $$, activate } from '../fx';
import { S, agg, top, nameOf, subOf, type Ent, type Metric, rangeIdx, aggregate, fmtDay, dayToDate, streaks, memo, fmtMon } from '../data';
import { num, dur, pct, hydrateCovers, daysLabel } from '../fmt';
import { art, empty } from '../ui';
import { chart, grid } from '../charts';
import { gsap } from '../motion';

let opening = false;
export function libFromNav() { if (!opening) st.open = null; opening = false; }
(window as any).__libNav = libFromNav;
const st = { ent: 'artist' as Ent, metric: 'ms' as Metric, q: '', shown: 48, open: null as null | { e: Ent; id: number } };
export function openEntity(e: Ent, id: number) { st.open = { e, id }; opening = true; scrollTo({ top: 0 }); (window as any).__go('library'); if (location.hash === '#library') (window as any).__rerender?.(); }
(window as any).__open = openEntity;

const allIdx = () => memo('lib-all', () => rangeIdx(S.firstDay, S.lastDay, 'music'));
const rankAll = (e: Ent) => memo('lib-rank-' + e, () => top(aggregate(allIdx(), e), 'ms', 1e6));
const col = (e: Ent): 'ar' | 'tr' | 'al' => (e === 'artist' ? 'ar' : e === 'track' ? 'tr' : 'al');

function stats(e: Ent, id: number) {
  const d = S.d as any; const c = d[col(e)]; const mine: number[] = []; for (const i of allIdx()) if (c[i] === id) mine.push(i);
  const idx = Int32Array.from(mine); let ms = 0, skips = 0; const days = new Map<number, number>(), mons = new Map<number, number>(), hours = new Float64Array(24);
  for (const i of mine) { ms += d.ms[i]; if (d.fl[i] & 1) skips++; days.set(d.day[i], (days.get(d.day[i]) || 0) + d.ms[i]); mons.set(d.mon[i], (mons.get(d.mon[i]) || 0) + d.ms[i]); hours[d.hour[i]] += d.ms[i]; }
  let bestDay = -1, bestMs = 0; days.forEach((v, k) => { if (v > bestMs) { bestMs = v; bestDay = k; } }); let pk = 0; hours.forEach((v, k) => { if (v > hours[pk]) pk = k; });
  const tracks = e === 'track' ? [] : top(aggregate(idx, 'track'), 'ms', 30); const rank = rankAll(e).findIndex((r) => r.id === id) + 1;
  const total = rankAll(e).reduce((s, r) => s + r.ms, 0) || 1;
  return { n: mine.length, ms, skips, first: mine[0], last: mine[mine.length - 1], bestDay, bestMs, pk, tracks, rank, share: ms / total, streak: streaks(days.keys()), days: days.size, mons, uri: e === 'track' ? d.tracks[id].uri : (tracks[0] ? d.tracks[tracks[0].id].uri : '') };
}

function wall() {
  const a = agg(st.ent); const q = st.q.trim().toLowerCase();
  const rows = top(a, st.metric, 1e6, q ? (id) => (nameOf(st.ent, id) + ' ' + subOf(st.ent, id)).toLowerCase().includes(q) : undefined);
  if (!rows.length) return empty(L('Нічого не знайдено.', 'Nothing found.'));
  const max = rows[0][st.metric] || 1;
  return `<div class="cw">${rows.slice(0, st.shown).map((r, k) => `<button class="cw-c ${k < 3 && !q ? 'big' : ''}" data-open="${st.ent}" data-id="${r.id}" style="--k:${Math.min(k, 24)}">
    <span class="cw-img">${art(st.ent, r.id, k < 3 && !q ? 360 : 220)}<em>${k + 1}</em></span>
    <b>${esc(nameOf(st.ent, r.id))}</b>${subOf(st.ent, r.id) ? `<i>${esc(subOf(st.ent, r.id))}</i>` : ''}
    <span class="cw-v"><span>${st.metric === 'ms' ? dur(r.ms, true) : num(r.plays) + ' ×'}</span><u style="--w:${((r[st.metric] / max) * 100).toFixed(1)}%"></u></span></button>`).join('')}</div>
    ${rows.length > st.shown ? `<button class="v2-more" id="cwmore">${L(`Показати ще (${num(rows.length - st.shown)})`, `Show more (${num(rows.length - st.shown)})`)}</button>` : ''}`;
}

function page(e: Ent, id: number) {
  const x = stats(e, id); const d = S.d; const name = nameOf(e, id); const sub = subOf(e, id);
  const kind = { artist: L('Артист', 'Artist'), track: L('Трек', 'Track'), album: L('Альбом', 'Album') }[e as 'artist'];
  const k = (l: string, v: string, n = '') => `<div class="ep-k"><span>${l}</span><b>${v}</b>${n ? `<i>${n}</i>` : ''}</div>`;
  const artistId = e === 'track' ? d.tracks[id].a : e === 'album' ? (d as any).albums[id]?.a : -1;
  return `<button class="v2-back" id="epback">← ${L('До бібліотеки', 'Back to library')}</button>
  <section class="ep-hero v2-bleed"><div class="ep-bg">${art(e, id, 400)}</div><div class="ep-in">
    <div class="ep-cover">${art(e, id, 360)}</div>
    <div class="ep-txt"><span class="v2-kick">${kind} · #${x.rank} ${L('за весь час', 'all time')}</span><h1>${esc(name)}</h1>${sub ? `<p class="ep-sub">${artistId >= 0 ? `<a data-open="artist" data-id="${artistId}">${esc(sub)}</a>` : esc(sub)}</p>` : ''}
    <p class="ep-line">${dur(x.ms)} · ${num(x.n)} ${L('прослуховувань', 'plays')} · ${pct(x.share, 2)} ${L('усієї твоєї музики', 'of all your music')}</p>
    ${x.uri ? `<button class="v2-play" id="epplay" data-track="${x.uri}">▶ ${L('Слухати', 'Play')}</button>` : ''}</div></div></section>
  <div class="ep-embed" id="epembed"></div>
  <div class="ep-ks">
    ${k(L('Хвилин разом', 'Minutes together'), num(Math.round(x.ms / 60000)))}
    ${k(L('Прослуховувань', 'Plays'), num(x.n), x.skips ? L(`${num(x.skips)} скіпнуто`, `${num(x.skips)} skipped`) : '')}
    ${e !== 'track' ? k(L('Різних пісень', 'Different songs'), num(x.tracks.length >= 30 ? x.tracks.length : x.tracks.length)) : k(L('Днів з ним', 'Days with it'), num(x.days))}
    ${k(L('Найдовша серія', 'Longest run'), `${x.streak.best} ${daysLabel(x.streak.best)}`)}
    ${k(L('Перший раз', 'First time'), fmtDay(d.day[x.first]))}
    ${k(L('Останній раз', 'Last time'), fmtDay(d.day[x.last]))}
    ${x.bestDay >= 0 ? k(L('Найгучніший день', 'Loudest day'), fmtDay(x.bestDay), dur(x.bestMs)) : ''}
    ${k(L('Твоя година', 'Your hour'), String(x.pk).padStart(2, '0') + ':00')}
  </div>
  <section class="ep-sec"><h2>${L('По місяцях', 'By month')}</h2><div class="ch" id="epch" style="height:240px"></div></section>
  ${x.tracks.length ? `<section class="ep-sec"><h2>${L('Пісні', 'Songs')}</h2><ol class="tl">${x.tracks.slice(0, 20).map((r, n) => `<li><button data-open="track" data-id="${r.id}"><span class="tl-n">${n + 1}</span>${art('track', r.id, 56)}<span class="tl-t"><b>${esc(nameOf('track', r.id))}</b><i>${esc(subOf('track', r.id))}</i></span><span class="tl-v">${dur(r.ms, true)}<i>${num(r.plays)} ×</i></span></button></li>`).join('')}</ol></section>` : ''}`;
}

export const libraryView = {
  html() {
    if (st.open) return `<div class="v2 lib">${page(st.open.e, st.open.id)}</div>`;
    const ents: [Ent, string][] = [['artist', L('Артисти', 'Artists')], ['track', L('Треки', 'Tracks')], ['album', L('Альбоми', 'Albums')]];
    return `<div class="v2 lib"><header class="v2-head"><span class="v2-kick">${esc(S.period.label)}</span><h1>${L('Бібліотека', 'Library')}</h1><p>${L('Усе, що ти слухав за вибраний період. Натисни на будь-яку обкладинку, щоб відкрити сторінку зі статистикою за весь час.', 'Everything you played in the selected period. Tap any cover for its all-time page.')}</p></header>
    <div class="v2-tools"><div class="v2-tabs">${ents.map(([e, l]) => `<button class="${st.ent === e ? 'on' : ''}" data-e="${e}">${l}</button>`).join('')}</div>
      <div class="v2-tabs sm"><button class="${st.metric === 'ms' ? 'on' : ''}" data-m="ms">${L('За часом', 'By time')}</button><button class="${st.metric === 'plays' ? 'on' : ''}" data-m="plays">${L('За разами', 'By plays')}</button></div>
      <input class="v2-search" id="lq" type="search" placeholder="${L('Пошук', 'Search')}" value="${esc(st.q)}" autocomplete="off"></div>
    <div id="cwall">${wall()}</div></div>`;
  },
  mount(root: HTMLElement) {
    root.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest('[data-open]') as HTMLElement | null; if (b && b.id !== 'epplay') { ev.stopPropagation(); openEntity(b.dataset.open as Ent, +b.dataset.id!); } }, true);
    if (st.open) { mountPage(root); return; }
    const re = () => { const h = $('#cwall', root); h.innerHTML = wall(); activate(h); hydrateCovers(h); intro(h); wire(h); };
    const wire = (h: HTMLElement) => { const m = h.querySelector<HTMLElement>('#cwmore'); if (m) m.onclick = () => { st.shown += 48; re(); }; };
    $$('[data-e]', root).forEach((b) => b.onclick = () => { st.ent = b.dataset.e as Ent; st.shown = 48; $$('[data-e]', root).forEach((x) => x.classList.toggle('on', x === b)); re(); });
    $$('[data-m]', root).forEach((b) => b.onclick = () => { st.metric = b.dataset.m as Metric; $$('[data-m]', root).forEach((x) => x.classList.toggle('on', x === b)); re(); });
    let t = 0; ($('#lq', root) as HTMLInputElement).oninput = (e) => { clearTimeout(t); t = window.setTimeout(() => { st.q = (e.target as HTMLInputElement).value; st.shown = 48; re(); }, 160); };
    intro(root); wire(root);
  },
};
// the wall assembles tile by tile
function intro(h: HTMLElement) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; gsap.fromTo(h.querySelectorAll('.cw-c'), { opacity: 0, y: 30, rotateX: -25 }, { opacity: 1, y: 0, rotateX: 0, duration: 0.6, ease: 'expo.out', stagger: { each: 0.025, from: 'start' } }); }

function mountPage(root: HTMLElement) {
  const o = st.open!; const x = stats(o.e, o.id);
  $('#epback', root).onclick = () => { st.open = null; (window as any).__rerender(); scrollTo({ top: 0 }); };
  const ms = [...x.mons.keys()].sort((a, b) => a - b); const all: number[] = []; if (ms.length) for (let m = ms[0]; m <= ms[ms.length - 1]; m++) all.push(m);
  chart(root.querySelector('#epch'), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('хв', 'min') }, xAxis: { type: 'category', data: all.map(fmtMon) }, yAxis: { type: 'value' }, series: [{ type: 'bar', barMaxWidth: 18, data: all.map((m) => Math.round((x.mons.get(m) || 0) / 60000)), itemStyle: { color: '#ff2a1c' } }] });
  const pb = root.querySelector<HTMLElement>('#epplay'); if (pb) pb.onclick = () => { $('#epembed', root).innerHTML = `<iframe src="https://open.spotify.com/embed/track/${pb.dataset.track}?utm_source=generator&theme=0" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`; };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { gsap.fromTo(root.querySelector('.ep-cover'), { clipPath: 'inset(50% 0 50% 0)', scale: 1.15 }, { clipPath: 'inset(0% 0 0% 0)', scale: 1, duration: 1, ease: 'expo.out' }); gsap.fromTo(root.querySelectorAll('.ep-txt > *'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: 'expo.out', delay: 0.2 }); }
}
export const _d = dayToDate;
