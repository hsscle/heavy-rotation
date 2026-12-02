import { L } from '../i18n';
import { esc, $, $$, activate } from '../fx';
import { S, sel, agg, top, nameOf, subOf, type Ent, type Metric, monthRange, fmtMon, keyArr } from '../data';
import { num, dur, hydrateCovers } from '../fmt';
import { head, rankList, empty, art } from '../ui';
import { orbit, dotWord } from '../devices2';
import { chart, C, PAL, grid } from '../charts';

const st = { ent: 'artist' as Ent, metric: 'ms' as Metric, limit: 25, q: '' };

function list() {
  const a = agg(st.ent);
  const q = st.q.trim().toLowerCase();
  const rows = top(a, st.metric, q ? 100000 : st.limit, q ? (id) => (nameOf(st.ent, id) + ' ' + subOf(st.ent, id)).toLowerCase().includes(q) : undefined).slice(0, q ? 200 : st.limit);
  if (!rows.length) return empty(q ? L('Нічого не знайдено. Навіть у темряві.', 'Nothing found. Not even in the dark.') : undefined);
  // podium for first three
  const bd = rows.slice(0, 24);
  const pod = !q && rows.length >= 6 ? `<section class="orb bleed" id="orbit"><canvas class="dots" aria-hidden="true"></canvas><div class="o-meta"><span>${L('Топ', 'Top')} ${bd.length}</span><span>${esc(S.period.label)}</span><span>${L('Тягни кільце. Клікни обкладинку.', 'Drag the ring. Click a cover.')}</span></div>${bd.map((r, k) => `<button class="oc" data-ent="${st.ent}" data-id="${r.id}" data-k="${k}">${art(st.ent, r.id, k < 3 ? 120 : 84)}</button>`).join('')}<div class="oc-feature" hidden></div></section>` : '';
  return pod + rankList(rows, st.ent, st.metric, { start: 0 });
}

export const topView = {
  html() {
    const ents: [Ent, string][] = S.kind === 'podcast' ? [['show', L('Подкасти', 'Shows')], ['episode', L('Епізоди', 'Episodes')]] : [['artist', L('Артисти', 'Artists')], ['track', L('Треки', 'Tracks')], ['album', L('Альбоми', 'Albums')]];
    if (!ents.some(([e]) => e === st.ent)) st.ent = ents[0][0];
    return `${head('II', L('Топи', 'Charts'), `${esc(S.period.label)} · ${L('реліквії твого слуху', 'relics of your hearing')}`)}
    <div class="tools rv">
      <div class="seg big" role="tablist">${ents.map(([e, l]) => `<button role="tab" class="${st.ent === e ? 'on' : ''}" data-e="${e}">${l}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="${L('Сортувати за', 'Sort by')}"><button class="${st.metric === 'ms' ? 'on' : ''}" data-m="ms">${L('Хвилини', 'Minutes')}</button><button class="${st.metric === 'plays' ? 'on' : ''}" data-m="plays">${L('Рази', 'Plays')}</button></div>
      <div class="seg" role="group" aria-label="${L('Скільки', 'How many')}">${[10, 25, 50, 100].map((n) => `<button class="${st.limit === n ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div>
      <label class="search"><span class="mono ash">⌕</span><input type="search" id="tq" placeholder="${L('Знайти…', 'Find…')}" value="${esc(st.q)}" autocomplete="off"></label>
    </div>
    <div id="tlist">${list()}</div>
    ${S.kind !== 'podcast' ? `<section class="frame rv race-frame"><div class="fhead"><div class="mono"><span class="idx">∿</span>${L('Перегони артистів: хто кого обганяв місяць за місяцем', 'Artist race: who overtook whom, month by month')}</div><button class="ghost" id="race"><span class="x">▶</span>${L('Запустити', 'Run')}</button></div><div class="fbody"><div class="ch" id="racech" style="height:420px"></div><div class="mono ash" id="racemon" style="text-align:right;font-size:12px"></div></div></section>` : ''}`;
  },
  mount(root: HTMLElement) {
    const relist = () => { const h = $('#tlist', root); h.innerHTML = list(); activate(h); hydrateCovers(h); mountOrbit(h); };
    mountOrbit(root);
    $$('[data-e]', root).forEach((b) => b.onclick = () => { st.ent = b.dataset.e as Ent; $$('[data-e]', root).forEach((x) => x.classList.toggle('on', x === b)); relist(); });
    $$('[data-m]', root).forEach((b) => b.onclick = () => { st.metric = b.dataset.m as Metric; $$('[data-m]', root).forEach((x) => x.classList.toggle('on', x === b)); relist(); });
    $$('[data-n]', root).forEach((b) => b.onclick = () => { st.limit = +b.dataset.n!; $$('[data-n]', root).forEach((x) => x.classList.toggle('on', x === b)); relist(); });
    let t = 0; ($('#tq', root) as HTMLInputElement).oninput = (e) => { clearTimeout(t); t = window.setTimeout(() => { st.q = (e.target as HTMLInputElement).value; relist(); }, 160); };
    const rb = $('#race', root); if (rb) { rb.onclick = () => runRace(root); }
  },
};


function mountOrbit(h: HTMLElement) {
  const o = h.querySelector<HTMLElement>('#orbit'); if (!o) return;
  dotWord(o.querySelector('canvas.dots') as HTMLCanvasElement, L('ТОП', 'TOP'));
  const rows = [...o.querySelectorAll<HTMLElement>('.oc')]; const f = o.querySelector<HTMLElement>('.oc-feature')!;
  const ctl = orbit(o, (i) => {
    const b = rows[i]; const id = +b.dataset.id!; const a = agg(st.ent);
    f.hidden = false; f.innerHTML = `<span class="of-k">${String(i + 1).padStart(2, '0')}</span><b>${esc(nameOf(st.ent, id))}</b>${subOf(st.ent, id) ? `<i>${esc(subOf(st.ent, id))}</i>` : ''}<dl><dt>${L('Хвилин', 'Minutes')}</dt><dd>${num(Math.round(a.ms[id] / 60000))}</dd><dt>${L('Разів', 'Plays')}</dt><dd>${num(a.plays[id])}</dd></dl><div class="of-acts"><button class="rite" data-open>${L('Детальніше', 'Details')}</button><button class="ghost" data-back>${L('Назад у кільце', 'Back to ring')}</button></div>`;
    (f.querySelector('[data-open]') as HTMLElement).onclick = () => (window as any).__detail?.(st.ent, id);
    (f.querySelector('[data-back]') as HTMLElement).onclick = () => { ctl?.release(); f.hidden = true; };
  });
}

let raceTimer = 0;
function runRace(root: HTMLElement) {
  clearInterval(raceTimer);
  const el = $('#racech', root); if (!el) return;
  const months = monthRange(); const idx = sel(); const d = S.d; const ar = keyArr('artist');
  // cumulative minutes per artist per month
  const cum = new Map<number, number>(); const frames: [number, number][][] = [];
  let mi = 0; let j = 0;
  for (const m of months) {
    while (j < idx.length && d.mon[idx[j]] <= m) { const i = idx[j]; const a = ar[i]; if (a >= 0) cum.set(a, (cum.get(a) || 0) + d.ms[i]); j++; }
    frames.push([...cum.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10)); mi++;
  }
  if (!frames.length) return;
  const c = chart(el, {
    grid: grid({ left: 4, right: 60, top: 6 }),
    xAxis: { type: 'value', max: 'dataMax', axisLabel: { formatter: (v: number) => num(v / 3600000) + L('г', 'h') } },
    yAxis: { type: 'category', inverse: true, max: 9, axisLabel: { color: C.bone, fontFamily: 'Geologica', fontSize: 11, width: 120, overflow: 'truncate' }, animationDuration: 300, animationDurationUpdate: 300 },
    series: [{ type: 'bar', realtimeSort: true, barMaxWidth: 26, itemStyle: { color: (p: any) => PAL[(p.data[2] as number) % PAL.length] }, label: { show: true, position: 'right', valueAnimation: true, color: C.bone2, fontFamily: 'Martian Mono', fontSize: 9, formatter: (p: any) => num(p.data[0] / 3600000) + ' ' + L('год', 'h') }, encode: { x: 0, y: 1 }, data: [] }],
    animationDuration: 0, animationDurationUpdate: 600, animationEasing: 'linear', animationEasingUpdate: 'linear',
  });
  const lab = $('#racemon', root);
  let k = 0;
  const step = () => {
    if (k >= frames.length || !document.body.contains(el)) { clearInterval(raceTimer); return; }
    c?.setOption({ series: [{ data: frames[k].map(([a, v]) => [v, d.artists[a], a]) }] });
    lab.textContent = fmtMon(months[k]); k++;
  };
  step(); raceTimer = window.setInterval(step, 650);
}
