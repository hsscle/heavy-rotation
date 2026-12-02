// Time: one scrolling story — hours → week → calendar (click a day) → habits → discoveries.
import { L } from '../i18n';
import { esc, $, $$ } from '../fx';
import { S, sel, byDay, byDow, dowShort, dowName, dayToDate, dateToDay, fmtDay, fmtTime, fmtMon, nameOf, subOf, rangeIdx, mNom } from '../data';
import { num, pct, dur, hydrateCovers } from '../fmt';
import { art, empty } from '../ui';
import { bloomSVG, bloom } from '../devices';
import { growBloom, lightPlinko } from '../devices2';
import { chrono } from './time';
import { hab } from './habits';
import { disc } from './discover';

let calYear = 0, openDay = -1;

function dayPanel(day: number) {
  const d = S.d; const idx = rangeIdx(day, day, 'all'); if (!idx.length) return `<div class="cd-empty">${fmtDay(day)}: ${L('тиша. Жодного треку.', 'silence. Not a single track.')}</div>`;
  let ms = 0; for (const i of idx) ms += d.ms[i];
  return `<div class="cd-h"><b>${fmtDay(day)}</b><span>${dowName((dayToDate(day).getUTCDay() + 6) % 7)} · ${dur(ms)} · ${num(idx.length)} ${L('записів', 'streams')}</span><button class="cd-x" aria-label="${L('Закрити', 'Close')}">✕</button></div>
  <ol class="cd-l">${Array.from(idx.slice(0, 300)).map((i) => { const t = d.tr[i]; return `<li>${t >= 0 ? `<button data-open="track" data-id="${t}"><time>${fmtTime(d.ts[i])}</time>${art('track', t, 44)}<span><b>${esc(nameOf('track', t))}</b><i>${esc(subOf('track', t))}</i></span>${d.fl[i] & 1 ? '<em>skip</em>' : ''}</button>` : `<div class="cd-ep"><time>${fmtTime(d.ts[i])}</time><span><b>${esc(d.ep[i] >= 0 ? d.episodes[d.ep[i]].n : '—')}</b></span></div>`}</li>`; }).join('')}</ol>`;
}

function calendar() {
  const bd = byDay(rangeIdx(S.firstDay, S.lastDay, S.kind)); const ys = S.years; if (!ys.includes(calYear)) calYear = ys[ys.length - 1];
  const a = dateToDay(calYear, 0, 1), b = dateToDay(calYear, 11, 31); const lead = (dayToDate(a).getUTCDay() + 6) % 7;
  let mx = 1; for (let day = a; day <= b; day++) mx = Math.max(mx, bd.get(day) || 0);
  const cells = Array.from({ length: lead }, () => '<i class="pad"></i>').join('') + Array.from({ length: b - a + 1 }, (_, k) => { const day = a + k; const v = bd.get(day) || 0; const out = day < S.firstDay || day > S.lastDay; return `<button class="${out ? 'out' : ''} ${day === openDay ? 'on' : ''}" data-day="${day}" style="--v:${(v / mx).toFixed(3)}" title="${fmtDay(day)} · ${dur(v)}"></button>`; }).join('');
  const months = Array.from({ length: 12 }, (_, m) => `<span style="grid-column:${Math.floor((dateToDay(calYear, m, 1) - a + lead) / 7) + 1}">${mNom(m).slice(0, 3)}</span>`).join('');
  return `<div class="cal-y">${ys.map((y) => `<button class="${y === calYear ? 'on' : ''}" data-y="${y}">${y}</button>`).join('')}</div><div class="cal-wrap"><div class="cal-m">${months}</div><div class="cal-g">${cells}</div></div><div class="cal-day" id="calday">${openDay >= 0 ? dayPanel(openDay) : `<p class="cal-hint">${L('Натисни на будь-який день, і побачиш, що тоді грало, хвилина за хвилиною.', 'Tap any day to see what was playing, minute by minute.')}</p>`}</div>`;
}

export const chronoView = {
  html() {
    if (!sel().length) return `<div class="v2">${empty()}</div>`;
    const c = chrono(); const dw = byDow(sel()); const dmx = Math.max(1, ...dw); const h = hab(); const x = S.kind !== 'podcast' ? disc() : null; const d = S.d;
    let best = 0; dw.forEach((v, k) => { if (v > dw[best]) best = k; });
    const ends = [...h.re.entries()].filter(([k]) => d.reasons[k] !== 'unknown').sort((p, q) => q[1] - p[1]); const tot = ends.reduce((s, [, v]) => s + v, 0) || 1;
    const fwd = ends.find(([k]) => d.reasons[k] === 'fwdbtn')?.[1] || 0, done = ends.find(([k]) => d.reasons[k] === 'trackdone')?.[1] || 0;
    const pfs = [...h.pf.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4); const pfT = [...h.pf.values()].reduce((s, v) => s + v, 0) || 1;
    const nm = x ? x.months.slice(-24) : []; const nmx = x ? Math.max(1, ...nm.map((m) => x.newA.get(m) || 0)) : 1;
    return `<div class="v2 chrono">
    <header class="v2-head"><span class="v2-kick">${esc(S.period.label)}</span><h1>${L('Час', 'Time')}</h1><p>${L('Коли ти слухаєш, як ти слухаєш і що відкриваєш. Гортай вниз: від годин доби до нових імен.', 'When you listen, how you listen and what you discover. Scroll: from hours of the day to new names.')}</p></header>
    <section class="ch-1"><div class="ch-bloom">${bloomSVG([...c.h], (k) => num(c.h[k] / 60000) + ' ' + L('хв', 'min'))}</div><div class="ch-txt"><span class="v2-kick">01 · ${L('Доба', 'The day')}</span><h2>${c.type[1]}</h2><p>${c.type[2]}</p>
      <dl class="ch-kv"><div><dt>${L('Пікова година', 'Peak hour')}</dt><dd>${String(c.peak).padStart(2, '0')}:00</dd></div><div><dt>${L('Вночі (00–05)', 'At night (00–05)')}</dt><dd>${pct(c.night)}</dd></div><div><dt>${L('Головний день', 'Main day')}</dt><dd>${dowName(best)}</dd></div></dl></div></section>
    <section class="ch-2"><span class="v2-kick">02 · ${L('Тиждень', 'The week')}</span><div class="wk">${[...dw].map((v, k) => `<div class="wk-d ${k === best ? 'on' : ''}"><span style="--h:${(v / dmx * 100).toFixed(1)}%"><b>${num(Math.round(v / 3600000))}${L('г', 'h')}</b></span><i>${dowShort(k)}</i></div>`).join('')}</div></section>
    <section class="ch-3"><span class="v2-kick">03 · ${L('Календар', 'Calendar')}</span><h2>${L('Кожен день', 'Every day')}</h2><div id="calbox">${calendar()}</div></section>
    ${d.extended ? `<section class="ch-4"><span class="v2-kick">04 · ${L('Звички', 'Habits')}</span><h2>${L('Як закінчуються треки', 'How tracks end')}</h2>
      <div class="hb"><div class="hb-n"><div><b>${pct(done / tot)}</b><span>${L('дослухав до кінця', 'played to the end')}</span></div><div><b class="red">${pct(fwd / tot)}</b><span>${L('перемкнув кнопкою «далі»', 'skipped with “next”')}</span></div><div><b>${pct(h.sh)}</b><span>${L('у режимі shuffle', 'on shuffle')}</span></div><div><b>${pct(h.off)}</b><span>${L('офлайн', 'offline')}</span></div></div>
      <canvas id="chplk"></canvas></div>
      <div class="hb-dev">${pfs.map(([k, v]) => `<div><span>${esc(d.platforms[k])}</span><u style="--w:${(v / pfT * 100).toFixed(1)}%"></u><b>${pct(v / pfT)}</b></div>`).join('')}</div></section>` : ''}
    ${x ? `<section class="ch-5"><span class="v2-kick">05 · ${L('Відкриття', 'Discoveries')}</span><h2>${L('Нові імена', 'New names')}</h2>
      <div class="nb">${nm.map((m) => { const ids = x.newIds.get(m) || []; return `<div class="nb-m"><span style="--h:${((ids.length) / nmx * 100).toFixed(1)}%">${ids.length ? `<b>${ids.length}</b>` : ''}</span><i>${fmtMon(m)}</i></div>`; }).join('')}</div>
      ${x.forgotten.length ? `<h3 class="ch-h3">${L('Забуті хіти', 'Forgotten hits')}</h3><p class="ch-p">${L('Колись ти їх заслуховував, а потім півроку й більше тиші.', 'You wore these out, then six months or more of silence.')}</p><div class="hrow">${x.forgotten.slice(0, 5).map((r) => `<button class="hc" data-open="track" data-id="${r.id}"><span class="hc-img">${art('track', r.id, 220)}</span><b>${esc(nameOf('track', r.id))}</b><i>${L('востаннє', 'last')} ${fmtDay(d.day[r.last])}</i></button>`).join('')}</div>` : ''}
      ${x.obs.length ? `<h3 class="ch-h3">${L('Петлі', 'Loops')}</h3><p class="ch-p">${L('Найбільше разів один трек за один день.', 'Most plays of one track in a single day.')}</p><ol class="tl two">${x.obs.slice(0, 8).map((o, n) => `<li><button data-open="track" data-id="${o.tr}"><span class="tl-n">${n + 1}</span>${art('track', o.tr, 56)}<span class="tl-t"><b>${esc(nameOf('track', o.tr))}</b><i>${fmtDay(o.day)}</i></span><span class="tl-v">${o.plays} ×</span></button></li>`).join('')}</ol>` : ''}</section>` : ''}
    </div>`;
  },
  mount(root: HTMLElement) {
    if (!sel().length) return; const c = chrono(); const d = S.d;
    const sv = root.querySelector<SVGSVGElement>('.bloom'); if (sv) { bloom(sv, [...c.h], (k) => num(c.h[k] / 60000) + ' ' + L('хв', 'min')); growBloom(sv); }
    root.addEventListener('click', (ev) => { const b = (ev.target as HTMLElement).closest('[data-open]') as HTMLElement | null; if (b) { ev.stopPropagation(); (window as any).__open(b.dataset.open, +b.dataset.id!); } }, true);
    const wireCal = () => {
      const box = $('#calbox', root);
      $$('[data-y]', box).forEach((b) => b.onclick = () => { calYear = +b.dataset.y!; box.innerHTML = calendar(); hydrateCovers(box); wireCal(); });
      $$('[data-day]', box).forEach((b) => b.onclick = () => { openDay = +b.dataset.day!; $$('[data-day]', box).forEach((x) => x.classList.toggle('on', x === b)); const p = $('#calday', root); p.innerHTML = dayPanel(openDay); hydrateCovers(p); p.querySelector<HTMLElement>('.cd-x')!.onclick = () => { openDay = -1; box.innerHTML = calendar(); wireCal(); }; p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      const x = box.querySelector<HTMLElement>('.cd-x'); if (x) x.onclick = () => { openDay = -1; box.innerHTML = calendar(); wireCal(); };
    };
    wireCal();
    const pc = root.querySelector<HTMLCanvasElement>('#chplk');
    if (pc) { const h = hab(); const ends = [...h.re.entries()].filter(([k]) => d.reasons[k] !== 'unknown'); const tot = ends.reduce((s, [, v]) => s + v, 0) || 1; const done = ends.filter(([k]) => d.reasons[k] === 'trackdone').reduce((s, [, v]) => s + v, 0), fwd = ends.filter(([k]) => d.reasons[k] === 'fwdbtn').reduce((s, [, v]) => s + v, 0); lightPlinko(pc, [done / tot, fwd / tot, Math.max(0, 1 - (done + fwd) / tot)], ['#e6ded1', '#ff2a1c', '#5c5853']); }
  },
};
export const _x = { fmtMon };
