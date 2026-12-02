// Two films that are not stories at all.
//  ALL TIME  → «Політ»: one continuous camera flight over a road made of your years.
//  MONTH     → «Робочий стіл»: a retro desktop where apps open one after another.
import { L } from '../i18n';
import { esc, $ } from '../fx';
import { S, rangeIdx, aggregate, top, totals, nameOf, subOf, byDay, byHour, obsessions, fmtDay, dateToDay, dayToDate } from '../data';
import { num, pct, dur, hydrateCovers } from '../fmt';
import { art } from '../ui';
import { player } from '../player';
import { gsap } from '../motion';

type Sc = { id: string; label: string; from: number; to: number };
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let onSave: (() => void) | null = null;
export function setSaver(f: () => void) { onSave = f; }

function shell(cls: string, label: string, body: string) {
  document.body.insertAdjacentHTML('beforeend', `<div class="film2 ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${body}<div class="f2-top"><button class="f2b" data-x="pause" aria-label="${L('Пауза', 'Pause')}">❚❚</button><button class="f2b" data-x="sound" aria-label="${L('Звук', 'Sound')}">♪</button><button class="f2b" data-x="close" aria-label="${L('Закрити', 'Close')}">✕</button></div><div class="f2-player"></div></div>`);
  document.body.classList.add('modal-open', 'story-open');
  const el = $('.film2'); player.attach(el.querySelector('.f2-player') as HTMLElement);
  return el;
}
function closeFilm(tl?: gsap.core.Timeline) { tl?.kill(); player.stop(); $('.film2')?.remove(); document.body.classList.remove('modal-open', 'story-open'); removeEventListener('keydown', keyH); }
let keyH: (e: KeyboardEvent) => void = () => {};
function controls(el: HTMLElement, tl: gsap.core.Timeline, steps: number[]) {
  const pauseB = el.querySelector<HTMLElement>('[data-x="pause"]')!;
  const toggle = () => { tl.paused(!tl.paused()); pauseB.textContent = tl.paused() ? '▶' : '❚❚'; };
  el.querySelector<HTMLElement>('[data-x="close"]')!.onclick = () => closeFilm(tl);
  el.querySelector<HTMLElement>('[data-x="sound"]')!.onclick = (e) => { player.toggleMute(); (e.currentTarget as HTMLElement).classList.toggle('off', player.muted); };
  pauseB.onclick = toggle;
  const jump = (dir: number) => { const t = tl.time(); const nxt = dir > 0 ? steps.find((x) => x > t + 0.3) : [...steps].reverse().find((x) => x < t - 0.6); if (nxt !== undefined) tl.seek(nxt); };
  keyH = (e) => { if (e.key === 'Escape') closeFilm(tl); else if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight') jump(1); else if (e.key === 'ArrowLeft') jump(-1); };
  addEventListener('keydown', keyH);
  el.querySelector('.f2-next')?.addEventListener('click', () => jump(1)); el.querySelector('.f2-prev')?.addEventListener('click', () => jump(-1));
}

/* ─────────────────────────── ALL TIME · «Політ» ─────────────────────────── */
export function openFlight(sc: Sc) {
  const d = S.d; const years = S.years.filter((y) => dateToDay(y, 11, 31) >= sc.from && dateToDay(y, 0, 1) <= sc.to);
  const allIdx = rangeIdx(sc.from, sc.to, 'music'); const T = totals(allIdx);
  const Y = years.map((y) => { const idx = rangeIdx(Math.max(sc.from, dateToDay(y, 0, 1)), Math.min(sc.to, dateToDay(y, 11, 31)), 'music'); const t = totals(idx); const a = top(aggregate(idx, 'artist'), 'ms', 3); const tr = top(aggregate(idx, 'track'), 'plays', 1)[0]; let nw = 0; for (const i of idx) { const ar = d.ar[i]; if (ar >= 0 && S.artistFirst[ar] === i) nw++; } return { y, ms: t.ms, plays: t.plays, a, tr, nw }; }).filter((x) => x.ms > 0);
  if (!Y.length) return;
  const C = ['#0b1240', '#3b0a52', '#5a0a2a', '#0a3d2e', '#3d2a05', '#0a2d4d', '#2d0a4d'];
  const allTop = top(aggregate(allIdx, 'artist'), 'ms', 1)[0];
  const sec = Y.map((x, k) => `<section class="fl-year" style="--c:${C[k % C.length]}">
      <div class="fl-floor"><b class="fl-yr">${x.y}</b><span class="fl-lane"></span></div>
      <div class="fl-mono m1"><span class="fl-tag">${L('Голос року', 'Voice of the year')}</span>${x.a[0] ? art('artist', x.a[0].id, 170) + `<b>${esc(nameOf('artist', x.a[0].id))}</b><i>${dur(x.a[0].ms, true)}</i>` : ''}</div>
      <div class="fl-mono m2"><span class="fl-tag">${L('Трек року', 'Track of the year')}</span>${x.tr ? art('track', x.tr.id, 120) + `<b>${esc(nameOf('track', x.tr.id))}</b><i>${num(x.tr.plays)}×</i>` : ''}</div>
      <div class="fl-mono m3"><span class="fl-tag">${L('За рік', 'This year')}</span><b class="fl-big">${num(Math.round(x.ms / 60000))}</b><i>${L('хвилин', 'minutes')} · +${num(x.nw)} ${L('нових імен', 'new names')}</i></div>
    </section>`).join('');
  const el = shell('f-flight', L('Політ через твої роки', 'A flight through your years'), `
    <div class="fl-sky"></div>
    <div class="fl-stage"><div class="fl-plane"><div class="fl-track"><div class="fl-start"><span>Heavy Rotation</span><h2>${L('Весь час', 'All time')}</h2><p>${L('Пристебнись. Летимо через кожен твій рік.', 'Buckle up. We are flying through every year you have.')}</p></div>${sec}<div class="fl-end"></div></div></div></div>
    <div class="fl-hud"><div class="fl-odo"><span>${L('Хвилин за спиною', 'Minutes behind you')}</span><b id="flodo">0</b></div><div class="fl-now"><span>${L('Зараз пролітаємо', 'Now passing')}</span><b id="flyr">${Y[0].y}</b></div><div class="fl-bar"><i id="flbar"></i></div></div>
    <div class="fl-final"><span>Heavy Rotation · ${L('Весь час', 'All time')}</span><b class="fl-total">${num(Math.round(T.ms / 60000))}</b><p>${L('хвилин. Від', 'minutes. From')} ${fmtDay(sc.from)} ${L('до', 'to')} ${fmtDay(sc.to)}.</p><div class="fl-strip">${Y.map((x, k) => `<i style="flex:${x.ms};background:${C[k % C.length]}"><em>${x.y}</em></i>`).join('')}</div>${allTop ? `<p class="fl-one">${L('Хто був з тобою весь цей час', 'Who was with you all along')}: <b>${esc(nameOf('artist', allTop.id))}</b>, ${dur(allTop.ms)}.</p>` : ''}<div class="fl-acts"><button class="rite" id="flsave">${L('Зберегти картку', 'Save card')}</button><button class="ghost" data-x2="again">${L('Ще раз', 'Again')}</button></div></div>
    <button class="f2-prev" aria-label="${L('Назад', 'Back')}"></button><button class="f2-next" aria-label="${L('Далі', 'Next')}"></button>`);
  hydrateCovers(el);
  const plane = el.querySelector<HTMLElement>('.fl-plane')!; const track = el.querySelector<HTMLElement>('.fl-track')!; const secs = [...el.querySelectorAll<HTMLElement>('.fl-year')];
  const odo = el.querySelector('#flodo')!, yr = el.querySelector('#flyr')!, bar = el.querySelector<HTMLElement>('#flbar')!;
  const tl = gsap.timeline({ defaults: { ease: 'none' } }); const steps: number[] = [0];
  const yOf = (s: HTMLElement) => s.offsetTop; const startH = (el.querySelector('.fl-start') as HTMLElement).offsetHeight;
  gsap.set(plane, { rotateX: 0, y: 0, scale: 1 });
  // intro: the road lies flat, then tilts up into perspective (Shopify) and we start to move
  tl.to(plane, { rotateX: 62, scale: 1.05, duration: 2.2, ease: 'power3.inOut' }, 0.8);
  let acc = 0; let t = 3;
  secs.forEach((s, k) => {
    const x = Y[k]; const y0 = yOf(s) - 120; steps.push(t);
    tl.add(() => { yr.textContent = String(x.y); if (x.tr && x.tr.id >= 0) player.play(d.tracks[x.tr.id].uri); secs.forEach((q, j) => q.classList.toggle('on', j === k)); }, t);
    const o = { v: acc }; acc += x.ms / 60000;
    tl.to(track, { y: -y0, duration: 2.2, ease: 'power2.inOut' }, t).to(o, { v: acc, duration: 4.5, ease: 'power1.out', onUpdate: () => { odo.textContent = num(Math.round(o.v)); } }, t)
      .to(track, { y: -(y0 + s.offsetHeight * 0.55), duration: 4.2, ease: 'none' }, t + 2.2)
      .to(bar, { scaleX: (k + 1) / secs.length, duration: 1 }, t);
    t += 6.4;
  });
  steps.push(t);
  // outro: camera rises, the road lays flat again and becomes a strip
  tl.to(plane, { rotateX: 0, opacity: 0, duration: 1.6, ease: 'power3.in' }, t).add(() => { el.classList.add('done'); player.play(allTop ? (() => { let u = ''; for (let i = 0; i < d.tracks.length; i++) if (d.tracks[i].a === allTop.id && d.tracks[i].uri) { u = d.tracks[i].uri; break; } return u; })() : ''); }, t + 1.2)
    .fromTo(el.querySelector('.fl-final'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, t + 1.3)
    .fromTo(el.querySelectorAll('.fl-strip i'), { scaleY: 0 }, { scaleY: 1, stagger: 0.12, duration: 0.6, ease: 'back.out(2)' }, t + 1.8);
  if (RM()) tl.progress(1);
  controls(el, tl, steps);
  el.querySelector<HTMLElement>('[data-x2="again"]')!.onclick = () => { el.classList.remove('done'); tl.restart(); };
  el.querySelector<HTMLElement>('#flsave')!.onclick = () => onSave?.();
  void startH;
}

/* ─────────────────────────── MONTH · «Робочий стіл» ─────────────────────────── */
export function openDesk(sc: Sc) {
  const d = S.d; const idx = rangeIdx(sc.from, sc.to, 'music'); const t = totals(idx); if (!idx.length) return;
  const ta = top(aggregate(idx, 'artist'), 'ms', 6); const tt = top(aggregate(idx, 'track'), 'plays', 5); const tr = tt[0];
  const bd = byDay(idx); let pd = -1, pm = 0; bd.forEach((v, k) => { if (v > pm) { pm = v; pd = k; } });
  const h = byHour(idx); let pk = 0; h.forEach((v, k) => { if (v > h[pk]) pk = k; }); const night = (h[0] + h[1] + h[2] + h[3] + h[4]) / (t.ms || 1);
  const ob = obsessions(idx, 1)[0]; let sk = 0; for (const i of idx) if (d.fl[i] & 1) sk++;
  const first = dayToDate(sc.from); const dim = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate(); const lead = (first.getUTCDay() + 6) % 7;
  const mx = Math.max(1, ...bd.values());
  const cal = Array.from({ length: lead }, () => '<i class="e"></i>').join('') + Array.from({ length: dim }, (_, k) => { const day = sc.from + k; const v = bd.get(day) || 0; return `<i class="${day === pd ? 'pk' : ''}" style="--v:${(v / mx).toFixed(2)}"><b>${k + 1}</b></i>`; }).join('');
  const term = [`$ heavy --month "${sc.label}"`, `${L('хвилин', 'minutes')} ........ ${num(Math.round(t.ms / 60000))}`, `${L('прослуховувань', 'plays')} . ${num(t.plays)}`, `${L('артистів', 'artists')} ....... ${num(t.artists)}`, `${L('днів з музикою', 'days with music')}  ${t.activeDays}/${dim}`, `${L('пікова година', 'peak hour')} .. ${String(pk).padStart(2, '0')}:00`, `> ok`];
  const notes = [ob && ob.plays >= 3 ? L(`${fmtDay(ob.day)} «${nameOf('track', ob.tr)}» грав ${ob.plays} разів. Я все бачу.`, `${fmtDay(ob.day)} “${nameOf('track', ob.tr)}” played ${ob.plays} times. I see everything.`) : '', L(`Після півночі — ${pct(night)} музики.`, `${pct(night)} of the music after midnight.`), d.extended ? L(`Скіпнуто ${pct(sk / idx.length)} треків.`, `${pct(sk / idx.length)} of tracks skipped.`) : '', pd >= 0 ? L(`Найгучніший день: ${fmtDay(pd)}, ${dur(pm)}.`, `Loudest day: ${fmtDay(pd)}, ${dur(pm)}.`) : ''].filter(Boolean);
  const dock = ['term', 'play', 'find', 'cal', 'note', 'pics'];
  const icons: Record<string, string> = { term: '>_', play: '♫', find: '☰', cal: '31', note: '✎', pics: '▦' };
  const win = (id: string, title: string, body: string, x: number, y: number, w: number) => `<div class="dk-win" data-w="${id}" style="left:${x}%;top:${y}%;width:${w}%"><div class="dk-tb"><i></i><i></i><i></i><span>${title}</span></div><div class="dk-body">${body}</div></div>`;
  const el = shell('f-desk', L('Робочий стіл місяця', 'The month desktop'), `
    <div class="dk-sky"></div><div class="dk-hill"></div>
    <div class="dk-menu"><b>Heavy OS</b><span>${L('Файл', 'File')}</span><span>${L('Вигляд', 'View')}</span><span>${esc(sc.label)}</span><em id="dkclock">09:00</em></div>
    ${win('term', 'Terminal — heavy', `<pre id="dkterm"></pre>`, 6, 12, 50)}
    ${win('play', 'Heavy Player', tr ? `<div class="dk-pl">${art('track', tr.id, 140)}<div><b>${esc(nameOf('track', tr.id))}</b><i>${esc(subOf('track', tr.id))}</i><div class="dk-prog"><span></span></div><em>${num(tr.plays)} ${L('разів цього місяця', 'plays this month')}</em></div></div>` : '', 38, 30, 52)}
    ${win('find', `Finder — ${L('Артисти', 'Artists')}`, `<table class="dk-tab"><thead><tr><th>${L('Ім’я', 'Name')}</th><th>${L('Хвилини', 'Minutes')}</th></tr></thead><tbody>${ta.map((r, k) => `<tr style="--k:${k}"><td>${art('artist', r.id, 22)}${esc(nameOf('artist', r.id))}</td><td>${num(Math.round(r.ms / 60000))}</td></tr>`).join('')}</tbody></table>`, 10, 22, 56)}
    ${win('cal', L('Календар', 'Calendar'), `<div class="dk-cal">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((x) => `<u>${x}</u>`).join('')}${cal}</div>`, 30, 16, 60)}
    ${win('note', L('Нотатки', 'Notes'), `<div class="dk-note" id="dknote"></div>`, 14, 34, 52)}
    ${win('pics', L('Фото', 'Photos'), `<div class="dk-pics">${ta.slice(0, 4).map((r, k) => `<span style="--k:${k}">${art('artist', r.id, 120)}</span>`).join('')}</div>`, 34, 20, 54)}
    <div class="dk-end"><span>${esc(sc.label)}</span><b>${num(Math.round(t.ms / 60000))}</b><p>${L('хвилин музики за місяць', 'minutes of music this month')}${ta[0] ? ` · №1 ${esc(nameOf('artist', ta[0].id))}` : ''}</p><div class="fl-acts"><button class="rite" id="dksave">${L('Зберегти картку', 'Save card')}</button><button class="ghost" data-x2="again">${L('Ще раз', 'Again')}</button></div></div>
    <div class="dk-peel"></div>
    <div class="dk-dock">${dock.map((k) => `<span data-d="${k}">${icons[k]}</span>`).join('')}</div>
    <button class="f2-prev" aria-label="${L('Назад', 'Back')}"></button><button class="f2-next" aria-label="${L('Далі', 'Next')}"></button>`);
  hydrateCovers(el);
  const W = (id: string) => el.querySelector<HTMLElement>(`[data-w="${id}"]`)!; const D = (id: string) => el.querySelector<HTMLElement>(`[data-d="${id}"]`)!;
  const clock = el.querySelector('#dkclock')!; const sky = el.querySelector<HTMLElement>('.dk-sky')!;
  const tl = gsap.timeline(); const steps: number[] = [];
  // the window flies out of its dock icon and scales up (macOS open), then back into it
  const open = (id: string, at: number) => { const w = W(id), ic = D(id); steps.push(at); tl.add(() => { const a = ic.getBoundingClientRect(), b = w.getBoundingClientRect(); gsap.fromTo(w, { x: a.left - b.left - b.width / 2 + a.width / 2, y: a.top - b.top - b.height / 2, scale: 0.05, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }); ic.classList.add('on'); el.querySelectorAll('.dk-win').forEach((q) => q.classList.toggle('front', q === w)); }, at); };
  const shut = (id: string, at: number) => tl.add(() => { const w = W(id), ic = D(id); const a = ic.getBoundingClientRect(), b = w.getBoundingClientRect(); gsap.to(w, { x: a.left - b.left - b.width / 2 + a.width / 2, y: a.top - b.top - b.height / 2, scale: 0.05, opacity: 0, duration: 0.45, ease: 'power3.in' }); ic.classList.remove('on'); }, at);
  const type = (node: Element, lines: string[], at: number, cps = 38) => { const full = lines.join('\n'); const o = { n: 0 }; tl.to(o, { n: full.length, duration: full.length / cps, ease: 'none', onUpdate: () => { node.textContent = full.slice(0, Math.round(o.n)) + '▌'; } }, at); };
  const skyT = { h: 9 }; tl.to(skyT, { h: 23.5, duration: 40, ease: 'none', onUpdate: () => { const hh = Math.floor(skyT.h), mm = Math.floor((skyT.h % 1) * 60); clock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; sky.style.setProperty('--dusk', String(Math.min(1, Math.max(0, (skyT.h - 15) / 7)))); } }, 0);
  open('term', 0.6); type(el.querySelector('#dkterm')!, term, 1.2); shut('term', 6.4);
  open('play', 6.8); tl.add(() => { if (tr) player.play(d.tracks[tr.id].uri); }, 6.8).fromTo(el.querySelector('.dk-prog span'), { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' }, 7); shut('play', 12.4);
  open('find', 12.8); tl.fromTo(el.querySelectorAll('.dk-tab tbody tr'), { opacity: 0, x: -20 }, { opacity: 1, x: 0, stagger: 0.25, duration: 0.3 }, 13.4); shut('find', 18.4);
  open('cal', 18.8); tl.fromTo(el.querySelectorAll('.dk-cal i:not(.e)'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, stagger: 0.04, duration: 0.25 }, 19.3); shut('cal', 25);
  open('note', 25.4); type(el.querySelector('#dknote')!, notes, 26, 30); shut('note', 32.6);
  open('pics', 33); tl.fromTo(el.querySelectorAll('.dk-pics span'), { rotate: 0, y: 60, opacity: 0 }, { rotate: (k: number) => (k - 1.5) * 7, y: 0, opacity: 1, stagger: 0.2, duration: 0.6, ease: 'back.out(1.6)' }, 33.6); shut('pics', 38.4);
  // the wallpaper peels away like cloth and the night card is underneath
  steps.push(39); tl.fromTo(el.querySelector('.dk-peel'), { clipPath: 'polygon(100% 100%,100% 100%,100% 100%)', opacity: 1 }, { clipPath: 'polygon(-40% 140%,140% -40%,140% 140%)', duration: 1.4, ease: 'power2.inOut' }, 39)
    .to([sky, el.querySelector('.dk-hill'), el.querySelector('.dk-dock'), el.querySelector('.dk-menu')], { opacity: 0, duration: 0.4 }, 40.2)
    .to(el.querySelector('.dk-peel'), { opacity: 0, duration: 0.4 }, 40.4)
    .fromTo(el.querySelector('.dk-end'), { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'expo.out' }, 40.5);
  if (RM()) tl.progress(1);
  controls(el, tl, steps);
  el.querySelector<HTMLElement>('[data-x2="again"]')!.onclick = () => { gsap.set([sky, el.querySelector('.dk-hill'), el.querySelector('.dk-dock'), el.querySelector('.dk-menu')], { opacity: 1 }); gsap.set(el.querySelector('.dk-end'), { opacity: 0 }); tl.restart(); };
  el.querySelector<HTMLElement>('#dksave')!.onclick = () => onSave?.();
}
