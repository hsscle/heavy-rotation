import { glyph } from '../icons';
import { L, lang } from '../i18n';
import { esc, $, $$, countUp, hash, fitText, bleed, toast } from '../fx';
import { S, rangeIdx, aggregate, top, nameOf, subOf, byHour, byDay, obsessions, fmtDay, dateToDay, dayToDate, mNom, totals } from '../data';
import { num, dur, pct, sigil, coverFor, hydrateCovers, playsLabel, daysLabel, artistsLabel } from '../fmt';
import { head, art } from '../ui';
import { isRu, roast } from '../russia';
import { player } from '../player';
import { setTint } from '../bg';
import { kinComment } from '../friends';
import { frameHTML, mountFrame, ENTER, ENTER_BY } from './wslides';
import { openFlight, openDesk, setSaver } from './films';
const MOOD = () => (scope?.style === 'codex' ? 'all' : scope?.style === 'vhs' ? 'month' : 'year');

type Style = 'poster' | 'codex' | 'vhs';
interface Slide { t: 'intro' | 'big' | 'one' | 'list' | 'clock' | 'siren' | 'arch' | 'sum' | 'credits'; label: string; value?: number; unit?: string; caption?: string; ent?: 'artist' | 'track'; id?: number; uri?: string; items?: { id: number; ent: 'artist' | 'track'; name: string; sub: string; v: string; w?: number }[]; extra?: any; bg?: string; fg?: string }
interface Scope { id: string; label: string; from: number; to: number; style: Style }

function scopes(): Scope[] {
  const out: Scope[] = [{ id: 'all', label: L('Весь час', 'All time'), from: S.firstDay, to: S.lastDay, style: 'codex' }];
  [...S.years].reverse().forEach((y) => out.push({ id: 'y' + y, label: String(y), from: Math.max(S.firstDay, dateToDay(y, 0, 1)), to: Math.min(S.lastDay, dateToDay(y, 11, 31)), style: 'poster' }));
  const last = dayToDate(S.lastDay); for (let k = 0; k < 6; k++) { const y = last.getUTCFullYear(), m = last.getUTCMonth() - k; const dt = new Date(Date.UTC(y, m, 1)); const a = dateToDay(dt.getUTCFullYear(), dt.getUTCMonth(), 1), b = dateToDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0); if (b < S.firstDay) break; out.push({ id: `m${dt.getUTCFullYear()}-${dt.getUTCMonth()}`, label: `${mNom(dt.getUTCMonth())} ${dt.getUTCFullYear()}`, from: Math.max(a, S.firstDay), to: Math.min(b, S.lastDay), style: 'vhs' }); }
  return out;
}

const POSTER = [['#d4111f', '#050405'], ['#ece4d8', '#050405'], ['#050405', '#ece4d8'], ['#c6ff4a', '#050405'], ['#9a7bff', '#050405'], ['#ff63ad', '#050405'], ['#ff3a2c', '#ece4d8'], ['#0c0a0b', '#ff3a2c']];

function artistFacts(idx: Int32Array, a: number) {
  const d = S.d; let ms = 0, plays = 0, first = -1; const trs = new Map<number, number>();
  for (const i of idx) { if (d.ar[i] !== a) continue; ms += d.ms[i]; if (d.ms[i] >= S.minPlay) plays++; if (first < 0) first = i; const t = d.tr[i]; if (t >= 0) trs.set(t, (trs.get(t) || 0) + 1); }
  let bt = -1, bn = 0; trs.forEach((v, k) => { if (v > bn) { bn = v; bt = k; } });
  return { ms, plays, uniq: trs.size, first, bestTrack: bt, bestN: bn };
}
function trackFacts(idx: Int32Array, t: number) {
  const d = S.d; let ms = 0, plays = 0, first = -1, comp = 0, cn = 0; const days = new Map<number, number>();
  for (const i of idx) { if (d.tr[i] !== t) continue; ms += d.ms[i]; if (d.ms[i] >= S.minPlay) { plays++; days.set(d.day[i], (days.get(d.day[i]) || 0) + 1); } if (first < 0) first = i; if (S.trackMax[t] > 60000) { comp += Math.min(1, d.ms[i] / S.trackMax[t]); cn++; } }
  let pd = -1, pn = 0; days.forEach((v, k) => { if (v > pn) { pn = v; pd = k; } });
  return { ms, plays, first, peakDay: pd, peakN: pn, comp: cn ? comp / cn : 0, days: days.size };
}
type Item = { id: number; ent: 'artist' | 'track'; name: string; sub: string; v: string; w?: number };
function build(sc: Scope): Slide[] {
  const d = S.d; const idx = rangeIdx(sc.from, sc.to, 'music'); const t = totals(idx);
  const style = sc.style; const ss: Slide[] = [];
  const say = (y: string, all: string, m: string) => (style === 'poster' ? y : style === 'codex' ? all : m);
  ss.push({ t: 'intro', label: sc.label, caption: say(L('Рік, записаний у темряві. Час дивитися.', 'A year recorded in the dark. Time to look.'), L('Усе, що ти колись слухав. Від першого запису до останнього.', 'Everything you ever played. First record to last.'), L('Місяць на плівці. Перемотуємо.', 'A month on tape. Rewinding.')) });
  const mins = Math.round(t.ms / 60000);
  ss.push({ t: 'big', label: say(L('Ти віддав музиці', 'You gave music'), L('За весь час', 'All time'), L('За місяць', 'This month')), value: mins, unit: L('хвилин', 'minutes'), extra: { scene: 'candles', facts: [
    [L('годин', 'hours'), num(t.ms / 3600000)], [L('діб без сну', 'days awake'), (t.ms / 864e5).toFixed(1)], [L('прослуховувань', 'plays'), num(t.plays)], [L('різних треків', 'unique tracks'), num(t.tracks)], [L('артистів', 'artists'), num(t.artists)], [L('днів з музикою', 'days with music'), `${num(t.activeDays)} / ${num(t.days)}`]] } });
  const aa = aggregate(idx, 'artist'); const ta = top(aa, 'ms', 5);
  const at = aggregate(idx, 'track'); const tt = top(at, 'plays', 5);
  if (ta[0]) {
    const a = ta[0]; const f = artistFacts(idx, a.id);
    ss.push({ t: 'one', ent: 'artist', id: a.id, uri: f.bestTrack >= 0 ? d.tracks[f.bestTrack].uri : '', label: say(L('Голос, що тримав тебе', 'The voice that held you'), L('Твій вічний артист', 'Your eternal artist'), L('Артист місяця', 'Artist of the month')),
      caption: (kinComment('artist', a.id) || '') + L(`Це ${pct(a.ms / t.ms, 1)} всього, що ти слухав.`, `That's ${pct(a.ms / t.ms, 1)} of everything you played.`),
      extra: { stats: [[L('хвилин', 'minutes'), num(f.ms / 60000)], [L('разів', 'plays'), num(f.plays)], [L('різних треків', 'different tracks'), num(f.uniq)], [L('вперше', 'first time'), f.first >= 0 ? fmtDay(d.day[f.first]) : '—']], best: f.bestTrack >= 0 ? [d.tracks[f.bestTrack].n, f.bestN] : null } });
    if (isRu(d.artists[a.id])) ss.push({ t: 'siren', label: L('ТРИВОГА', 'ALERT'), caption: roast(d.artists[a.id], 3), ent: 'artist', id: a.id });
    ss.push({ t: 'list', label: say(L('П’ятеро, що не відпускали', 'Five who never let go'), L('Пантеон', 'The pantheon'), L('Топ-5 артистів', 'Top 5 artists')), items: ta.map((r) => { const f2 = artistFacts(idx, r.id); return { id: r.id, ent: 'artist' as const, name: d.artists[r.id], sub: `${num(r.ms / 60000)} ${L('хв', 'min')} · ${num(r.plays)} ${L('разів', 'plays')} · ${num(f2.uniq)} ${L('треків', 'tracks')}`, v: dur(r.ms, true), w: r.ms / ta[0].ms }; }) });
  }
  if (tt[0]) {
    const tr = tt[0]; const f = trackFacts(idx, tr.id);
    ss.push({ t: 'one', ent: 'track', id: tr.id, uri: d.tracks[tr.id].uri, label: say(L('Пісня, яку ти заїв до дірок', 'The song you wore out'), L('Гімн усієї історії', 'Anthem of all time'), L('На повторі цього місяця', 'On repeat this month')),
      caption: (kinComment('track', tr.id) || '') + esc(d.artists[d.tracks[tr.id].a]),
      extra: { vinyl: true, stats: [[L('разів', 'plays'), num(f.plays)], [L('хвилин', 'minutes'), num(f.ms / 60000)], [L('вперше', 'first time'), f.first >= 0 ? fmtDay(d.day[f.first]) : '—'], [L('рекорд за день', 'most in a day'), f.peakN ? `${f.peakN}× · ${fmtDay(f.peakDay, false)}` : '—'], [L('днів з ним', 'days with it'), num(f.days)], [L('дослуховуєш', 'completion'), f.comp ? pct(f.comp) : '—']] } });
    ss.push({ t: 'list', label: say(L('Треки на зношування', 'Worn-out tracks'), L('Літанія', 'The litany'), L('Топ-5 треків', 'Top 5 tracks')), items: tt.map((r) => ({ id: r.id, ent: 'track' as const, name: d.tracks[r.id].n, sub: `${d.artists[d.tracks[r.id].a]} · ${num(r.ms / 60000)} ${L('хв', 'min')}`, v: num(r.plays) + '×', w: r.plays / tt[0].plays })) });
  }
  const h = byHour(idx); let peak = 0; h.forEach((v, k) => { if (v > h[peak]) peak = k; });
  const night = (h[0] + h[1] + h[2] + h[3] + h[4]) / (t.ms || 1);
  ss.push({ t: 'clock', label: say(L('Коли прокидається твоя музика', 'When your music wakes'), L('Твої години', 'Your hours'), L('Таймкод', 'Timecode')), value: peak, extra: [...h], caption: night > 0.15 ? L(`Пік о ${String(peak).padStart(2, '0')}:00, і ${pct(night)} музики після півночі. Привиди заздрять.`, `Peak at ${String(peak).padStart(2, '0')}:00, ${pct(night)} after midnight. Ghosts are jealous.`) : L(`Пік о ${String(peak).padStart(2, '0')}:00. Після півночі лише ${pct(night)}. Привиди скучають.`, `Peak at ${String(peak).padStart(2, '0')}:00. Only ${pct(night)} after midnight.`) });
  const ob = obsessions(idx, 1)[0];
  if (ob && ob.plays >= 4) ss.push({ t: 'big', ent: 'track', id: ob.tr, uri: d.tracks[ob.tr].uri, label: say(L('День, коли тебе накрило', 'The day it possessed you'), L('Одержимість', 'Possession'), L('Збій на плівці', 'Tape glitch')), value: ob.plays, unit: L('разів за один день', 'times in one day'), caption: L(`${fmtDay(ob.day)}. «${esc(d.tracks[ob.tr].n)}». Ми бачили. Ми мовчимо.`, `${fmtDay(ob.day)}. “${esc(d.tracks[ob.tr].n)}”. We saw. We stay silent.`), extra: { scene: 'eye' } });
  const newA: number[] = []; for (const i of idx) { const a = d.ar[i]; if (a >= 0 && S.artistFirst[a] === i) newA.push(a); }
  if (newA.length && style !== 'codex') { const topNew = newA.map((a) => [a, aa.ms[a]] as [number, number]).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([a]) => a);
    ss.push({ t: 'big', label: say(L('Викликані вперше', 'Summoned for the first time'), '', L('Нові на плівці', 'New on tape')), value: newA.length, unit: artistsLabel(newA.length), caption: topNew[0] !== undefined ? L(`Найсильніше з’явлення: ${esc(d.artists[topNew[0]])}.`, `Strongest apparition: ${esc(d.artists[topNew[0]])}.`) : '', extra: { scene: 'orbit', ids: topNew } }); }
  const bd = byDay(idx); let pd = -1, pm = 0; bd.forEach((v, k) => { if (v > pm) { pm = v; pd = k; } });
  if (pd >= 0) { const dayIdx = rangeIdx(pd, pd, 'music'); const dt = top(aggregate(dayIdx, 'track'), 'plays', 3);
    ss.push({ t: 'big', label: say(L('Найгучніша ніч', 'The loudest night'), L('День, що не скінчився', 'The day that never ended'), L('Найдовший запис', 'Longest recording')), value: Math.round(pm / 60000), unit: L(`хвилин за ${fmtDay(pd)}`, `minutes on ${fmtDay(pd)}`), caption: dt.length ? L('Того дня грало: ', 'That day: ') + dt.map((r) => '«' + esc(d.tracks[r.id].n) + '»').join(', ') : '', extra: { scene: 'graves', date: fmtDay(pd) } }); }
  const ruIn = top(aa, 'ms', 25).find((r) => isRu(d.artists[r.id]));
  if (ruIn && !(ta[0] && ruIn.id === ta[0].id)) ss.push({ t: 'siren', label: L('ТРИВОГА', 'ALERT'), caption: roast(d.artists[ruIn.id], 1), ent: 'artist', id: ruIn.id });
  if (d.extended && idx.length > 50) { let done = 0, fwd = 0; for (const i of idx) { const r = d.reasons[d.re[i]]; if (r === 'trackdone') done++; else if (r === 'fwdbtn') fwd++; } const other = idx.length - done - fwd; const tot2 = idx.length;
    ss.push({ t: 'big', label: say(L('Палець на «далі»', 'Finger on “next”'), L('Скільки ти не дослухав', 'What you never finished'), L('Перемотано', 'Fast-forwarded')), value: Math.round(fwd / tot2 * 100), unit: L('% треків ти перемкнув кнопкою «далі»', '% of tracks skipped with “next”'), caption: L(`Дослухав до кінця ${pct(done / tot2)}. Кожен вогник — твоє прослуховування.`, `Finished ${pct(done / tot2)}. Every light is one of your plays.`), extra: { scene: 'skips', share: [done / tot2, fwd / tot2, other / tot2], colors: ['#e6ded1', '#ff2a1c', '#5c5853'] } }); }
  const arch = archetypeFor(t.ms, night, ta[0] ? ta[0].ms / t.ms : 0, ob?.plays || 0, t.artists);
  ss.push({ t: 'arch', label: say(L('Твоя сутність', 'Your true form'), L('Твоє ім’я в літописі', 'Your name in the chronicle'), L('Діагноз', 'Diagnosis')), caption: arch[1], extra: arch });
  {
    const pf = new Map<number, number>(), cc = new Map<number, number>(); for (const i of idx) { pf.set(d.pf[i], (pf.get(d.pf[i]) || 0) + d.ms[i]); if (d.countries[d.cc[i]] !== 'ZZ') cc.set(d.cc[i], (cc.get(d.cc[i]) || 0) + 1); }
    const albums = top(aggregate(idx, 'album'), 'ms', 3);
    ss.push({ t: 'credits', label: L('Титри', 'Credits'), extra: {
      cast: ta.map((r) => d.artists[r.id]), ost: tt.map((r) => d.tracks[r.id].n + ' — ' + d.artists[d.tracks[r.id].a]),
      albums: albums.map((r) => d.albums[r.id].n), devices: [...pf.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => d.platforms[k]).filter((x) => x !== 'Невідомо'),
      places: [...cc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => d.countries[k]), mins, days: t.activeDays, artists: t.artists, tracks: t.tracks } });
  }
  ss.push({ t: 'sum', label: sc.label, items: [...ta.slice(0, 5).map((r) => ({ id: r.id, ent: 'artist' as const, name: d.artists[r.id], sub: '', v: '' })), ...tt.slice(0, 5).map((r) => ({ id: r.id, ent: 'track' as const, name: d.tracks[r.id].n, sub: '', v: '' }))], value: mins, extra: arch });
  for (const x of ss as any[]) x.k = x.t === 'big' ? ({ candles: 'minutes', eye: 'loop', orbit: 'fresh', graves: 'loud', skips: 'skips' } as any)[x.extra?.scene] || 'minutes' : x.t === 'one' ? (x.ent === 'artist' ? 'artist' : 'track') : x.t === 'list' ? (x.items?.[0]?.ent === 'artist' ? 'artists' : 'tracks') : x.t;
  return ss;
}
function archetypeFor(ms: number, night: number, topShare: number, loop: number, artists: number): [string, string, string] {
  if (night > 0.15) return ['☾', L('Нічний вампір', 'Night Vampire'), L('Живеш, коли всі сплять.', 'Alive while the world sleeps.')];
  if (topShare > 0.12) return ['♥', L('Відданий фанатик', 'The Devotee'), L('Одне ім’я понад усе.', 'One name above all.')];
  if (loop >= 15) return ['∞', L('Володар петлі', 'Lord of the Loop'), L('Повтор — твоя релігія.', 'Repeat is your religion.')];
  if (artists > 400) return ['⌖', L('Мисливець за звуком', 'Sound Hunter'), L('Завжди шукаєш нове.', 'Always hunting the new.')];
  return ['✦', L('Всеїдний', 'The Omnivore'), L('Трохи всього, завжди.', 'A bit of everything.')];
}

// ------------------------------------------------------------------ view
export const wrappedView = {
  html() {
    const sc = scopes(); const btn = (x: Scope) => `<button class="wpick" data-scope="${x.id}"><b>${esc(x.label)}</b><span>${L('Дивитись', 'Watch')} ▶</span></button>`;
    const frames = [L('Заставка', 'Title'), L('Хвилини', 'Minutes'), L('Артист №1', 'Artist #1'), L('Топ-5 артистів', 'Top 5 artists'), L('Трек №1', 'Track #1'), L('Топ-5 треків', 'Top 5 tracks'), L('Твої години', 'Your hours'), L('Петля дня', 'Loop of the day'), L('Нові імена', 'New names'), L('Найгучніший день', 'Loudest day'), L('Скіпи', 'Skips'), L('Сутність', 'True form'), L('Титри', 'Credits'), L('Картка', 'Card')];
    return `${head('XI', 'Wrapped', L('кіно про твою музику. Обери період, і воно запуститься на весь екран, як сторіс: 14 кадрів, у кожного своя анімація, грає справжня музика зі Spotify.', 'a film about your music. Pick a period and it plays full-screen like stories: 14 frames, each with its own animation, real music from Spotify.'))}
    <div class="wpicker">
      <section class="wrow rv"><div class="wrow-h"><h3>${L('Весь час', 'All time')}</h3><p>${L('«Політ». Безперервний проліт камери над дорогою з твоїх років: на кожному році стоять моноліти з головним артистом і треком, грає трек того року, лічильник хвилин крутиться.', '“The Flight”. One continuous camera flight over a road made of your years, with monoliths for each year’s artist and track.')}</p></div><div class="wrow-b">${sc.filter((x) => x.style === 'codex').map(btn).join('')}</div></section>
      <section class="wrow rv"><div class="wrow-h"><h3>${L('Рік', 'A year')}</h3><p>${L('«Сторіс». 14 кадрів, у кожного своя анімація і 3D-переходи, справжня музика.', '“Stories”. 14 frames, each with its own animation and 3D cuts, real music.')}</p></div><div class="wrow-b">${sc.filter((x) => x.style === 'poster').map(btn).join('')}</div></section>
      <section class="wrow rv"><div class="wrow-h"><h3>${L('Місяць', 'A month')}</h3><p>${L('«Робочий стіл». Ретро-комп’ютер: з дока відкриваються термінал, плеєр, Finder, календар і нотатки з твоїм місяцем, а небо темніє від ранку до ночі.', '“The Desktop”. A retro computer where terminal, player, Finder, calendar and notes open with your month.')}</p></div><div class="wrow-b">${sc.filter((x) => x.style === 'vhs').map(btn).join('')}</div></section>
    </div>
    <section class="wstrip rv"><h3>${L('Кадри фільму «Рік»', 'Frames of the Year film')}</h3><ol>${frames.map((f, k) => `<li><span>${String(k + 1).padStart(2, '0')}</span>${f}</li>`).join('')}</ol><p>${L('Кадр можна зберегти картинкою 1080×1920 для сторіс кнопкою ⤓. Кадри без даних (наприклад, скіпи в базовому архіві) пропускаються.', 'Save any frame as a 1080×1920 story image with ⤓. Frames without data (like skips in a basic archive) are skipped.')}</p></section>`;
  },
  mount(root: HTMLElement) {
    $$('[data-scope]', root).forEach((b) => b.onclick = () => { const sc = scopes().find((s) => s.id === b.dataset.scope)!; scope = sc; setSaver(() => { const ss = build(sc); const sum = ss.find((x) => x.t === 'sum'); if (sum) saveSlide(sum); }); if (sc.style === 'codex') openFlight(sc); else if (sc.style === 'vhs') openDesk(sc); else openStory(sc); });
  },
};

// ------------------------------------------------------------------ story player
let cur = 0, slides: Slide[] = [], scope: Scope, timer = 0, paused = false, startAt = 0, elapsed = 0;
const DURATION = 7500;
export function openStory(sc: Scope) {
  scope = sc; slides = build(sc); cur = 0;
  setTint(sc.style === 'poster' ? '#b00010' : sc.style === 'codex' ? '#5a4a6a' : '#3a1690');
  document.body.insertAdjacentHTML('beforeend', `<div class="story st-film mood-${sc.style === 'codex' ? 'all' : sc.style === 'vhs' ? 'month' : 'year'}" role="dialog" aria-modal="true" aria-label="Wrapped ${esc(sc.label)}">
    <div class="sbars">${slides.map(() => '<i><b></b></i>').join('')}</div>
    <div class="stop"><span class="mono">${esc(sc.label)} · Heavy Rotation</span><div class="sact"><button id="ssound" class="sbtn" aria-label="${L('Звук', 'Sound')}">♪</button><button id="ssave" class="sbtn" aria-label="${L('Зберегти картинку', 'Save image')}">⤓</button><button id="sclose" class="sbtn" aria-label="${L('Закрити', 'Close')}">✕</button></div></div>
    <div class="sstage" id="sstage"></div>
    <button class="szone l" aria-label="${L('Назад', 'Back')}"></button><button class="szone r" aria-label="${L('Далі', 'Next')}"></button>
    <div class="splayer" id="splayer"></div>
  </div>`);
  document.body.classList.add('modal-open', 'story-open');
  const st = $('.story');
  $('#sclose', st).onclick = closeStory;
  $('.szone.l', st).onclick = () => go(cur - 1); $('.szone.r', st).onclick = () => go(cur + 1);
  $('#ssave', st).onclick = () => saveSlide(slides[cur]);
  $('#ssound', st).onclick = () => { player.toggleMute(); $('#ssound', st).classList.toggle('off', player.muted); };
  const hold = (on: boolean) => { if (on) pause(); else resume(); };
  st.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('.szone')) { holdT = window.setTimeout(() => hold(true), 220); } });
  st.addEventListener('pointerup', () => { clearTimeout(holdT); if (paused) { hold(false); suppressClick = true; setTimeout(() => (suppressClick = false), 50); } });
  st.addEventListener('click', (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('keydown', keys);
  player.attach($('#splayer', st));
  go(0);
}
let holdT = 0, suppressClick = false;
function keys(e: KeyboardEvent) { if (!$('.story')) return; if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(cur + 1); } else if (e.key === 'ArrowLeft') go(cur - 1); else if (e.key === 'Escape') closeStory(); }
function closeStory() { setTint(document.documentElement.style.getPropertyValue('--acc') === '#ff3a2c' ? '#8c0610' : '#8c0610'); clearTimeout(timer); player.stop(); removeEventListener('keydown', keys); $('.story')?.remove(); document.body.classList.remove('modal-open', 'story-open'); }
function pause() { if (paused) return; paused = true; clearTimeout(timer); elapsed += performance.now() - startAt; $('.story')?.classList.add('paused'); }
function resume() { if (!paused) return; paused = false; startAt = performance.now(); $('.story')?.classList.remove('paused'); timer = window.setTimeout(() => go(cur + 1), Math.max(300, DURATION - elapsed)); }
function go(i: number) {
  if (i >= slides.length) { closeStory(); return; }
  if (i < 0) i = 0;
  const dir = i >= cur ? 1 : -1; const first = !$('#sstage .slw');
  if (!first && i === cur) return;
  cur = i; clearTimeout(timer); paused = false; elapsed = 0; startAt = performance.now();
  const st = $('.story'); if (!st) return;
  $$('.sbars i', st).forEach((b, k) => { b.className = k < cur ? 'done' : k === cur ? 'now' : ''; (b.firstElementChild as HTMLElement).style.animationDuration = DURATION + 'ms'; });
  const stage = $('#sstage', st); const s = slides[cur];
  const w = document.createElement('div'); w.className = 'slw f-' + (s as any).k; w.innerHTML = frameHTML(s, cur, scope.label, MOOD()); w.dataset.tc = '00:' + String(cur * 7).padStart(2, '0') + ':' + String((cur * 13) % 60).padStart(2, '0');
  if (s.bg) { w.style.setProperty('--sbg', s.bg); w.style.setProperty('--sfg', s.fg || ''); }
  const olds = $$('.slw', stage);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!olds.length || reduce) { olds.forEach((o) => o.remove()); stage.appendChild(w); }
  else {
    olds.forEach((o, k) => { if (k < olds.length - 1) o.remove(); });
    const old = olds[olds.length - 1];
    const kind = (ENTER_BY[MOOD()] || ENTER)[(s as any).k] || ENTER[(s as any).k] || 'cube'; const T = ({ cube: ['cube-out', 'cube-in'], zoom: ['z-out', 'z-in'], slice: ['sl-out', 'sl-in'], peel: ['pe-out', 'pe-in'], glitch: ['gl-out', 'gl-in'] } as any)[kind];
    old.classList.add(T[0], dir > 0 ? 'fwd' : 'back'); w.classList.add(T[1], dir > 0 ? 'fwd' : 'back');
    stage.appendChild(w);
    if (kind === 'peel') stage.insertBefore(w, old);
    const done = () => { old.remove(); w.classList.remove(T[1], 'fwd', 'back'); };
    w.addEventListener('animationend', (e) => { if (e.target === w) done(); }); setTimeout(() => { if (old.isConnected) done(); }, 1200);
  }
  st.style.setProperty('--sbg', s.bg || ''); st.style.setProperty('--sfg', s.fg || '');
  hydrateCovers(w); try { mountFrame(w, s); } catch (e) { console.error(e); }
  requestAnimationFrame(() => {
    w.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => countUp(el, +el.dataset.count!, (v) => num(v), 1600));
    w.querySelectorAll<HTMLElement>('.fitme').forEach((el) => fitText(el, 16));
    w.querySelectorAll<HTMLElement>('.bleed-me, .sl-siren .slabel').forEach((el) => bleed(el));
  });
  if (s.uri) player.play(s.uri); else if (cur === 0) player.stop();
  timer = window.setTimeout(() => go(cur + 1), DURATION);
}

// ------------------------------------------------------------------ PNG export (1080×1920)
async function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; setTimeout(() => res(null), 4000); });
}
async function artImage(ent: 'artist' | 'track', id: number): Promise<HTMLImageElement | null> {
  const d = S.d; let uri = ent === 'track' ? d.tracks[id].uri : '';
  if (ent === 'artist') { let bp = -1; for (let t = 0; t < d.tracks.length; t++) if (d.tracks[t].a === id && d.tracks[t].uri && S.trackPlays[t] > bp) { bp = S.trackPlays[t]; uri = d.tracks[t].uri; } }
  const url = uri ? await coverFor(uri) : null; if (url) { const im = await loadImg(url); if (im) return im; }
  const svg = sigil(nameOf(ent, id), 512).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 6) {
  const words = text.replace(/<[^>]+>/g, '').split(/\s+/); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { line = line + '…'; break; } } else line = t; }
  if (line) ctx.fillText(line, x, y); return y + lh;
}
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, start: number) { let px = start; ctx.font = font(px); while (ctx.measureText(text).width > max && px > 20) { px -= 4; ctx.font = font(px); } return px; }
async function saveSlide(s: Slide) {
  const W = 1080, H = 1920; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d')!;
  const st = scope.style;
  const bgc = st === 'poster' ? s.bg || '#d4111f' : st === 'codex' ? '#0b0807' : '#050505';
  const fg = st === 'poster' ? s.fg || '#050405' : st === 'codex' ? '#e9dcc0' : '#f1f1f1';
  const acc = st === 'codex' ? '#c9a45c' : st === 'vhs' ? '#ff1f1f' : fg;
  ctx.fillStyle = bgc; ctx.fillRect(0, 0, W, H);
  // texture
  if (st === 'vhs') { ctx.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1); }
  if (st === 'codex') { ctx.strokeStyle = 'rgba(201,164,92,.45)'; ctx.lineWidth = 3; ctx.strokeRect(50, 50, W - 100, H - 100); ctx.lineWidth = 1; ctx.strokeRect(68, 68, W - 136, H - 136); }
  if (st === 'poster') { ctx.globalAlpha = .12; ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(W * .85, H * .12, 300, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  const grain = () => { const id = ctx.getImageData(0, 0, W, H); const p = id.data; for (let k = 0; k < p.length; k += 4) { const g = (Math.random() - .5) * 18; p[k] += g; p[k + 1] += g; p[k + 2] += g; } ctx.putImageData(id, 0, 0); };
  ctx.fillStyle = fg; ctx.textBaseline = 'alphabetic';
  ctx.font = '700 30px "Plex Mono"'; ctx.fillText((scope.label + ' · HEAVY ROTATION').toUpperCase(), 90, 150);
  if (st === 'vhs') { ctx.fillStyle = '#ff1f1f'; ctx.beginPath(); ctx.arc(W - 200, 140, 12, 0, 7); ctx.fill(); ctx.fillStyle = fg; ctx.fillText('REC', W - 175, 150); }
  const label = s.label.toUpperCase(); const lf = (px: number) => `900 ${px}px "Sofia X"`;
  let y = 330;
  const drawLabel = () => { const px = fit(ctx, label, lf, W - 180, 76); ctx.fillStyle = acc; ctx.font = lf(px); ctx.fillText(label, 90, y); y += px + 40; ctx.fillStyle = fg; };
  const bigNum = async (v: number, unit: string) => { const txt = num(v); const px = fit(ctx, txt, (p) => `900 ${p}px "Sofia X"`, W - 180, 360); ctx.save(); ctx.translate(90, y + px * 1.1); ctx.scale(0.82, 1.38); ctx.font = `900 ${px}px "Sofia X"`; ctx.fillText(txt, 0, 0); ctx.restore(); y += px * 1.45 + 40; ctx.font = '500 56px "Sofia X"'; ctx.fillText(unit, 90, y); y += 100; };
  const caption = (txt?: string) => { if (!txt) return; ctx.font = '300 48px "Sofia X"'; y = wrapText(ctx, txt, 90, y, W - 180, 64); };
  if (s.t === 'intro') { y = 760; ctx.font = st === 'codex' ? '700 200px Triodion' : '400 150px "Sofia X"'; const px = fit(ctx, s.label, (p) => (st === 'codex' ? `700 ${p}px Triodion` : `400 ${p}px "Sofia X"`), W - 180, 200); ctx.fillText(s.label, 90, y); y += px + 60; caption(s.caption); }
  else if (s.t === 'big') { drawLabel(); await bigNum(s.value || 0, s.unit || ''); caption(s.caption); }
  else if (s.t === 'one' || s.t === 'siren') {
    if (s.t === 'siren') { ctx.fillStyle = '#d4111f'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; }
    drawLabel(); const im = await artImage(s.ent!, s.id!); const sz = 760; if (im) { ctx.drawImage(im, (W - sz) / 2, y, sz, sz); } y += sz + 90;
    const nm = nameOf(s.ent!, s.id!); const px = fit(ctx, nm, (p) => `700 ${p}px "Sofia X"`, W - 180, 110); ctx.font = `700 ${px}px "Sofia X"`; ctx.fillText(nm, 90, y); y += 80; caption(s.caption);
  } else if (s.t === 'list' || s.t === 'sum') {
    drawLabel();
    const items = s.t === 'list' ? s.items! : s.items!.filter((x) => x.ent === 'artist');
    if (s.t === 'sum') { ctx.font = '700 34px "Plex Mono"'; ctx.fillText(L('АРТИСТИ', 'ARTISTS'), 90, y); y += 70; }
    for (let k = 0; k < items.length; k++) {
      const it = items[k]; const im = s.t === 'list' ? await artImage(it.ent, it.id) : null;
      ctx.font = '700 64px "Sofia X"'; ctx.fillStyle = acc; ctx.fillText(String(k + 1), 90, y + 70); ctx.fillStyle = fg;
      if (im) ctx.drawImage(im, 170, y, 120, 120);
      const x0 = im ? 320 : 170; const px = fit(ctx, it.name, (p) => `700 ${p}px "Sofia X"`, W - x0 - 90, 56); ctx.font = `700 ${px}px "Sofia X"`; ctx.fillText(it.name, x0, y + (it.sub ? 52 : 78));
      if (it.sub) { ctx.font = '300 38px "Sofia X"'; ctx.fillText(it.sub, x0, y + 104); }
      y += s.t === 'list' ? 170 : 90;
    }
    if (s.t === 'sum') {
      y += 40; ctx.font = '700 34px "Plex Mono"'; ctx.fillText(L('ТРЕКИ', 'TRACKS'), 90, y); y += 70;
      for (const it of s.items!.filter((x) => x.ent === 'track')) { const px = fit(ctx, it.name, (p) => `500 ${p}px "Sofia X"`, W - 180, 52); ctx.font = `500 ${px}px "Sofia X"`; ctx.fillText(it.name, 90, y); y += 78; }
      y += 50; ctx.font = '700 34px "Plex Mono"'; ctx.fillText(L('ХВИЛИН', 'MINUTES'), 90, y); ctx.fillText(L('АРХЕТИП', 'ARCHETYPE'), 560, y); y += 110;
      ctx.font = '900 110px "Sofia X"'; ctx.fillText(num(s.value || 0), 90, y); const ap = fit(ctx, s.extra[1], (p) => `400 ${p}px "Sofia X"`, 430, 56); ctx.font = `400 ${ap}px "Sofia X"`; ctx.fillText(s.extra[1], 560, y - 20);
    }
  } else if (s.t === 'clock') {
    drawLabel(); const h: number[] = s.extra; const mx = Math.max(...h) || 1; const cx = W / 2, cy = y + 380;
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2 - Math.PI / 2; const r0 = 140, r1 = 140 + 240 * (h[k] / mx); ctx.strokeStyle = k === s.value ? acc : fg; ctx.globalAlpha = k === s.value ? 1 : .55; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.font = '900 90px "Sofia X"'; ctx.textAlign = 'center'; ctx.fillText(String(s.value).padStart(2, '0') + ':00', cx, cy + 32); ctx.textAlign = 'left'; y = cy + 480; caption(s.caption);
  } else if (s.t === 'arch') { drawLabel(); ctx.font = '200px serif'; ctx.fillText(s.extra[0], 90, y + 180); y += 300; const px = fit(ctx, s.extra[1], (p) => `400 ${p}px "Sofia X"`, W - 180, 100); ctx.font = `900 ${px}px "Sofia X"`; ctx.fillText(s.extra[1], 90, y); y += px + 50; caption(s.extra[2]); }
  ctx.font = '700 64px Triodion'; ctx.fillStyle = acc; ctx.fillText('Heavy Rotation', 90, H - 110);
  if (st !== 'poster') grain();
  const name = `heavy-rotation-${scope.id}-${cur + 1}.png`;
  let blob: Blob | null = null;
  try { blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); } catch { blob = null; }
  if (!blob) { toast(L('Не вдалося зберегти: браузер заблокував обкладинку. Вимкни обкладинки в налаштуваннях і спробуй ще.', 'Could not save: the browser blocked a cover. Turn covers off in settings and retry.'), 'bad'); return; }
  const file = new File([blob], name, { type: 'image/png' });
  if ((navigator as any).canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file], title: 'Heavy Rotation' }); return; } catch { /* cancelled → download */ } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
document.addEventListener('click', (e) => { if ((e.target as HTMLElement).id === 'sumsave') { e.stopPropagation(); saveSlide(slides[cur]); } }, true);
export { lang };
