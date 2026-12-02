import { glyph } from '../icons';
import { L } from '../i18n';
import { esc } from '../fx';
import { S, memo, rangeIdx, aggregate, top, nameOf, dayToDate, dateToDay, fmtDay } from '../data';
import { num, num1, dur, pct, daysLabel } from '../fmt';
import { head, frame, art, empty } from '../ui';
import { chart, C, grid } from '../charts';
import { tesseract } from '../devices';
import { ringsSVG } from '../devices2';

const GOLD = '#ecc36a';

function orc() {
  return memo('oracle', () => {
    const d = S.d; const L0 = S.lastDay;
    const all = rangeIdx(S.firstDay, L0, S.kind);
    let total = 0; for (const i of all) total += d.ms[i];
    const r90 = rangeIdx(L0 - 89, L0, S.kind); let ms90 = 0; for (const i of r90) ms90 += d.ms[i];
    const rate = ms90 / 90; // ms per day
    const yr = dayToDate(L0).getUTCFullYear();
    // cumulative curves per year (by day-of-year)
    const years = S.years.slice(-4);
    const curves = years.map((y) => {
      const a = dateToDay(y, 0, 1), b = Math.min(L0, dateToDay(y, 11, 31)); const idx = rangeIdx(a, b, S.kind);
      const arr = new Float64Array(366); for (const i of idx) arr[Math.min(365, d.day[i] - a)] += d.ms[i];
      let c = 0; const out: (number | null)[] = []; for (let k = 0; k <= b - a; k++) { c += arr[k]; out.push(Math.round(c / 60000)); }
      return { y, out };
    });
    const cur = curves.find((c) => c.y === yr);
    const doyNow = L0 - dateToDay(yr, 0, 1);
    const endDoy = dateToDay(yr, 11, 31) - dateToDay(yr, 0, 1);
    const ytd = cur ? (cur.out[doyNow] as number) : 0;
    const projYear = ytd + (rate * (endDoy - doyNow)) / 60000;
    const proj: (number | null)[] = []; for (let k = 0; k <= endDoy; k++) proj.push(k < doyNow ? null : Math.round(ytd + (rate * (k - doyNow)) / 60000));
    // milestones
    const totalMin = total / 60000;
    const steps = [1000, 5000, 10000, 25000, 50000, 100000, 150000, 200000, 300000, 500000, 750000, 1000000];
    const next = steps.find((s) => s > totalMin) || Math.ceil(totalMin / 100000 + 1) * 100000;
    const daysTo = rate > 0 ? Math.ceil(((next - totalMin) * 60000) / rate) : Infinity;
    // momentum per artist: last 30 days vs previous 90 days (per-day rates)
    const ent = S.kind === 'podcast' ? 'show' : 'artist';
    const a30 = aggregate(rangeIdx(L0 - 29, L0, S.kind), ent), a90 = aggregate(rangeIdx(L0 - 119, L0 - 30, S.kind), ent);
    const mom: { id: number; now: number; before: number; score: number }[] = [];
    for (let k = 0; k < a30.size; k++) { const now = a30.ms[k] / 30, before = a90.ms[k] / 90; if (now + before < 60000 / 30) continue; mom.push({ id: k, now, before, score: (now - before) / Math.sqrt(before + 60000) }); }
    mom.sort((a, b) => b.score - a.score);
    const rising = mom.filter((m) => m.now > m.before).slice(0, 5), falling = [...mom].reverse().filter((m) => m.now < m.before).slice(0, 5);
    // tarot
    const firstYearIdx = rangeIdx(S.firstDay, Math.min(L0, S.firstDay + 364), S.kind);
    const past = top(aggregate(firstYearIdx, ent), 'ms', 1)[0];
    const present = top(a30, 'ms', 1)[0];
    const future = rising[0] || present;
    const in2030 = (total + rate * (dateToDay(2030, 11, 31) - L0)) / 864e5;
    return { total, rate, yr, curves, proj, projYear, ytd, next, daysTo, rising, falling, past, present, future, in2030, ent, endDoy };
  });
}

export const forecastView = {
  html() {
    if (!S.d.n) return empty();
    const o = orc(); const ent = o.ent as any;
    const PZ: [string, [string, string]][] = [['#0a0a0a', ['#b6ff2e', '#f4f1ea']], ['#ff3fd2', ['#f4f1ea', '#111111']], ['#b6ff2e', ['#111111', '#ff3fd2']]];
    const card = (n: string, title: string, id: number | undefined, text: string, i: number) => id === undefined ? '' : `<button class="poster pz${i} rv" style="--i:${i};--bg:${PZ[i][0]}" data-ent="${ent}" data-id="${id}">${ringsSVG(i * 977 + 31, PZ[i][1])}<span class="pz-top"><span>${n}</span><span>${title}</span></span><span class="pz-art">${art(ent, id, 150)}</span><span class="pz-txt"><b>${esc(nameOf(ent, id))}</b><span>${text}</span></span></button>`;
    return `${head('VI', L('Оракул', 'Oracle'), L('прогнози на основі всієї історії, а не вибраного періоду', 'forecasts from your whole history, not the selected period'))}
    <section class="orc-hero rv"><canvas id="tess" aria-hidden="true"></canvas><div class="orc-txt"><span class="mono">${L('Пророцтво', 'Prophecy')} ${o.yr}</span><div class="tall-wrap giant"><span class="tall" data-count="${Math.round(o.projYear)}" data-fmt="int">0</span></div><p>${L(`хвилин до кінця ${o.yr} року, якщо темп останніх 90 днів (${dur(o.rate)} на день) не зміниться. Зараз ${num(o.ytd)}.`, `minutes by the end of ${o.yr}, if the pace of the last 90 days (${dur(o.rate)} a day) holds. Now ${num(o.ytd)}.`)}</p></div></section>
    <div class="posters">
      ${card('I', L('Минуле', 'The Past'), o.past?.id, L('З цього все почалося. Твій перший рік звучав саме так.', 'Where it all began. Your first year sounded like this.'), 0)}
      ${card('II', L('Теперішнє', 'The Present'), o.present?.id, L('Хто тримає тебе останні 30 днів.', 'Who has held you for the last 30 days.'), 1)}
      ${card('III', L('Майбутнє', 'The Future'), o.future?.id, L('Найшвидше росте у твоїх навушниках. Скоро буде в топі.', 'Rising fastest in your ears. Top spot incoming.'), 2)}
    </div>

    ${frame(L('Рік проти попередніх: накопичені хвилини', 'This year vs previous: cumulative minutes'), `<div class="ch" id="cum" style="height:280px"></div>`, { idx: '☉' })}
    <div class="omens">
      <div class="omen rv"><span class="mono" style="color:${GOLD}">${L('Наступна межа', 'Next milestone')}</span><div class="tall-wrap"><span class="tall" data-count="${o.next}">0</span></div><p>${isFinite(o.daysTo) ? L(`хвилин за весь час. При теперішньому темпі це станеться <b>${fmtDay(S.lastDay + o.daysTo)}</b>, через ${num(o.daysTo)} ${daysLabel(o.daysTo)}.`, `total minutes. At your pace: <b>${fmtDay(S.lastDay + o.daysTo)}</b>, in ${num(o.daysTo)} days.`) : '—'}</p></div>
      <div class="omen rv" style="--i:1"><span class="mono" style="color:${GOLD}">${L('До кінця 2030', 'By the end of 2030')}</span><div class="tall-wrap"><span class="tall" data-count="${Math.round(o.in2030)}">0</span></div><p>${L(`${daysLabel(o.in2030)} чистої музики за все життя акаунта, якщо нічого не зміниться. Це ${pct(o.in2030 / (365 * 5 + 1), 1)} від п’яти років.`, `days of pure music over your account's life, if nothing changes.`)}</p></div>
    </div>
    <div class="two">
      ${frame(L('Сходять зорі', 'Rising stars'), o.rising.length ? momList(o.rising, ent, true) : empty(L('Ніхто не росте. Стабільність.', 'Nobody rising. Stability.')), { idx: '↗' })}
      ${frame(L('Згасають', 'Fading'), o.falling.length ? momList(o.falling, ent, false) : empty(L('Ніхто не згасає.', 'Nobody fading.')), { idx: '↘' })}
    </div>`;
  },
  mount(root: HTMLElement) {
    const o = orc();
    const tc = root.querySelector<HTMLCanvasElement>('#tess'); if (tc) tesseract(tc);
    
    const cols = ['rgba(236,228,216,.22)', 'rgba(236,228,216,.35)', 'rgba(236,228,216,.55)'];
    const prev = o.curves.filter((c) => c.y !== o.yr);
    const cur = o.curves.find((c) => c.y === o.yr);
    const xs = [...Array(o.endDoy + 1).keys()];
    chart(root.querySelector('#cum'), { grid: grid(), legend: { right: 0, top: 0 }, tooltip: { trigger: 'axis', valueFormatter: (v: number) => (v == null ? '—' : num(v) + ' ' + L('хв', 'min')) },
      xAxis: { type: 'category', data: xs.map((k) => { const dt = new Date(Date.UTC(2001, 0, 1 + k)); return `${dt.getUTCDate()}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}`; }), boundaryGap: false, axisLabel: { interval: 60 } }, yAxis: { type: 'value' },
      series: [...prev.map((c, i) => ({ name: String(c.y), type: 'line', symbol: 'none', data: c.out, lineStyle: { color: cols[i % 3], width: 1 } })),
        ...(cur ? [{ name: String(o.yr), type: 'line', symbol: 'none', data: cur.out, lineStyle: { color: GOLD, width: 2.5} }] : []),
        { name: L('прогноз', 'forecast'), type: 'line', symbol: 'none', data: o.proj, lineStyle: { color: GOLD, width: 1.5, type: [4, 4] } }] });
  },
};
function momList(arr: { id: number; now: number; before: number }[], ent: any, up: boolean) {
  return `<ol class="loops">${arr.map((m, i) => `<li class="rv" style="--i:${i}"><button data-ent="${ent}" data-id="${m.id}">${art(ent, m.id, 36)}<span><b>${esc(nameOf(ent, m.id))}</b><i>${num1(m.now / 60000)} ${L('хв/день зараз', 'min/day now')} · ${num1(m.before / 60000)} ${L('раніше', 'before')}</i></span><em class="tall-s" style="color:${up ? GOLD : 'var(--ash)'}">${up ? '↑' : '↓'}${m.before > 0 ? pct(Math.abs(m.now / m.before - 1)) : '∞'}</em></button></li>`).join('')}</ol>`;
}
