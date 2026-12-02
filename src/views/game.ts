import { L } from '../i18n';
import { esc, $, countUp } from '../fx';
import { S, rangeIdx, aggregate, top, nameOf, dateToDay, memo } from '../data';
import { num, dur, hydrateCovers } from '../fmt';
import { head, art, empty } from '../ui';
import { bg } from '../bg';
import { spell } from '../devices2';

const pool = () => memo('gamepool', () => top(aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), 'artist'), 'ms', 60));
const yearTops = () => memo('yeartops', () => S.years.map((y) => ({ y, tops: top(aggregate(rangeIdx(dateToDay(y, 0, 1), dateToDay(y, 11, 31), 'music'), 'artist'), 'ms', 5) })).filter((x) => x.tops.length >= 3));
let mode: 'hl' | 'year' = 'hl';
let score = 0; let left = -1, right = -1;
const best = () => +(localStorage.getItem('ss.best.' + mode) || 0);

export const gameView = {
  html() {
    if (pool().length < 6) return head('X', L('Гра', 'Game'), '') + empty(L('Замало артистів для гри. Послухай більше, повертайся.', 'Not enough artists to play. Listen more, come back.'));
    return `${head('X', L('Гра', 'Game'), L('наскільки добре ти знаєш себе?', 'how well do you know yourself?'))}
    <div class="seg big rv" role="tablist"><button class="${mode === 'hl' ? 'on' : ''}" data-mode="hl">${L('Кого більше?', 'Who’s more?')}</button>${yearTops().length >= 2 ? `<button class="${mode === 'year' ? 'on' : ''}" data-mode="year">${L('Вгадай рік', 'Guess the year')}</button>` : ''}</div>
    <div class="score mono rv"><span>${L('Рахунок', 'Score')} <b id="gs">0</b></span><span>${L('Рекорд', 'Best')} <b id="gb">${best()}</b></span></div>
    <div id="arena"></div>`;
  },
  mount(root: HTMLElement) {
    if (pool().length < 6) return;
    score = 0;
    root.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode as any; score = 0; root.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); $('#gb', root).textContent = String(best()); $('#gs', root).textContent = '0'; next(root); });
    next(root);
  },
};

function pickPair() {
  const p = pool(); let a = Math.floor(Math.random() * p.length), b = a;
  // closer ranks = harder as score grows
  const span = Math.max(3, 30 - score * 2);
  while (b === a || Math.abs(b - a) > span || p[a].ms === p[b].ms) b = Math.floor(Math.random() * p.length);
  return [a, b];
}
function next(root: HTMLElement) {
  const ar = $('#arena', root);
  if (mode === 'hl') {
    const p = pool(); [left, right] = pickPair();
    const card = (k: number, side: string) => `<button class="gcard" data-side="${side}">${art('artist', p[k].id, 160)}<b>${esc(nameOf('artist', p[k].id))}</b><span class="gval tall-s" data-v="${Math.round(p[k].ms / 60000)}">?</span><span class="mono ash">${L('хвилин за весь час', 'minutes, all time')}</span></button>`;
    ar.innerHTML = `<p class="gq lux">${L('Кого ти слухав більше?', 'Whom did you play more?')}</p><div class="gpair">${card(left, 'l')}<span class="vs frak">vs</span>${card(right, 'r')}</div>`;
    hydrateCovers(ar);
    ar.querySelectorAll<HTMLElement>('[data-side]').forEach((b) => b.onclick = () => { const r = b.getBoundingClientRect(); const ok = answer(root, b.dataset.side === 'l'); spell(r.left + r.width / 2, r.top + r.height * 0.4, ok); });
  } else {
    const yt = yearTops(); const pick = yt[Math.floor(Math.random() * yt.length)];
    const opts = new Set<number>([pick.y]); const ys = yt.map((x) => x.y); while (opts.size < Math.min(4, ys.length)) opts.add(ys[Math.floor(Math.random() * ys.length)]);
    ar.innerHTML = `<p class="gq lux">${L('Який це рік?', 'Which year is this?')}</p><ol class="gyear">${pick.tops.map((t, i) => `<li>${art('artist', t.id, 36)}<b>${esc(nameOf('artist', t.id))}</b><span class="mono ash">#${i + 1}</span></li>`).join('')}</ol><div class="gopts">${[...opts].sort().map((y) => `<button class="rite" data-y="${y}">${y}</button>`).join('')}</div>`;
    hydrateCovers(ar);
    ar.querySelectorAll<HTMLElement>('[data-y]').forEach((b) => b.onclick = () => { const ok = +b.dataset.y! === pick.y; { const r = b.getBoundingClientRect(); spell(r.left + r.width / 2, r.top + r.height / 2, ok); } b.classList.add(ok ? 'right' : 'wrong'); ar.querySelectorAll<HTMLElement>('[data-y]').forEach((x) => { x.setAttribute('disabled', ''); if (+x.dataset.y! === pick.y) x.classList.add('right'); }); verdict(root, ok); });
  }
}
function answer(root: HTMLElement, pickedLeft: boolean) {
  const p = pool(); const lv = p[left].ms, rv = p[right].ms; const ok = pickedLeft ? lv >= rv : rv >= lv;
  const ar = $('#arena', root);
  ar.querySelectorAll<HTMLElement>('.gval').forEach((el) => countUp(el, +el.dataset.v!, (v) => num(v), 700));
  ar.querySelectorAll<HTMLElement>('[data-side]').forEach((b) => { b.setAttribute('disabled', ''); const isL = b.dataset.side === 'l'; const win = isL ? lv >= rv : rv >= lv; b.classList.add(win ? 'right' : 'wrong'); });
  verdict(root, ok);
  return ok;
}
function verdict(root: HTMLElement, ok: boolean) {
  const ar = $('#arena', root);
  if (ok) { score++; bg.pulse = 1; }
  $('#gs', root).textContent = String(score);
  if (score > best()) { localStorage.setItem('ss.best.' + mode, String(score)); $('#gb', root).textContent = String(score); }
  const lines = ok ? [L('Знаєш себе.', 'You know yourself.'), L('Точно.', 'Spot on.'), L('Як по нотах.', 'Note-perfect.'), L('Пам’ять не підводить.', 'Memory intact.')] : [L('Ти сам себе не знаєш.', 'You don’t know yourself.'), L('Spotify пам’ятає краще за тебе.', 'Spotify remembers better than you.'), L('Мимо. Рахунок згорів.', 'Miss. Score burned.')];
  ar.insertAdjacentHTML('beforeend', `<div class="gverdict ${ok ? 'ok' : 'no'}"><b class="slav">${lines[Math.floor(Math.random() * lines.length)]}</b><button class="ghost" id="gnext"><span class="x">→</span>${ok ? L('Далі', 'Next') : L('Ще раз', 'Again')}</button></div>`);
  if (!ok) score = 0;
  ($('#gnext', root) as HTMLElement).onclick = () => { if (!ok) $('#gs', root).textContent = '0'; next(root); };
  ($('#gnext', root) as HTMLElement).focus();
}
export const _dur = dur;
