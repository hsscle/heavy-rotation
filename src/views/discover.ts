import { L } from '../i18n';
import { esc } from '../fx';
import { S, sel, memo, fmtMon, fmtDay, monthRange, obsessions, aggregate, rangeIdx, top, nameOf, subOf, streaks, agg } from '../data';
import { num, pct, dur, daysLabel, timesLabel } from '../fmt';
import { head, frame, art, empty } from '../ui';
import { chart, C, grid } from '../charts';
import { ribbon } from '../devices2';

const ACID = '#c6ff4a';

function runwayHTML(x: ReturnType<typeof disc>) {
  const ms = x.months.filter((m) => (x.newIds.get(m) || []).length).slice(-36);
  if (ms.length < 2) return '';
  const YC = ['#1a2bff', '#7a12d6', '#d0127e', '#d3400f', '#16924a', '#0c7cc9'];
  const yrs = [...new Set(ms.map((m) => Math.floor(m / 12)))];
  const blocks = ms.map((m) => { const ids = x.newIds.get(m)!; const y = Math.floor(m / 12); const c = YC[yrs.indexOf(y) % YC.length]; const first = ms.find((q) => Math.floor(q / 12) === y) === m;
    return `<div class="rb-m" data-label="${fmtMon(m)}" style="--c:${c}">${first ? `<h4 class="rb-y">${fmtMon(m).replace(/^\S+\s/, '')}</h4>` : ''}<div class="rb-row"><span class="rb-mon">${fmtMon(m)}</span><b class="rb-n">+${ids.length}</b></div><div class="rb-cards">${ids.slice(0, 6).map((a) => `<button class="rb-c" data-ent="artist" data-id="${a}">${esc(nameOf('artist', a))}</button>`).join('')}${ids.length > 6 ? `<span class="rb-more">+${ids.length - 6}</span>` : ''}</div></div>`; }).join('');
  return `<section class="ribbon bleed"><div class="rb-stage"><div class="rb-plane">${blocks}<div class="rb-end"></div></div></div><div class="rw-hud"><span>${L('Стрічка знахідок: кожен рік свого кольору, кожен рядок — місяць і нові імена', 'The ribbon of finds: one colour per year, one row per month and its new names')}</span><b class="rb-now"></b><span class="rw-meter"><i></i></span></div></section>`;
}

export function disc() {
  return memo('disc', () => {
    const d = S.d, idx = sel(); const allM = monthRange(); const firstMon = d.mon[0]; const months = allM.filter((m) => m !== firstMon);
    const newIds = new Map<number, number[]>();
    const newA = new Map<number, number>(), newT = new Map<number, number>(); const uniq = new Map<number, Set<number>>();
    const plays = new Map<number, number>();
    for (const i of idx) {
      const a = d.ar[i], t = d.tr[i]; if (a < 0) continue;
      const m = d.mon[i];
      if (S.artistFirst[a] === i) { newA.set(m, (newA.get(m) || 0) + 1); let l = newIds.get(m); if (!l) { l = []; newIds.set(m, l); } l.push(a); }
      if (t >= 0 && S.trackFirst[t] === i) newT.set(m, (newT.get(m) || 0) + 1);
      let u = uniq.get(m); if (!u) { u = new Set(); uniq.set(m, u); } u.add(a);
      plays.set(m, (plays.get(m) || 0) + 1);
    }
    // forgotten hits: loved before, silent for 180+ days (global, music only)
    const all = aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), 'track');
    const forgotten = top(all, 'plays', 4000, (id) => all.plays[id] >= 12 && d.day[all.last[id]] < S.lastDay - 180).slice(0, 8);
    // loyalty: artists across most distinct months
    const am = new Map<number, Set<number>>();
    for (const i of rangeIdx(S.firstDay, S.lastDay, 'music')) { const a = d.ar[i]; if (a < 0 || d.ms[i] < S.minPlay) continue; let s = am.get(a); if (!s) { s = new Set(); am.set(a, s); } s.add(d.mon[i]); }
    const loyal = [...am.entries()].map(([a, s]) => [a, s.size] as [number, number]).sort((x, y) => y[1] - x[1]).slice(0, 6);
    // one-track artists
    const aa = agg('artist'), at = agg('track');
    const oneHit: { a: number; t: number; share: number }[] = [];
    const bestT = new Map<number, number>();
    for (let t = 0; t < at.size; t++) { if (!at.plays[t]) continue; const a = d.tracks[t].a; const b = bestT.get(a); if (b === undefined || at.plays[t] > at.plays[b]) bestT.set(a, t); }
    bestT.forEach((t, a) => { if (aa.plays[a] >= 15) { const sh = at.plays[t] / aa.plays[a]; if (sh >= 0.8) oneHit.push({ a, t, share: sh }); } });
    oneHit.sort((x, y) => aa.plays[y.a] - aa.plays[x.a]);
    // per-artist streak (consecutive days with that artist)
    const ad = new Map<number, Set<number>>(); for (const i of idx) { const a = d.ar[i]; if (a < 0) continue; let s = ad.get(a); if (!s) { s = new Set(); ad.set(a, s); } s.add(d.day[i]); }
    let bestStreak = { a: -1, n: 0, from: 0 }; ad.forEach((s, a) => { const st = streaks(s); if (st.best > bestStreak.n) bestStreak = { a, n: st.best, from: st.bestStart }; });
    const totalNewA = [...newA.values()].reduce((x, y) => x + y, 0);
    const aw = agg('artist'); newIds.forEach((l) => l.sort((p, q) => aw.ms[q] - aw.ms[p]));
    return { months, newIds, newA, newT, uniq, plays, forgotten, loyal, oneHit: oneHit.slice(0, 6), bestStreak, totalNewA, obs: obsessions(idx, 8) };
  });
}

export const discoverView = {
  html() {
    if (!sel().length || S.kind === 'podcast') return head('IV', L('Відкриття', 'Discovery'), S.period.label) + empty(S.kind === 'podcast' ? L('Цей розділ про музику. Перемкни на «Музика».', 'This section is about music. Switch to “Music”.') : undefined);
    const x = disc(); const d = S.d;
    return `${head('IV', L('Відкриття', 'Discovery'), `${esc(S.period.label)} · ${L('лабораторія твоїх знахідок і залежностей', 'a lab of your finds and addictions')}`)}
    <div class="lab-top rv">
      <div class="specimen"><span class="mono">${L('Зразок №1', 'Specimen #1')}</span><div class="tall-wrap"><span class="tall" data-count="${x.totalNewA}">0</span></div><p>${L('нових артистів уперше потрапили тобі у вуха', 'new artists entered your ears for the first time')}</p></div>
      ${x.bestStreak.a >= 0 ? `<button class="specimen" data-ent="artist" data-id="${x.bestStreak.a}"><span class="mono">${L('Зразок №2 · залежність', 'Specimen #2 · addiction')}</span><div class="tall-wrap"><span class="tall" data-count="${x.bestStreak.n}">0</span></div><p>${L(`${daysLabel(x.bestStreak.n)} поспіль з <b>${esc(nameOf('artist', x.bestStreak.a))}</b>, від ${fmtDay(x.bestStreak.from)}`, `days in a row with <b>${esc(nameOf('artist', x.bestStreak.a))}</b>, from ${fmtDay(x.bestStreak.from)}`)}</p></button>` : ''}
    </div>
    ${runwayHTML(x)}
    ${frame(L('Нові артисти й треки по місяцях', 'New artists & tracks by month'), `<div class="ch" id="newch" style="height:220px"></div>`, { idx: '⚗' })}
    ${frame(L('Різноманіття: унікальних артистів на 100 прослуховувань', 'Diversity: unique artists per 100 plays'), `<div class="ch" id="divch" style="height:200px"></div><p class="quip">${L('Перший місяць історії не показуємо: тоді «новими» були всі артисти. ', 'The very first month is hidden: everything was “new” then. ')}${L('Чим вище лінія, тим більше ти шукаєш нове. Провали — це місяці, коли ти застряг на кількох артистах.', 'The higher the line, the more you explore. Dips are months stuck on a few artists.')}</p>`, { idx: '∿' })}
    <div class="two">
      ${frame(L('Петлі: найбільше разів за один день', 'Loops: most plays in a single day'), x.obs.length ? `<ol class="loops">${x.obs.map((o, i) => `<li class="rv" style="--i:${i}"><button data-ent="track" data-id="${o.tr}">${art('track', o.tr, 36)}<span><b>${esc(nameOf('track', o.tr))}</b><i>${esc(subOf('track', o.tr))} · ${fmtDay(o.day)}</i></span><em class="tall-s">${o.plays}×</em></button></li>`).join('')}</ol>` : empty(), { idx: '∞' })}
      ${frame(L('Забуті хіти', 'Forgotten hits'), x.forgotten.length ? `<p class="quip" style="margin-top:0">${L('Колись ти їх заслуховував, а потім півроку і більше тиші. Може, час повернутись?', 'You used to wear these out. Then 6+ months of silence.')}</p><ol class="loops">${x.forgotten.map((r, i) => `<li class="rv" style="--i:${i}"><button data-ent="track" data-id="${r.id}">${art('track', r.id, 36)}<span><b>${esc(nameOf('track', r.id))}</b><i>${esc(subOf('track', r.id))} · ${L('востаннє', 'last')} ${fmtDay(d.day[r.last])}</i></span><em class="tall-s">${r.plays}×</em></button></li>`).join('')}</ol>` : empty(L('Ти нічого не забуваєш. Або ще не встиг.', 'You forget nothing. Or not yet.')), { idx: '⚰' })}
    </div>
    <div class="two">
      ${frame(L('Вірність: артисти, які з тобою найбільше місяців', 'Loyalty: artists with you for the most months'), `<ol class="loops">${x.loyal.map(([a, n], i) => `<li class="rv" style="--i:${i}"><button data-ent="artist" data-id="${a}">${art('artist', a, 36)}<span><b>${esc(nameOf('artist', a))}</b><i>${L('з', 'since')} ${fmtDay(d.day[S.artistFirst[a]])}</i></span><em class="tall-s">${n} ${L('міс', 'mo')}</em></button></li>`).join('')}</ol>`, { idx: '⚓' })}
      ${frame(L('Артисти однієї пісні (для тебе)', 'One-song artists (for you)'), x.oneHit.length ? `<ol class="loops">${x.oneHit.map((o, i) => `<li class="rv" style="--i:${i}"><button data-ent="track" data-id="${o.t}">${art('track', o.t, 36)}<span><b>${esc(nameOf('artist', o.a))}</b><i>${L('тільки', 'only')} «${esc(nameOf('track', o.t))}»</i></span><em class="tall-s">${pct(o.share)}</em></button></li>`).join('')}</ol>` : empty(L('Ти слухаєш артистів цілком. Повага.', 'You listen to whole discographies. Respect.')), { idx: '①' })}
    </div>`;
  },
  mount(root: HTMLElement) {
    if (!sel().length || S.kind === 'podcast') return;
    const x = disc();
    const rw = root.querySelector<HTMLElement>('.ribbon'); if (rw) ribbon(rw);
    chart(root.querySelector('#newch'), { grid: grid(), legend: { right: 0, top: 0 }, tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: x.months.map(fmtMon) }, yAxis: { type: 'value' },
      series: [{ name: L('Артисти', 'Artists'), type: 'bar', data: x.months.map((m) => x.newA.get(m) || 0), itemStyle: { color: ACID }, barMaxWidth: 12 }, { name: L('Треки', 'Tracks'), type: 'line', smooth: true, symbol: 'none', data: x.months.map((m) => x.newT.get(m) || 0), lineStyle: { color: C.bone2, width: 1.5 } }] });
    chart(root.querySelector('#divch'), { grid: grid(), tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: x.months.map(fmtMon), boundaryGap: false }, yAxis: { type: 'value' },
      series: [{ type: 'line', smooth: 0.4, symbol: 'none', data: x.months.map((m) => { const p = x.plays.get(m) || 0; return p ? +(100 * (x.uniq.get(m)?.size || 0) / p).toFixed(1) : null; }), lineStyle: { color: ACID, width: 2}, areaStyle: { color: 'rgba(198,255,74,.08)' } }] });
  },
};
