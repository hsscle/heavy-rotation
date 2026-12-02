import { L } from '../i18n';
import { esc } from '../fx';
import { S, sel, tot, agg, top, byMonth, monthRange, fmtMon, fmtDay, sessions, obsessions, byDay, byHour, nameOf, subOf, streaks, memo } from '../data';
import { num, num1, dur, pct, hrs, daysLabel, playsLabel, timesLabel, tracksLabel } from '../fmt';
import { head, frame, stat, rankList, art, empty } from '../ui';
import { chart, grid, areaGrad, C } from '../charts';
import { icon } from '../icons';
import { F_SKIP } from '../types';
import { drum } from '../devices';
import { kinBanner } from '../friends';
import { glyphRain } from '../devices2';
import { hydrateCovers } from '../fmt';

export function facts() {
  return memo('facts', () => {
    const idx = sel(), d = S.d;
    const bd = byDay(idx); let peakDay = -1, peakMs = 0; bd.forEach((v, k) => { if (v > peakMs) { peakMs = v; peakDay = k; } });
    const ss = sessions(idx); let longest = ss[0]; for (const s of ss) if (!longest || s.ms > longest.ms) longest = s;
    const ob = obsessions(idx, 1)[0];
    const bh = byHour(idx); let night = 0, all = 0; bh.forEach((v, h) => { all += v; if (h < 5) night += v; });
    const st = streaks(bd.keys());
    let firstTrack = -1; for (const i of idx) if (d.tr[i] >= 0) { firstTrack = i; break; }
    let skips = 0; for (const i of idx) if (d.fl[i] & F_SKIP) skips++;
    return { peakDay, peakMs, longest, ob, nightShare: all ? night / all : 0, st, firstTrack, skipRate: idx.length ? skips / idx.length : 0, sessions: ss.length };
  });
}

function equivalents(ms: number) {
  const m = ms / 60000;
  const items = [
    [m / 540, L('перельотів Варшава → Нью-Йорк', 'flights Warsaw → New York')],
    [m / 120, L('повнометражних фільмів', 'feature films')],
    [m / 480, L('ночей повноцінного сну', 'full nights of sleep')],
    [m / 1440, L('діб без жодної паузи', 'days without a single pause')],
    [m * 70, L('ударів серця під музику', 'heartbeats to music')],
    [m / 5.92, L('разів прослухати «Bohemian Rhapsody»', 'plays of “Bohemian Rhapsody”')],
    [m / 240, L('марафонів, якби бігав під неї', 'marathons if you ran to it')],
    [m / 45, L('пар в універі, якби слухав замість них', 'university lectures, if you skipped them')],
  ] as [number, string][];
  return items.filter(([v]) => v >= 1);
}

export const overview = {
  html() {
    const t = tot();
    if (!t.streams) return head('I', L('Огляд', 'Overview'), S.period.label) + empty();
    const f = facts();
    const minutes = Math.round(t.ms / 60000);
    const perDay = t.ms / Math.max(1, t.days);
    const eq = equivalents(t.ms);
    const ticker = eq.map(([v, s]) => `<span><b>${num(v)}</b> ${esc(s)}</span><span class="tsep">✝</span>`).join('');
    const ta = top(agg(S.kind === 'podcast' ? 'show' : 'artist'), 'ms', 6);
    const tt = S.kind === 'podcast' ? top(agg('episode'), 'ms', 6) : top(agg('track'), 'plays', 6);
    const ent = S.kind === 'podcast' ? 'show' : 'artist';
    const one = ta[0];
    const d = S.d;
    const shareTop = one ? one.ms / t.ms : 0;
    const lineup = top(agg(ent as any), 'ms', 16);
    const tiers = [lineup.slice(0, 1), lineup.slice(1, 3), lineup.slice(3, 8), lineup.slice(8, 16)];
    const sep = `<span class="lsep">${icon('cross', 14)}</span>`;
    const lu = tiers.map((tr, k) => tr.length ? `<p class="lt lt${k}">${tr.map((r) => `<button class="lname" data-ent="${ent}" data-id="${r.id}">${esc(nameOf(ent as any, r.id))}</button>`).join(sep)}</p>` : '').join('');
    const led = (k: string, v: string) => `<div class="led"><span>${k}</span><i></i><b>${v}</b></div>`;
    return `${head('I', L('Огляд', 'Overview'), L(`${esc(S.period.label)}, з ${fmtDay(t.first)} по ${fmtDay(t.last)}. Барабан крутиться сам. Тягни його, щоб знайти свого.`, `${esc(S.period.label)}, ${fmtDay(t.first)} to ${fmtDay(t.last)}. The drum turns on its own. Drag it to find yours.`))}
    ${kinBanner() ? `<button class="kbanner rv" onclick="window.__go('kin')"><span>✠</span><span>${kinBanner()}</span><em>${L('ще від друзів', 'more from friends')} →</em></button>` : ''}
    <section class="drumwrap ov-stage bleed"><canvas class="rain" aria-hidden="true"></canvas>
      <div class="drum" tabindex="0" aria-label="${L('Барабан артистів: тягни або стрілки вгору/вниз', 'Artist drum: drag or use arrow keys')}"><div class="drum-ring">${lineup.map((r, k) => `<button class="dw" data-ent="${ent}" data-id="${r.id}"><i>${String(k + 1).padStart(2, '0')}</i>${esc(nameOf(ent as any, r.id))}</button>`).join('')}</div><span class="drum-win" aria-hidden="true"></span></div>
      <aside class="readout" aria-live="polite"><span class="moon" aria-hidden="true"></span><div class="ro-art"></div><div class="ro-n"></div><h3 class="ro-name"></h3><dl class="ro-kv"></dl></aside>
    </section>
    <section class="ledger">
      <div class="led-big"><div class="tall-wrap giant"><span class="tall" data-count="${minutes}" data-fmt="int">0</span></div><p>${L('хвилин у навушниках', 'minutes in your ears')}. ${t.ms >= 864e5 ? L(`Це ${num1(t.ms / 864e5)} ${daysLabel(t.ms / 864e5)} без сну, в середньому ${dur(perDay)} щодня.`, `${num1(t.ms / 864e5)} days without sleep, ${dur(perDay)} a day on average.`) : L(`В середньому ${dur(perDay)} щодня.`, `${dur(perDay)} a day on average.`)}</p></div>
      <div class="leds">
        ${led(L('Годин', 'Hours'), num(hrs(t.ms)))}
        ${led(L('Прослуховувань', 'Plays'), num(t.plays))}
        ${led(S.kind === 'podcast' ? L('Епізодів', 'Episodes') : L('Різних треків', 'Unique tracks'), num(S.kind === 'podcast' ? t.streams : t.tracks))}
        ${led(S.kind === 'podcast' ? L('Подкастів', 'Shows') : L('Артистів', 'Artists'), num(S.kind === 'podcast' ? t.shows : t.artists))}
        ${led(L('Днів з музикою', 'Days with music'), `${num(t.activeDays)} ${L('з', 'of')} ${num(t.days)}`)}
      </div>
    </section>
    ${eq.length ? `<div class="ticker" aria-label="${L('Еквіваленти', 'Equivalents')}"><div class="tmove">${ticker}${ticker}</div></div>` : ''}
    <div class="two">
      ${frame(S.kind === 'podcast' ? L('Найчастіші епізоди', 'Most played episodes') : L('Сетлист: найчастіші треки', 'Setlist: most played tracks'), rankList(tt, S.kind === 'podcast' ? 'episode' : 'track', 'plays'), { right: `<a class="link" href="#top">${L('Усі топи', 'All charts')}</a>` })}
      ${frame(L('Хвилини по місяцях', 'Minutes by month'), `<div class="ch" id="ovm" style="height:300px"></div>`)}
    </div>
    <div class="facts">
      ${f.peakDay >= 0 ? fact('✝', L('Найгучніший день', 'Loudest day'), fmtDay(f.peakDay), L(`${dur(f.peakMs)} музики за одну добу.`, `${dur(f.peakMs)} of music in a single day.`)) : ''}
      ${f.longest ? fact('⧗', L('Найдовша сесія', 'Longest session'), dur(f.longest.ms), L(`${fmtDay(d.day[f.longest.a])}, ${f.longest.n} ${tracksLabel(f.longest.n)} поспіль без пауз довше 30 хв.`, `${fmtDay(d.day[f.longest.a])}, ${f.longest.n} tracks with no break over 30 min.`)) : ''}
      ${f.ob && f.ob.plays >= 3 ? fact('∞', L('Петля', 'The loop'), `${f.ob.plays} ${timesLabel(f.ob.plays)}`, L(`«${esc(nameOf('track', f.ob.tr))}» за один день, ${fmtDay(f.ob.day)}.`, `“${esc(nameOf('track', f.ob.tr))}” in one day, ${fmtDay(f.ob.day)}.`), `data-ent="track" data-id="${f.ob.tr}"`) : ''}
      ${fact('☾', L('Нічна частка', 'Night share'), pct(f.nightShare), f.nightShare > 0.12 ? L('музики між 00:00 і 05:00. Хтось тут не спить.', 'of music between 00:00 and 05:00. Someone here doesn’t sleep.') : L('музики між 00:00 і 05:00. Підозріло здоровий сон.', 'of music between 00:00 and 05:00. Suspiciously healthy sleep.'))}
      ${f.st.best > 1 ? fact('≡', L('Серія днів', 'Daily streak'), `${f.st.best} ${daysLabel(f.st.best)}`, L(`поспіль з музикою: ${fmtDay(f.st.bestStart)} — ${fmtDay(f.st.bestEnd)}.`, `in a row with music: ${fmtDay(f.st.bestStart)} — ${fmtDay(f.st.bestEnd)}.`)) : ''}
      ${f.firstTrack >= 0 ? fact('◐', L('Перший трек періоду', 'First track of the period'), esc(nameOf('track', d.tr[f.firstTrack])), `${esc(subOf('track', d.tr[f.firstTrack]))} · ${fmtDay(d.day[f.firstTrack])}`, `data-ent="track" data-id="${d.tr[f.firstTrack]}"`) : ''}
      ${S.d.extended ? fact('⏭', L('Скіпи', 'Skips'), pct(f.skipRate), f.skipRate > 0.3 ? L('треків ти перемикаєш. Нетерплячий диктатор плейлистів.', 'of tracks get skipped. Impatient playlist dictator.') : L('треків ти перемикаєш. Терпіння святого.', 'of tracks get skipped. Patience of a saint.')) : ''}
      ${fact('⌁', L('Сесій', 'Sessions'), num(f.sessions), L('окремих заходів у музику (пауза > 30 хв = нова сесія).', 'separate listening sessions (gap > 30 min = new one).'))}
    </div>`;
  },
  mount(root: HTMLElement) {
    const ent = (S.kind === 'podcast' ? 'show' : 'artist') as any; const t = tot();
    const lineup = top(agg(ent), 'ms', 16); const dr = root.querySelector<HTMLElement>('.drum');
    let word = '';
    const rain = root.querySelector<HTMLCanvasElement>('.rain'); const stage = root.querySelector<HTMLElement>('.ov-stage'); const moon = root.querySelector<HTMLElement>('.readout .moon');
    if (rain && stage && moon) glyphRain(rain, () => { const a = moon.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height, word }; });
    if (dr) drum(dr, (i) => {
      const r = lineup[i]; if (!r) return; word = nameOf(ent, r.id); const first = ent === 'artist' && S.artistFirst[r.id] >= 0 ? S.d.day[S.artistFirst[r.id]] : r.first;
      const ro = root.querySelector('.readout')!;
      ro.querySelector('.ro-art')!.innerHTML = art(ent, r.id, 120);
      ro.querySelector('.ro-n')!.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(lineup.length).padStart(2, '0');
      ro.querySelector('.ro-name')!.textContent = nameOf(ent, r.id);
      ro.querySelector('.ro-kv')!.innerHTML = `<dt>${L('Разом', 'Together')}</dt><dd>${dur(r.ms)}</dd><dt>${L('Частка часу', 'Share of time')}</dt><dd>${pct(r.ms / (t.ms || 1), 1)}</dd><dt>${L('Прослуховувань', 'Plays')}</dt><dd>${num(r.plays)}</dd><dt>${L('Знайомі з', 'Since')}</dt><dd>${fmtDay(first)}</dd>`;
      hydrateCovers(ro as HTMLElement);
    });
    const bm = byMonth(sel()); const ms = monthRange();
    chart(root.querySelector('#ovm'), { grid: grid(), tooltip: { trigger: 'axis', valueFormatter: (v: number) => num(v) + ' ' + L('хв', 'min') }, xAxis: { type: 'category', data: ms.map(fmtMon), boundaryGap: false }, yAxis: { type: 'value' },
      series: [{ type: 'line', smooth: 0.35, symbol: 'none', data: ms.map((m) => Math.round((bm.get(m) || 0) / 60000)), lineStyle: { color: C.ember, width: 1.5 }, areaStyle: { color: areaGrad() } }] });
    root.querySelectorAll('a.link[href="#top"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); (window as any).__go('top'); }));
  },
};
const FI: Record<string, string> = { '✝': 'calendar', '⧗': 'hourglass', '∞': 'loop', '☾': 'moon', '≡': 'chain', '◐': 'sparkle', '⏭': 'skip', '⌁': 'wave' };
function fact(g: string, label: string, val: string, note: string, attrs = '') {
  const tag = attrs ? 'button' : 'div';
  return `<${tag} class="fact" ${attrs}><span class="fg">${icon(FI[g] || 'cross', 22)}</span><span class="fx"><span class="mono">${label}</span><b>${val}</b><p>${note}</p></span></${tag}>`;
}
