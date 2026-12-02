// Artist page: any artist you have ever played, everything about them across your whole history.
import { L } from '../i18n';
import { esc, $, activate } from '../fx';
import { S, rangeIdx, aggregate, top, nameOf, subOf, fmtDay, dayToDate, streaks, memo } from '../data';
import { num, dur, pct, hydrateCovers, daysLabel } from '../fmt';
import { head, art, empty, rankList } from '../ui';
import { chart, C, grid } from '../charts';
import { gsap } from '../motion';

let cur = -1;
const allIdx = () => memo('artist-all', () => rangeIdx(S.firstDay, S.lastDay, 'music'));
const allAgg = () => memo('artist-agg', () => aggregate(allIdx(), 'artist'));
const ranked = () => memo('artist-rank', () => top(allAgg(), 'ms', 1e6));

function stats(a: number) {
  const d = S.d; const idx = allIdx(); const mine: number[] = [];
  for (const i of idx) if (d.ar[i] === a) mine.push(i);
  const sel = Int32Array.from(mine); let ms = 0, skips = 0; const days = new Map<number, number>(); const years = new Map<number, number>(); const hours = new Float64Array(24);
  for (const i of mine) { ms += d.ms[i]; if (d.fl[i] & 1) skips++; days.set(d.day[i], (days.get(d.day[i]) || 0) + d.ms[i]); const y = dayToDate(d.day[i]).getUTCFullYear(); years.set(y, (years.get(y) || 0) + d.ms[i]); hours[d.hour[i]] += d.ms[i]; }
  let bestDay = -1, bestMs = 0; days.forEach((v, k) => { if (v > bestMs) { bestMs = v; bestDay = k; } });
  let peakH = 0; hours.forEach((v, k) => { if (v > hours[peakH]) peakH = k; });
  const tr = aggregate(sel, 'track'); const tops = top(tr, 'ms', 50); let songs = 0; for (let k = 0; k < tr.size; k++) if (tr.plays[k] > 0) songs++;
  const al = aggregate(sel, 'album'); let albums = 0; for (let k = 0; k < al.size; k++) if (al.plays[k] > 0) albums++;
  const rank = ranked().findIndex((r) => r.id === a) + 1; const total = ranked().reduce((s, r) => s + r.ms, 0) || 1;
  return { n: mine.length, ms, skips, first: mine[0], last: mine[mine.length - 1], bestDay, bestMs, peakH, songs, albums, tops, years, rank, share: ms / total, streak: streaks(days.keys()), activeDays: days.size };
}

function search(q: string) {
  const s = q.trim().toLowerCase(); const r = ranked();
  return (s ? r.filter((x) => nameOf('artist', x.id).toLowerCase().includes(s)) : r).slice(0, 12);
}

function page(a: number) {
  const x = stats(a); const d = S.d; const name = nameOf('artist', a);
  let li = 0; const letters = name.split(/\s+/).map((w) => `<span class="hx-w">${[...w].map((ch) => `<span class="hx-l" style="--i:${li++}">${esc(ch)}</span>`).join('')}</span>`).join('');
  const k = (label: string, v: string, note = '') => `<div class="ak"><span>${label}</span><b>${v}</b>${note ? `<i>${note}</i>` : ''}</div>`;
  return `<section class="hex rv">
    <div class="hx-lens" aria-hidden="true"></div>
    <div class="hx-art">${art('artist', a, 220)}</div>
    <h3 class="hx-name" aria-label="${esc(name)}">${letters}</h3>
    <p class="hx-rank">#${x.rank} ${L('з', 'of')} ${num(ranked().length)} ${L('артистів за весь час', 'artists, all time')} · ${pct(x.share, 2)} ${L('усієї твоєї музики', 'of all your music')}</p>
  </section>
  <div class="aks">
    ${k(L('Хвилин разом', 'Minutes together'), num(Math.round(x.ms / 60000)), dur(x.ms))}
    ${k(L('Прослуховувань', 'Plays'), num(x.n), x.skips ? L(`з них ${num(x.skips)} скіпнуто`, `${num(x.skips)} skipped`) : '')}
    ${k(L('Різних пісень', 'Different songs'), num(x.songs), L(`з ${num(x.albums)} альбомів`, `from ${num(x.albums)} albums`))}
    ${k(L('Днів з ним', 'Days with them'), num(x.activeDays), L(`найдовше ${x.streak.best} ${daysLabel(x.streak.best)} поспіль`, `longest run ${x.streak.best} days`))}
    ${k(L('Перший раз', 'First time'), fmtDay(d.day[x.first]), d.tr[x.first] >= 0 ? esc(nameOf('track', d.tr[x.first])) : '')}
    ${k(L('Останній раз', 'Last time'), fmtDay(d.day[x.last]), d.tr[x.last] >= 0 ? esc(nameOf('track', d.tr[x.last])) : '')}
    ${x.bestDay >= 0 ? k(L('Найгучніший день', 'Loudest day'), fmtDay(x.bestDay), dur(x.bestMs)) : ''}
    ${k(L('Твоя година з ним', 'Your hour with them'), String(x.peakH).padStart(2, '0') + ':00')}
  </div>
  <div class="two">
    <section class="frame rv"><div class="fhead"><div class="mono">${L('Хвилини по роках', 'Minutes by year')}</div></div><div class="fbody"><div class="ch" id="ayr" style="height:240px"></div></div></section>
    <section class="frame rv"><div class="fhead"><div class="mono">${L('Пісні за весь час', 'Songs, all time')}</div></div><div class="fbody">${x.tops.length ? rankList(x.tops.slice(0, 15), 'track', 'ms') : empty()}</div></section>
  </div>`;
}

export const artistView = {
  html() {
    if (!ranked().length) return head('✦', L('Артист', 'Artist'), '') + empty();
    if (cur < 0 || !allAgg().ms[cur]) cur = ranked()[0].id;
    return `${head('✦', L('Артист', 'Artist'), L('будь-хто, кого ти колись слухав. Усі цифри за весь час, незалежно від вибраного періоду.', 'anyone you have ever played. All numbers are all-time, whatever period is selected.'))}
    <div class="afind rv"><input id="aq" type="search" autocomplete="off" placeholder="${L('Почни вводити ім’я артиста', 'Start typing an artist')}" aria-label="${L('Пошук артиста', 'Artist search')}"><ol id="asug" class="asug"></ol></div>
    <div id="apage">${page(cur)}</div>`;
  },
  mount(root: HTMLElement) {
    if (!ranked().length) return;
    const q = $('#aq', root) as HTMLInputElement, sug = $('#asug', root);
    const show = (a: number) => { cur = a; const h = $('#apage', root); h.innerHTML = page(a); activate(h); hydrateCovers(h); draw(root); intro(h); sug.innerHTML = ''; q.value = ''; scrollTo({ top: (root.querySelector('.afind') as HTMLElement).offsetTop - 60, behavior: 'smooth' }); };
    const list = () => { const r = search(q.value); sug.innerHTML = r.map((x, i) => `<li><button data-a="${x.id}" class="${i === 0 ? 'hi' : ''}"><b>${esc(nameOf('artist', x.id))}</b><span>${num(Math.round(x.ms / 60000))} ${L('хв', 'min')}</span></button></li>`).join(''); sug.querySelectorAll<HTMLElement>('[data-a]').forEach((b) => b.onclick = () => show(+b.dataset.a!)); };
    q.addEventListener('input', list); q.addEventListener('focus', list);
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = sug.querySelector<HTMLElement>('[data-a]'); if (b) show(+b.dataset.a!); } if (e.key === 'Escape') sug.innerHTML = ''; });
    root.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('.afind')) sug.innerHTML = ''; });
    draw(root); intro($('#apage', root));
  },
  open(a: number) { cur = a; (window as any).__go('artist'); },
};
(window as any).__artist = (a: number) => (window as any).__open ? (window as any).__open('artist', a) : artistView.open(a);

function draw(root: HTMLElement) {
  const x = stats(cur); const ys = [...x.years.keys()].sort();
  chart(root.querySelector('#ayr'), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('хв', 'min') }, xAxis: { type: 'category', data: ys.map(String) }, yAxis: { type: 'value' },
    series: [{ type: 'bar', barMaxWidth: 34, data: ys.map((y) => Math.round((x.years.get(y) || 0) / 60000)), itemStyle: { color: (p: any) => (p.dataIndex % 2 ? '#2f4bff' : '#ff2a1c') } }] });
}
// HEX-style reveal: letters arrive one at a time in their own slab, lens flicks open
function intro(h: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ls = h.querySelectorAll('.hx-l'); const lens = h.querySelector('.hx-lens');
  gsap.fromTo(lens, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'steps(5)' });
  gsap.fromTo(ls, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.01, stagger: 0.07, ease: 'none' });
  gsap.fromTo(h.querySelector('.hx-art'), { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'steps(6)', delay: 0.2 });
}
export const _C = C; export const _sub = subOf;
