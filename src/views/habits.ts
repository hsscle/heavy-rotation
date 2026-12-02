import { L } from '../i18n';
import { esc } from '../fx';
import { S, sel, memo, sessions, nameOf, subOf, agg, top, fmtDay } from '../data';
import { num, pct, dur } from '../fmt';
import { head, frame, art, empty } from '../ui';
import { chart, C, grid } from '../charts';
import { lightPlinko } from '../devices2';
import { F_SKIP, F_SHUFFLE, F_OFFLINE, F_INCOGNITO } from '../types';

const CY = '#46e8ff';
const flag = (cc: string) => (/^[A-Z]{2}$/.test(cc) && cc !== 'ZZ' ? String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : '◌');
const REASON: Record<string, [string, string]> = {
  trackdone: ['трек закінчився', 'track finished'], fwdbtn: ['кнопка «далі»', 'next button'], backbtn: ['кнопка «назад»', 'back button'], clickrow: ['клік по треку', 'clicked a row'],
  playbtn: ['кнопка play', 'play button'], appload: ['запуск застосунку', 'app launch'], remote: ['з іншого пристрою', 'remote device'], endplay: ['зупинив сам', 'stopped'],
  logout: ['вихід / закрив', 'logout / closed'], trackerror: ['помилка', 'error'], unexpected_exit: ['застосунок вилетів', 'app crashed'], unexpected_exit_while_paused: ['вилетів на паузі', 'crashed while paused'], unknown: ['невідомо', 'unknown'], popup: ['спливне вікно', 'popup'], uriopen: ['відкрив посилання', 'opened a link'], persisted: ['продовжив', 'resumed'],
};
const reasonName = (r: string) => { const x = REASON[r]; return x ? L(x[0], x[1]) : r; };

export function hab() {
  return memo('hab', () => {
    const d = S.d, idx = sel(); const n = idx.length || 1;
    let sk = 0, sh = 0, off = 0, inc = 0, comp = 0, compN = 0;
    const skH = new Float64Array(24), allH = new Float64Array(24);
    const pf = new Map<number, number>(), cc = new Map<number, number>(), rs = new Map<number, number>(), re = new Map<number, number>();
    for (const i of idx) {
      const f = d.fl[i]; if (f & F_SKIP) { sk++; skH[d.hour[i]]++; } allH[d.hour[i]]++;
      if (f & F_SHUFFLE) sh++; if (f & F_OFFLINE) off++; if (f & F_INCOGNITO) inc++;
      pf.set(d.pf[i], (pf.get(d.pf[i]) || 0) + d.ms[i]); cc.set(d.cc[i], (cc.get(d.cc[i]) || 0) + d.ms[i]);
      rs.set(d.rs[i], (rs.get(d.rs[i]) || 0) + 1); re.set(d.re[i], (re.get(d.re[i]) || 0) + 1);
      const t = d.tr[i]; if (t >= 0 && S.trackMax[t] > 60000) { comp += Math.min(1, d.ms[i] / S.trackMax[t]); compN++; }
    }
    const ss = sessions(idx); const lens = [0, 0, 0, 0, 0, 0]; // <10m, 10-30, 30-60, 1-2h, 2-4h, 4h+
    for (const s of ss) { const m = s.ms / 60000; lens[m < 10 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 120 ? 3 : m < 240 ? 4 : 5]++; }
    const avgS = ss.length ? ss.reduce((a, s) => a + s.ms, 0) / ss.length : 0;
    const at = agg('track');
    const skipped = top(at, 'plays', 100000, (id) => at.plays[id] + at.skips[id] >= 6).map((r) => ({ ...r, rate: r.skips / Math.max(1, r.skips + r.plays) })).sort((a, b) => b.rate - a.rate).slice(0, 7);
    return { n, sk: sk / n, sh: sh / n, off: off / n, inc, comp: compN ? comp / compN : 0, skH, allH, pf, cc, rs, re, lens, avgS, sessions: ss.length, skipped };
  });
}

export const habitsView = {
  html() {
    if (!sel().length) return head('V', L('Звички', 'Habits'), S.period.label) + empty();
    const h = hab(); const d = S.d;
    const ext = d.extended;
    const ccs = [...h.cc.entries()].filter(([c]) => d.countries[c] !== 'ZZ').sort((a, b) => b[1] - a[1]);
    const totalMs = [...h.cc.values()].reduce((a, b) => a + b, 0) || 1;
    return `<div class="rec-bar mono"><span class="recdot">●</span> REC <span class="ash">${L('спостереження за суб’єктом', 'subject observation')}</span><span class="rt" id="rectc">00:00:00</span></div>
    ${head('V', L('Звички', 'Habits'), `${esc(S.period.label)} · ${L('камера все бачила', 'the camera saw everything')}`)}
    ${!ext ? `<p class="quip rv">${L('У базових даних акаунта немає скіпів, пристроїв і країн. Для повної картини потрібна розширена історія.', 'Basic account data has no skips, devices or countries. Request extended history for the full picture.')}</p>` : ''}
    <div class="gauges rv">
      ${ext ? gauge(L('Скіпаєш', 'Skip rate'), h.sk, h.sk > .3 ? L('палець на «далі» не відпускає', 'finger glued to “next”') : L('даєш трекам шанс', 'you give tracks a chance')) : ''}
      ${gauge(L('Дослуховуєш', 'Completion'), h.comp, h.comp > .8 ? L('до останньої ноти', 'to the very last note') : L('на половині вже нудно', 'bored halfway through'))}
      ${ext ? gauge(L('Shuffle', 'Shuffle'), h.sh, h.sh > .5 ? L('довіряєш хаосу', 'you trust chaos') : L('контроль понад усе', 'control above all')) : ''}
      ${ext ? gauge(L('Офлайн', 'Offline'), h.off, L('слухав без інтернету', 'played without internet')) : ''}
    </div>
    ${ext && h.inc ? `<p class="quip rv">${L(`Приватний сеанс вмикався <b>${num(h.inc)}</b> разів. Що саме ти там слухав, знаєш тільки ти. І Spotify. І тепер ми.`, `Private session was on <b>${num(h.inc)}</b> times. What you played there, only you know. And Spotify. And now us.`)}</p>` : ''}
    <div class="two">
      ${ext ? frame(L('Скіпи по годинах', 'Skips by hour'), `<div class="ch" id="skh" style="height:210px"></div>`, { idx: '⏭' }) : ''}
      ${frame(L('Довжина сесій', 'Session length'), `<div class="ch" id="sesh" style="height:210px"></div><p class="quip">${L(`${num(h.sessions)} сесій, у середньому <b>${dur(h.avgS)}</b>.`, `${num(h.sessions)} sessions, <b>${dur(h.avgS)}</b> on average.`)}</p>`, { idx: '⧗' })}
    </div>
    ${ext && h.skipped.length ? frame(L('Найбільше скіпаєш (але чомусь вмикаєш)', 'Most skipped (yet you keep starting them)'), `<ol class="loops">${h.skipped.map((r, i) => `<li class="rv" style="--i:${i}"><button data-ent="track" data-id="${r.id}">${art('track', r.id, 36)}<span><b>${esc(nameOf('track', r.id))}</b><i>${esc(subOf('track', r.id))}</i></span><em class="tall-s">${pct(r.rate)}</em></button></li>`).join('')}</ol>`, { idx: '✕' }) : ''}
    ${ext ? `<div class="two">
      ${frame(L('Пристрої', 'Devices'), `<div class="ch" id="pfch" style="height:240px"></div>`, { idx: '▣' })}
      ${frame(L('Країни', 'Countries'), ccs.length ? `<ol class="countries">${ccs.slice(0, 8).map(([c, v], i) => `<li class="rv" style="--i:${i}"><span class="flag">${flag(d.countries[c])}</span><b>${d.countries[c]}</b><span class="cbar"><span style="width:${(v / ccs[0][1] * 100).toFixed(1)}%"></span></span><em class="mono">${pct(v / totalMs, 1)}</em></li>`).join('')}</ol>${ccs.length > 1 ? `<p class="quip">${L(`Ти слухав у <b>${ccs.length}</b> країнах. Музика їздить з тобою.`, `You listened in <b>${ccs.length}</b> countries.`)}</p>` : ''}` : empty(), { idx: '⌖' })}
    </div>
    ${plinkoHTML(h.re, h.n)}
    ${frame(L('Як починаються треки', 'How tracks start'), reasonList(h.rs, h.n), { idx: '▶' })}` : ''}`;
  },
  mount(root: HTMLElement) {
    if (!sel().length) return;
    const h = hab(); const d = S.d;
    const tc = root.querySelector('#rectc'); let s0 = performance.now();
    const tick = () => { if (!document.body.contains(tc as Node)) return; const s = Math.floor((performance.now() - s0) / 1000); (tc as HTMLElement).textContent = [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':'); setTimeout(tick, 1000); }; tick();
    if (d.extended) chart(root.querySelector('#skh'), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => v + '%' }, xAxis: { type: 'category', data: [...Array(24).keys()].map((x) => String(x).padStart(2, '0')) }, yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
      series: [{ type: 'line', step: 'middle', symbol: 'none', data: [...h.allH].map((a, k) => (a ? Math.round((h.skH[k] / a) * 100) : 0)), lineStyle: { color: CY, width: 2}, areaStyle: { color: 'rgba(70,232,255,.08)' } }] });
    chart(root.querySelector('#sesh'), { grid: grid(), tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: ['<10' + L('хв', 'm'), '10–30', '30–60', '1–2' + L('г', 'h'), '2–4' + L('г', 'h'), '4' + L('г', 'h') + '+'] }, yAxis: { type: 'value' },
      series: [{ type: 'bar', data: h.lens, itemStyle: { color: (p: any) => (p.dataIndex >= 4 ? CY : C.bone2) }, barMaxWidth: 30 }] });
    const pc = root.querySelector<HTMLCanvasElement>('#plk'); if (pc) { const b = bins(h.re, h.n); lightPlinko(pc, b.map((x) => x.share), b.map((x) => x.color)); }
    if (d.extended) {
      const pfs = [...h.pf.entries()].sort((a, b) => b[1] - a[1]);
      chart(root.querySelector('#pfch'), { tooltip: { formatter: (p: any) => `${p.name}: ${dur(p.value)} (${p.percent}%)` }, legend: { orient: 'vertical', right: 0, top: 'middle', textStyle: { color: C.bone2, fontFamily: 'Martian Mono', fontSize: 9 } },
        series: [{ type: 'pie', radius: ['46%', '72%'], center: ['34%', '50%'], label: { show: false }, itemStyle: { borderColor: '#050405', borderWidth: 2 }, data: pfs.map(([k, v], i) => ({ name: d.platforms[k], value: v, itemStyle: { color: [CY, C.bone, C.ember, '#1f8ea0', C.ash, '#9a7bff', '#c6ff4a', C.rose][i % 8] } })) }] });
    }
  },
};
function bins(m: Map<number, number>, n: number) {
  const arr = [...m.entries()].filter(([k]) => S.d.reasons[k] !== 'unknown').sort((a, b) => b[1] - a[1]);
  const tot = arr.reduce((a, [, v]) => a + v, 0) || 1; const head = arr.slice(0, 5); const rest = arr.slice(5).reduce((a, [, v]) => a + v, 0);
  const pal = ['#e6ded1', '#8f8a83', '#5c5853', '#3e3b38', '#2c2a28'];
  const out = head.map(([k, v], i) => ({ name: reasonName(S.d.reasons[k]), share: v / tot, pct: v / n, color: S.d.reasons[k] === 'fwdbtn' ? '#ff2a1c' : S.d.reasons[k] === 'trackdone' ? '#e6ded1' : pal[Math.min(4, i + 1)] }));
  if (rest) out.push({ name: L('інше', 'other'), share: rest / tot, pct: rest / n, color: '#24221f' });
  return out;
}
function plinkoHTML(m: Map<number, number>, n: number) {
  const b = bins(m, n); if (b.length < 2) return '';
  return `<section class="plinkof rv"><div class="pk-head"><h3 class="slav">${L('Як закінчуються треки', 'How tracks end')}</h3><p>${L('150 вогників — це 150 твоїх прослуховувань у справжніх пропорціях. Падають крізь кілочки, кілочки кидають тіні, і кожен вогник лягає туди, де трек урвався. Червоні — кнопка «далі».', '150 lights stand for 150 of your plays in their real proportions. They fall through the pegs, the pegs cast shadows, and each light lands where the track stopped. Red ones are the “next” button.')}</p></div><canvas id="plk"></canvas><ol class="pk-bins" style="--b:${b.length}">${b.map((x) => `<li><i style="background:${x.color}"></i><b>${pct(x.pct, 1)}</b><span>${esc(x.name)}</span></li>`).join('')}</ol></section>`;
}
function gauge(label: string, v: number, note: string) {
  const deg = Math.round(v * 270);
  return `<div class="gauge"><div class="dialw"><div class="dial" style="--deg:${deg}deg"></div><span class="tall-s">${pct(v)}</span></div><div class="mono ash">${label}</div><p>${note}</p></div>`;
}
function reasonList(m: Map<number, number>, n: number) {
  const arr = [...m.entries()].filter(([k]) => S.d.reasons[k] !== 'unknown').sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!arr.length) return empty();
  return `<ol class="countries">${arr.map(([k, v], i) => `<li class="rv" style="--i:${i}"><b style="min-width:0;flex:1">${reasonName(S.d.reasons[k])}</b><span class="cbar"><span style="width:${(v / arr[0][1] * 100).toFixed(1)}%"></span></span><em class="mono">${pct(v / n, 1)}</em></li>`).join('')}</ol>`;
}
