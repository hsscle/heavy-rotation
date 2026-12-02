import { glyph } from '../icons';
import { L } from '../i18n';
import { esc, $ } from '../fx';
import { S, sel, byHour, byDow, heat, byDay, dowShort, dowName, dayToDate, fmtDay, memo, aggregate, top, nameOf, tot } from '../data';
import { num, pct, dur, num1 } from '../fmt';
import { head, frame, empty } from '../ui';
import { chart, C, grid, echarts } from '../charts';
import { bloom, bloomSVG } from '../devices';
import { isoCity, growBloom } from '../devices2';

const VIOLET = '#ffae2b';
let calYear = 0;

export function chrono() {
  return memo('chrono', () => {
    const h = byHour(sel()); let x = 0, y = 0, tot = 0;
    h.forEach((v, k) => { const a = (k / 24) * Math.PI * 2; x += Math.cos(a) * v; y += Math.sin(a) * v; tot += v; });
    let mean = ((Math.atan2(y, x) / (Math.PI * 2)) * 24 + 24) % 24;
    let peak = 0; h.forEach((v, k) => { if (v > h[peak]) peak = k; });
    const night = (h[0] + h[1] + h[2] + h[3] + h[4]) / (tot || 1);
    let type: [string, string, string];
    if (night > 0.18 || peak <= 4) type = ['☾', L('Нічний вампір', 'Night vampire'), L('Твоя музика прокидається, коли всі засинають. Сонце для тебе опція, а не обов’язок.', 'Your music wakes up when everyone else falls asleep. Sunlight is optional.')];
    else if (peak >= 5 && peak <= 10) type = ['☼', L('Ранній птах', 'Early bird'), L('Ти вмикаєш музику раніше, ніж більшість людей вимикає будильник. Підозріло.', 'You press play before most people hit snooze. Suspicious.')];
    else if (peak >= 11 && peak <= 16) type = ['◐', L('Денний фон', 'Daylight drifter'), L('Музика — твій саундтрек до справ. Робота, дорога, обід, і все під біти.', 'Music is your soundtrack to getting things done.')];
    else type = ['✦', L('Вечірній ритуал', 'Evening ritual'), L('Пік після заходу сонця. Справжнє життя починається ввечері.', 'Peak after sunset. Real life starts in the evening.')];
    return { mean, peak, night, type, h };
  });
}

export const timeView = {
  html() {
    if (!sel().length) return head('III', L('Час', 'Time'), S.period.label) + empty();
    const c = chrono();
    const dw = byDow(sel()); const bd = byDay(sel());
    // weekend vs weekday per-day averages
    let wdMs = 0, weMs = 0, wdDays = 0, weDays = 0;
    for (let day = S.period.from; day <= S.period.to; day++) { const dow = (dayToDate(day).getUTCDay() + 6) % 7; const v = bd.get(day) || 0; if (dow >= 5) { weMs += v; weDays++; } else { wdMs += v; wdDays++; } }
    let bestDow = 0; dw.forEach((v, k) => { if (v > dw[bestDow]) bestDow = k; });
    const years = [...new Set([...bd.keys()].map((dd) => dayToDate(dd).getUTCFullYear()))].sort();
    if (!years.includes(calYear)) calYear = years[years.length - 1];
    const seasons = seasonStats();
    return `${head('III', L('Час', 'Time'), `${esc(S.period.label)} · ${L('коли саме ти зникаєш у музиці', 'when exactly you vanish into music')}`)}
    <div class="time-top">
      <section class="bloomf rv">${bloomSVG([...c.h], (k) => num(c.h[k] / 60000) + ' ' + L('хв', 'min'))}</section>
      <section class="frame chrono rv" style="--i:1"><div class="fbody">
        <div class="moon">${glyph(c.type[0], 56)}</div>
        <div class="mono ash">${L('Твій хронотип', 'Your chronotype')}</div>
        <h3 class="slav">${c.type[1]}</h3>
        <p>${c.type[2]}</p>
        <div class="kv"><span class="mono ash">${L('Пікова година', 'Peak hour')}</span><b>${String(c.peak).padStart(2, '0')}:00</b></div>
        <div class="kv"><span class="mono ash">${L('Центр ваги дня', 'Centre of gravity')}</span><b>${String(Math.floor(c.mean)).padStart(2, '0')}:${String(Math.round((c.mean % 1) * 60) % 60).padStart(2, '0')}</b></div>
        <div class="kv"><span class="mono ash">${L('Вночі (00–05)', 'At night (00–05)')}</span><b>${pct(c.night)}</b></div>
        <div class="kv"><span class="mono ash">${L('Головний день', 'Main day')}</span><b>${dowName(bestDow)}</b></div>
      </div></section>
    </div>
    <div class="two">
      ${frame(L('Дні тижня', 'Days of week'), `<div class="ch" id="dows" style="height:220px"></div><p class="quip">${weDays && wdDays ? (weMs / weDays > wdMs / wdDays ? L(`У вихідні ти слухаєш на <b>${pct(weMs / weDays / (wdMs / wdDays || 1) - 1)}</b> більше. Вікенд звучить голосніше.`, `You listen <b>${pct(weMs / weDays / (wdMs / wdDays || 1) - 1)}</b> more on weekends.`) : L(`У будні ти слухаєш на <b>${pct(wdMs / wdDays / (weMs / weDays || 1) - 1)}</b> більше, ніж у вихідні. Музика тягне тебе через робочий тиждень.`, `You listen <b>${pct(wdMs / wdDays / (weMs / weDays || 1) - 1)}</b> more on weekdays.`)) : ''}</p>`, { i: 0 })}
      </div>
    <section class="isof bleed rv"><div class="iso-head"><h3>${L('Майданчик тижня', 'The week court')}</h3><p>${L('7 днів × 24 години. Висота стовпчика — скільки хвилин ти слухав у цю годину. Червоні — найгарячіші 4%. Наведи на стовпчик.', '7 days × 24 hours. Column height is how many minutes you played in that hour. Red ones are your hottest 4%. Hover a column.')}</p></div><div class="iso-cv"><canvas id="isocv"></canvas><span class="iso-tip" id="isotip" hidden></span></div></section>
    <section class="frame rv calf"><div class="fhead"><div class="mono"><span class="idx">▦</span>${L('Календар', 'Calendar')}</div><div class="chips">${years.map((y) => `<button class="chip ${y === calYear ? 'on' : ''}" data-y="${y}">${y}</button>`).join('')}</div></div><div class="fbody"><div class="calscroll"><div class="ch" id="cal" style="height:190px;min-width:760px"></div></div></div></section>
    <div class="seasons">${seasons.map((s, i) => `<div class="season rv" style="--i:${i}"><span class="sg">${s.g}</span><span class="mono ash">${s.name}</span><b>${pct(s.share)}</b><p>${s.top >= 0 ? `${L('Головний голос', 'Main voice')}: <button class="inl" data-ent="artist" data-id="${s.top}">${esc(nameOf('artist', s.top))}</button>` : '—'}</p></div>`).join('')}</div>`;
  },
  mount(root: HTMLElement) {
    const c = chrono();
    const bsv = root.querySelector<SVGSVGElement>('.bloom'); if (bsv) { bloom(bsv, [...c.h], (k) => num(c.h[k] / 60000) + ' ' + L('хв', 'min')); growBloom(bsv); }
    const dw = byDow(sel());
    chart($('#dows', root), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('год', 'h') }, xAxis: { type: 'category', data: [0, 1, 2, 3, 4, 5, 6].map(dowShort) }, yAxis: { type: 'value' },
      series: [{ type: 'bar', data: [...dw].map((v, k) => ({ value: Math.round(v / 3600000), itemStyle: { color: k >= 5 ? VIOLET : C.bone2 } })), barMaxWidth: 26 }] });
    const ht = heat(sel()); const hv: number[] = []; for (let dd = 0; dd < 7; dd++) for (let h = 0; h < 24; h++) hv.push(ht[dd * 24 + h]);
    const tip = $('#isotip', root) as HTMLElement;
    isoCity($('#isocv', root) as HTMLCanvasElement, hv, 24, 7, (cc, rr, x, y) => {
      if (cc < 0) { tip.hidden = true; return; }
      tip.hidden = false; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.textContent = `${dowName(rr)} ${String(cc).padStart(2, '0')}:00 · ${num(hv[rr * 24 + cc] / 60000)} ${L('хв', 'min')}`;
    });
    drawCal(root);
    root.querySelectorAll<HTMLElement>('[data-y]').forEach((b) => b.onclick = () => { calYear = +b.dataset.y!; root.querySelectorAll('[data-y]').forEach((x) => x.classList.toggle('on', x === b)); echarts.getInstanceByDom($('#cal', root))?.dispose(); drawCal(root); });
  },
};

function drawCal(root: HTMLElement) {
  const bd = byDay(sel()); const data: [string, number][] = []; let mx = 0;
  bd.forEach((v, dd) => { const dt = dayToDate(dd); if (dt.getUTCFullYear() !== calYear) return; const m = Math.round(v / 60000); mx = Math.max(mx, m); data.push([dt.toISOString().slice(0, 10), m]); });
  chart($('#cal', root), {
    tooltip: { formatter: (p: any) => `${p.value[0]} — ${dur(p.value[1] * 60000)}` },
    visualMap: { show: false, min: 0, max: mx || 1, inRange: { color: ['#140f1a', '#3a1f7a', VIOLET, '#f3ecff'] } },
    calendar: { range: String(calYear), top: 22, left: 30, right: 8, cellSize: ['auto', 15], splitLine: { show: false }, itemStyle: { color: '#0a080b', borderColor: '#050405', borderWidth: 2 }, yearLabel: { show: false },
      dayLabel: { firstDay: 1, color: C.ash, fontFamily: 'Martian Mono', fontSize: 8, nameMap: [0, 1, 2, 3, 4, 5, 6].map((i) => dowShort((i + 6) % 7)) }, monthLabel: { color: C.ash, fontFamily: 'Martian Mono', fontSize: 9 } },
    series: [{ type: 'heatmap', coordinateSystem: 'calendar', data }],
  });
}

function seasonStats() {
  return memo('seasons', () => {
    const d = S.d, idx = sel(); const ms = [0, 0, 0, 0]; const per: number[][] = [[], [], [], []];
    for (const i of idx) { const m = d.mon[i] % 12; const s = m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3; ms[s] += d.ms[i]; per[s].push(i); }
    const total = ms.reduce((a, b) => a + b, 0) || 1;
    const g = ['❄', '❀', '☀', '❧'], nm = [L('Зима', 'Winter'), L('Весна', 'Spring'), L('Літо', 'Summer'), L('Осінь', 'Autumn')];
    return ms.map((v, k) => { const tp = per[k].length ? top(aggregate(Int32Array.from(per[k]), 'artist'), 'ms', 1)[0] : null; return { g: g[k], name: nm[k], share: v / total, top: tp ? tp.id : -1 }; });
  });
}
