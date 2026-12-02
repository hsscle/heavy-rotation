import { glyph } from '../icons';
import { L } from '../i18n';
import { esc } from '../fx';
import { S, memo, rangeIdx, aggregate, top, byDay, byHour, streaks, obsessions, nameOf, fmtDay } from '../data';
import { num, pct, dur } from '../fmt';
import { head, art } from '../ui';
import { F_SKIP, F_SHUFFLE, F_INCOGNITO } from '../types';
import { isRu, roast } from '../russia';
import { specimen2 } from '../devices2';

export function lifeStats() {
  return memo('life', () => {
    const d = S.d; const idx = rangeIdx(S.firstDay, S.lastDay, 'music');
    let ms = 0, sk = 0, shf = 0, inc = 0, we = 0;
    for (const i of idx) { ms += d.ms[i]; if (d.fl[i] & F_SKIP) sk++; if (d.fl[i] & F_SHUFFLE) shf++; if (d.fl[i] & F_INCOGNITO) inc++; if (d.dow[i] >= 5) we += d.ms[i]; }
    const h = byHour(idx); const night = (h[0] + h[1] + h[2] + h[3] + h[4]) / (ms || 1), early = (h[5] + h[6] + h[7]) / (ms || 1);
    const bd = byDay(idx); let maxDay = 0, maxDayK = 0; bd.forEach((v, k) => { if (v > maxDay) { maxDay = v; maxDayK = k; } });
    const st = streaks(bd.keys()); const ob = obsessions(idx, 1)[0];
    const aa = aggregate(idx, 'artist'); const ta = top(aa, 'ms', 1)[0];
    let ua = 0, ut = 0; for (let k = 0; k < aa.size; k++) if (aa.ms[k] > 0) ua++; const at = aggregate(idx, 'track'); for (let k = 0; k < at.size; k++) if (at.ms[k] > 0) ut++;
    const cc = new Set<number>(), pf = new Set<number>(); for (const i of idx) { if (d.countries[d.cc[i]] !== 'ZZ') cc.add(d.cc[i]); if (d.platforms[d.pf[i]] !== 'Невідомо') pf.add(d.pf[i]); }
    const am = new Map<number, Set<number>>(); for (const i of idx) { const a = d.ar[i]; if (a < 0) continue; let s = am.get(a); if (!s) { s = new Set(); am.set(a, s); } s.add(d.mon[i]); }
    let loyal = 0, loyalA = -1; am.forEach((s, a) => { if (s.size > loyal) { loyal = s.size; loyalA = a; } });
    // russian quarantine
    let ruMs = 0; const ruA = new Map<number, number>(); for (let k = 0; k < aa.size; k++) if (aa.ms[k] > 0 && isRu(d.artists[k])) { ruMs += aa.ms[k]; ruA.set(k, aa.ms[k]); }
    const ruTop = [...ruA.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const years = (S.lastDay - S.firstDay) / 365.25;
    return { ms, n: idx.length, skip: sk / (idx.length || 1), shuffle: shf / (idx.length || 1), inc, weekend: we / (ms || 1), night, early, maxDay, maxDayK, streak: st.best, loop: ob?.plays || 0, loopT: ob?.tr ?? -1, topShare: ta ? ta.ms / (ms || 1) : 0, topA: ta?.id ?? -1, ua, ut, countries: cc.size, platforms: pf.size, loyal, loyalA, ruMs, ruTop, years };
  });
}

interface Relic { g: string; t: string; desc: string; v: number; goal: number; show: string; hue: number }
function relics(): Relic[] {
  const s = lifeStats();
  const H = (ms: number) => ms / 3600000;
  return [
    { g: '✦', t: L('Перші 10 000', 'First 10,000'), desc: L('хвилин музики', 'minutes of music'), v: s.ms / 60000, goal: 10000, show: num(s.ms / 60000), hue: 0 },
    { g: '♛', t: L('Стотисячник', 'Hundred-thousander'), desc: L('хвилин за все життя', 'lifetime minutes'), v: s.ms / 60000, goal: 100000, show: num(s.ms / 60000), hue: 40 },
    { g: '☾', t: L('Нічний вампір', 'Night vampire'), desc: L('15%+ музики між 00 і 05', '15%+ of music 00–05'), v: s.night, goal: 0.15, show: pct(s.night), hue: 270 },
    { g: '☼', t: L('Ранній птах', 'Early bird'), desc: L('12%+ музики між 05 і 08', '12%+ of music 05–08'), v: s.early, goal: 0.12, show: pct(s.early), hue: 50 },
    { g: '⧗', t: L('Марафонець', 'Marathoner'), desc: L('8+ годин музики за один день', '8+ hours in one day'), v: H(s.maxDay), goal: 8, show: dur(s.maxDay, true), hue: 15 },
    { g: '∞', t: L('Петля', 'The loop'), desc: L('один трек 25+ разів за день', 'one track 25+ times a day'), v: s.loop, goal: 25, show: s.loop + '×', hue: 330 },
    { g: '♥', t: L('Фанатик', 'Devotee'), desc: L('15%+ часу на одного артиста', '15%+ time on one artist'), v: s.topShare, goal: 0.15, show: pct(s.topShare, 1), hue: 350 },
    { g: '⌖', t: L('Дослідник', 'Explorer'), desc: L('1000+ різних артистів', '1000+ unique artists'), v: s.ua, goal: 1000, show: num(s.ua), hue: 90 },
    { g: '▤', t: L('Колекціонер', 'Collector'), desc: L('5000+ різних треків', '5000+ unique tracks'), v: s.ut, goal: 5000, show: num(s.ut), hue: 190 },
    { g: '⚔', t: L('Ветеран', 'Veteran'), desc: L('5+ років історії', '5+ years of history'), v: s.years, goal: 5, show: s.years.toFixed(1), hue: 30 },
    { g: '≡', t: L('Залізна серія', 'Iron streak'), desc: L('100 днів поспіль з музикою', '100 days in a row'), v: s.streak, goal: 100, show: String(s.streak), hue: 210 },
    { g: '✈', t: L('Мандрівник', 'Traveller'), desc: L('слухав у 3+ країнах', 'listened in 3+ countries'), v: s.countries, goal: 3, show: String(s.countries), hue: 170 },
    { g: '▣', t: L('Мультиплатформа', 'Multi-platform'), desc: L('4+ типи пристроїв', '4+ device types'), v: s.platforms, goal: 4, show: String(s.platforms), hue: 120 },
    { g: '⏭', t: L('Нетерплячий', 'Impatient'), desc: L('скіпаєш 35%+ треків', 'skip 35%+ of tracks'), v: s.skip, goal: 0.35, show: pct(s.skip), hue: 0 },
    { g: '◌', t: L('Тінь', 'Shadow'), desc: L('20+ треків у приватному сеансі', '20+ tracks in private session'), v: s.inc, goal: 20, show: String(s.inc), hue: 260 },
    { g: '⚑', t: L('Вікенд-воїн', 'Weekend warrior'), desc: L('35%+ музики у вихідні', '35%+ of music on weekends'), v: s.weekend, goal: 0.35, show: pct(s.weekend), hue: 20 },
    { g: '⚓', t: L('Вірність', 'Loyalty'), desc: L('один артист у 36+ різних місяцях', 'one artist in 36+ different months'), v: s.loyal, goal: 36, show: String(s.loyal), hue: 200 },
  ];
}

export function archetype() {
  const s = lifeStats();
  if (s.night > 0.15) return { g: '☾', t: L('Нічний вампір', 'The Night Vampire'), d: L('Живеш, коли інші сплять. Твої найкращі треки звучать о третій ночі, і ти про це знаєш.', 'You live while others sleep. Your best tracks hit at 3 a.m.') };
  if (s.topShare > 0.12) return { g: '♥', t: L('Відданий фанатик', 'The Devotee'), d: L(`Одне ім’я тримає тебе міцніше за всіх. ${s.topA >= 0 ? `«${esc(nameOf('artist', s.topA))}» має бути тобі вдячний.` : ''}`, `One name holds you tighter than any other.`) };
  if (s.loop >= 20) return { g: '∞', t: L('Володар петлі', 'Lord of the Loop'), d: L('Знайшов трек і не відпускаєш, поки не вивчиш кожен подих вокаліста.', 'Find a track, never let go until you know every breath.') };
  if (s.skip > 0.32) return { g: '⏭', t: L('Нетерплячий диктатор', 'The Impatient Dictator'), d: L('У тебе є 10 секунд, щоб вразити. Не встиг? Наступний.', 'You give a song 10 seconds. Next.') };
  if (s.ua > 800) return { g: '⌖', t: L('Мисливець за звуком', 'The Sound Hunter'), d: L('Ти не слухаєш музику, ти її полюєш. Сотні артистів, і завжди мало.', 'You don’t listen, you hunt. Hundreds of artists, never enough.') };
  if (s.early > 0.1) return { g: '☼', t: L('Ранковий ритуал', 'The Dawn Ritual'), d: L('Музика для тебе як кава. Без неї день не починається.', 'Music is your coffee.') };
  return { g: '✦', t: L('Всеїдний', 'The Omnivore'), d: L('Трохи всього, в будь-який час. Твій смак неможливо загнати в рамки.', 'A bit of everything, any time.') };
}

export const relicsView = {
  html() {
    const rs = relics(); const got = rs.filter((r) => r.v >= r.goal).length; const s = lifeStats(); const a = archetype();
    return `${head('IX', L('Реліквії', 'Relics'), L(`за весь час · відкрито ${got} з ${rs.length}`, `all time · unlocked ${got} of ${rs.length}`))}
    <section class="arche rv"><div class="sp"><canvas class="spcv" aria-hidden="true"></canvas><span class="sp-tag"></span></div><div><span class="mono ash">${L('Твій архетип', 'Your archetype')}</span><h3 class="slav">${a.t}</h3><p>${a.d}</p></div></section>
    ${s.ruMs > 0 ? `<section class="quarantine rv"><div class="qtape mono">${L('КАРАНТИННА ЗОНА · НЕ ПІДСПІВУВАТИ · ', 'QUARANTINE ZONE · DO NOT SING ALONG · ').repeat(6)}</div>
      <div class="qbody"><span class="siren" aria-hidden="true"></span><div><span class="mono red">${L('Анти-реліквія: Болотна мітка', 'Anti-relic: Swamp mark')}</span>
      <p class="lux">${L(`<b>${dur(s.ruMs)}</b> віддано російським виконавцям. Це ${pct(s.ruMs / s.ms, 2)} всього, що ти слухав.`, `<b>${dur(s.ruMs)}</b> given to Russian artists. That's ${pct(s.ruMs / s.ms, 2)} of everything.`)}</p>
      <p>${roast(nameOf('artist', s.ruTop[0][0]))}</p>
      <div class="qlist">${s.ruTop.map(([k, v]) => `<button data-ent="artist" data-id="${k}">${art('artist', k, 28)}<span>${esc(nameOf('artist', k))}</span><em class="mono">${dur(v, true)}</em></button>`).join('')}</div></div></div></section>` : `<section class="clean rv"><span class="mono" style="color:#8dff7a">✓ ${L('Санітарна перевірка пройдена', 'Sanitary check passed')}</span><p>${L('Жодного російського виконавця з нашого списку в твоїй історії. Мама може спати спокійно.', 'No Russian artists from our list in your history. Clean.')}</p></section>`}
    <div class="relics">${rs.map((r, i) => { const on = r.v >= r.goal; const p = Math.min(1, r.v / r.goal); return `<div class="relic ${on ? 'on' : ''} rv" style="--i:${i % 12};--h:${r.hue}"><div class="glass"><span>${glyph(r.g, 30)}</span></div><b>${r.t}</b><p>${r.desc}</p><div class="prog"><span style="width:${(p * 100).toFixed(0)}%"></span></div><span class="mono ash">${r.show} / ${r.goal < 1 ? pct(r.goal) : num(r.goal)}</span></div>`; }).join('')}</div>`;
  },
  mount(root: HTMLElement) {
    const cv = root.querySelector<HTMLCanvasElement>('.spcv'); if (cv) document.fonts.ready.then(() => specimen2(cv, archetype().g, [L('Сяйво', 'Glow'), L('Трекінг', 'Tracking'), L('Креслення', 'Blueprint'), L('ASCII', 'ASCII'), L('Лідар', 'Lidar')]));
  },
};
