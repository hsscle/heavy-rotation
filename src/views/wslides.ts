// Wrapped, frame by frame. Every frame has its own stock, palette and moving device.
import { L } from '../i18n';
import { esc } from '../fx';
import { nameOf, subOf } from '../data';
import { num } from '../fmt';
import { art } from '../ui';
import { glyph } from '../icons';
import { gsap } from '../motion';
import { glyphRain, ringsSVG, lightPlinko, specimen2, asciiFish, tokenCascade } from '../devices2';

type Any = any;
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const big = (v: number, cls = '') => `<div class="w-num ${cls}"><span data-count="${v}">0</span></div>`;
const kicker = (t: string) => `<div class="w-kick">${esc(t)}</div>`;
const facts = (arr: [string, string][]) => `<dl class="w-facts">${arr.map(([k, v], n) => `<div style="--k:${n}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

/** which transition carries us INTO each frame type */
export const ENTER_BY: Record<string, Record<string, string>> = {
  all: { intro: 'zoom', minutes: 'zoom', artist: 'peel', artists: 'zoom', track: 'peel', tracks: 'zoom', clock: 'zoom', loop: 'peel', fresh: 'zoom', loud: 'peel', skips: 'zoom', siren: 'zoom', arch: 'peel', credits: 'zoom', sum: 'peel' },
  month: { intro: 'slice', minutes: 'glitch', artist: 'slice', artists: 'glitch', track: 'slice', tracks: 'glitch', clock: 'slice', loop: 'glitch', fresh: 'slice', loud: 'glitch', skips: 'slice', siren: 'glitch', arch: 'slice', credits: 'glitch', sum: 'slice' },
};
export const ENTER: Record<string, string> = { intro: 'zoom', big: 'cube', one: 'slice', list: 'cube', clock: 'zoom', siren: 'slice', arch: 'cube', credits: 'zoom', sum: 'peel', loop: 'slice', fresh: 'cube', loud: 'peel', minutes: 'cube' };

export function frameHTML(s: Any, i: number, scopeLabel: string, mood = 'year'): string {
  const RINGS: Record<string, [string, string]> = { year: ['#111111', '#ff3fd2'], all: ['#e9e9ee', '#2f4bff'], month: ['#7ef2ff', '#b37bff'] };
  const RIB: Record<string, string[]> = { year: ['#1a2bff', '#7a12d6', '#d0127e', '#d3400f', '#16924a', '#0c7cc9'], all: ['#0b1240', '#121a5c', '#1b2780', '#2537a8', '#3a4fd0', '#5a6fff'], month: ['#12163a', '#2b3170', '#7ef2ff', '#b37bff', '#ffd36b', '#12163a'] };
  switch (s.k) {
    case 'intro': {
      let li = 0; const letters = scopeLabel.split(/\s+/).map((w) => `<span class="hx-w">${[...w].map((ch) => `<span class="hx-l" style="--i:${li++}">${esc(ch)}</span>`).join('')}</span>`).join('');
      return `<div class="wf wf-hex"><div class="hx-lens"></div><svg class="w-scrib" viewBox="0 0 400 700" aria-hidden="true"><path d="M30 520 C120 380 60 260 200 220 S 360 120 300 40 M60 640 C160 600 260 660 360 560"/></svg><div class="wf-in">${kicker(L('Heavy Rotation представляє', 'Heavy Rotation presents'))}<h2 class="hx-name">${letters}</h2><p class="w-cap">${esc(s.caption || '')}</p><span class="w-tap">${L('Торкайся праворуч, щоб гортати. Утримуй, щоб зупинити.', 'Tap right to advance. Hold to pause.')}</span></div></div>`;
    }
    case 'minutes': return `<div class="wf wf-blue"><canvas class="w-rain"></canvas><div class="w-moonbox"><span class="moon"></span></div><div class="wf-in">${kicker(s.label)}${big(s.value)}<div class="w-unit">${esc(s.unit)}</div><div class="w-tokens">${(s.extra.facts as [string, string][]).map(([k, v], n) => `<span class="tk tk${n % 5}" style="--k:${n}"><b>${esc(v)}</b> ${esc(k)}</span>`).join('')}</div></div></div>`;
    case 'artist': {
      const reps = [0, 1, 2, 3].map((k) => `<span class="fk-r" style="--k:${k}">${art('artist', s.id, 260)}</span>`).join('');
      const dots = Array.from({ length: 14 }, (_, k) => `<i style="left:${(k * 37) % 92 + 3}%;top:${(k * 53) % 70 + 6}%;background:${['#f5e100', '#ff5ec8', '#2f5bff', '#21d45a', '#fff'][k % 5]};--k:${k}"></i>`).join('');
      return `<div class="wf wf-fok"><div class="fk-dots">${dots}</div><div class="wf-in">${kicker(s.label)}<div class="fk-reps">${reps}</div><h3 class="fk-name">${esc(nameOf('artist', s.id))}</h3>${s.caption ? `<p class="w-cap">${s.caption}</p>` : ''}${facts(s.extra.stats)}${s.extra.best ? `<p class="w-best">${L('Найбільше', 'Most played')}: <b>«${esc(s.extra.best[0])}»</b> · ${s.extra.best[1]}×</p>` : ''}</div></div>`;
    }
    case 'artists': return `<div class="wf wf-paper"><canvas class="w-dots"></canvas><div class="wf-in">${kicker(s.label)}<div class="pp-ring">${s.items.map((it: Any, k: number) => `<span class="pp-c" style="--k:${k}">${art('artist', it.id, 150)}</span>`).join('')}</div><ol class="pp-list">${s.items.map((it: Any, k: number) => `<li style="--k:${k}"><span class="pp-n">${String(k + 1).padStart(2, '0')}</span><span class="pp-t"><b>${esc(it.name)}</b><i>${esc(it.sub)}</i></span><em>${esc(it.v)}</em></li>`).join('')}</ol></div></div>`;
    case 'track': return `<div class="wf wf-acid">${ringsSVG(i * 131 + 7, RINGS[mood] || RINGS.year)}<div class="wf-in">${kicker(s.label)}<div class="ac-disc"><div class="ac-spin">${art('track', s.id, 230)}</div></div><h3 class="ac-name">${esc(nameOf('track', s.id))}</h3><p class="ac-sub">${esc(subOf('track', s.id))}</p>${facts(s.extra.stats.slice(0, 4))}</div></div>`;
    case 'tracks': return `<div class="wf wf-type"><div class="wf-in">${kicker(s.label)}<div class="ty-stage"></div><ol class="ty-list">${s.items.map((it: Any, k: number) => `<li style="--k:${k}"><span class="ty-hl ty${k}">${esc(it.name)}</span><i>${esc(it.sub)}</i><em>${esc(it.v)}</em></li>`).join('')}</ol></div></div>`;
    case 'clock': {
      const h: number[] = s.extra; const mx = Math.max(1, ...h);
      const pet = h.map((v, k) => { const Lh = 30 + 150 * Math.sqrt(v / mx), w = 20; return `<g transform="rotate(${k * 15})"><path class="pet ${k === s.value ? 'pk' : ''} ${k < 5 || k >= 22 ? 'n' : ''}" d="M0,0 C${w},${-Lh * 0.32} ${w * 0.55},${-Lh * 0.86} 0,${-Lh} C${-w * 0.55},${-Lh * 0.86} ${-w},${-Lh * 0.32} 0,0Z"/></g>`; }).join('');
      return `<div class="wf wf-bloom"><div class="wf-in">${kicker(s.label)}<svg class="bloom wb" viewBox="-215 -215 430 560"><path class="stem" d="M0,340 C-30,250 26,160 -8,96 C-16,76 4,58 0,40"/>${pet}<circle r="40" class="core"/><text class="bh" y="6">${String(s.value).padStart(2, '0')}:00</text></svg><p class="w-cap">${esc(s.caption || '')}</p></div></div>`;
    }
    case 'loop': {
      const nm = nameOf('track', s.id); const rep = Array.from({ length: Math.min(40, s.value) }, () => nm).join(' · ');
      return `<div class="wf wf-loop"><svg class="lp-spiral" viewBox="-300 -300 600 600" aria-hidden="true"><defs><path id="spi${i}" d="${spiral()}"/></defs><text><textPath href="#spi${i}">${esc(rep)}</textPath></text></svg><div class="wf-in">${kicker(s.label)}${big(s.value, 'red')}<div class="w-unit">${esc(s.unit)}</div><p class="w-cap">${s.caption || ''}</p></div></div>`;
    }
    case 'fresh': {
      const C = RIB[mood] || RIB.year;
      return `<div class="wf wf-ribbon"><div class="rbw-stage"><div class="rbw-plane">${(s.extra.ids as number[]).map((a, k) => `<div class="rbw-m" style="--c:${C[k % C.length]}"><span>${String(k + 1).padStart(2, '0')}</span><b>${esc(nameOf('artist', a))}</b></div>`).join('')}</div></div><div class="wf-in top">${kicker(s.label)}${big(s.value)}<div class="w-unit">${esc(s.unit)}</div><p class="w-cap">${s.caption || ''}</p></div></div>`;
    }
    case 'loud': return `<div class="wf wf-sky"><div class="wf-in">${kicker(s.label)}${big(s.value)}<div class="w-unit">${esc(s.unit)}</div><p class="w-cap">${s.caption || ''}</p></div><div class="sky-sheet"><span>${esc(s.extra.date)}</span><b>${L('Відгортаємо цей день', 'Peeling back that day')}</b></div></div>`;
    case 'skips': return `<div class="wf wf-lamps"><canvas class="w-plinko"></canvas><div class="wf-in top">${kicker(s.label)}${big(s.value)}<div class="w-unit">${esc(s.unit)}</div><p class="w-cap">${s.caption || ''}</p></div></div>`;
    case 'siren': return `<div class="wf wf-siren"><div class="sr-bands"></div><div class="wf-in">${kicker('⚠ ' + s.label)}<div class="sr-art">${art('artist', s.id, 180)}</div><p class="w-cap big">${esc(s.caption || '')}</p></div></div>`;
    case 'arch': return `<div class="wf wf-spec"><div class="wf-in">${kicker(s.label)}<div class="sp w-sp"><canvas class="spcv"></canvas><span class="sp-tag"></span></div><h2 class="sp-name">${esc(s.extra[1])}</h2><p class="w-cap">${esc(s.extra[2])}</p></div></div>`;
    case 'credits': {
      const c = s.extra; const blk = (t: string, arr: string[]) => (arr.length ? `<div class="cb"><span>${t}</span>${arr.map((x) => `<b>${esc(x)}</b>`).join('')}</div>` : '');
      return `<div class="wf wf-credits"><div class="roll2">
        <div class="cb"><span class="tri">Heavy Rotation</span><span>${L('представляє', 'presents')}</span></div>
        <div class="cb"><b class="huge">${esc(scopeLabel)}</b></div>
        ${blk(L('У головних ролях', 'Starring'), c.cast)}${blk(L('Саундтрек', 'Soundtrack'), c.ost)}${blk(L('Альбоми', 'Albums'), c.albums)}
        ${blk(L('Знято на', 'Shot on'), c.devices)}${blk(L('Локації', 'Locations'), c.places)}
        <div class="cb"><span>${L('Хронометраж', 'Running time')}</span><b>${num(c.mins)} ${L('хвилин', 'minutes')}</b><b>${num(c.days)} ${L('знімальних днів', 'shooting days')}</b><b>${num(c.artists)} ${L('артистів у масовці', 'artists as extras')}</b></div>
        <div class="cb"><span>${L('Режисер, сценарист, головний слухач', 'Director, writer, lead listener')}</span><b class="huge">${L('Ти', 'You')}</b></div></div><canvas class="w-fish"></canvas></div>`;
    }
    case 'sum': {
      const it = s.items; const ar = it.filter((x: Any) => x.ent === 'artist'), tr = it.filter((x: Any) => x.ent === 'track');
      return `<div class="wf wf-print"><div class="pr-bars"><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="pr-reg r1"></span><span class="pr-reg r2"></span><span class="pr-reg r3"></span><span class="pr-reg r4"></span><div class="wf-in">
        <div class="pr-head"><span>Heavy Rotation</span><span>${esc(scopeLabel)}</span></div>
        <div class="pr-covers">${ar.slice(0, 3).map((x: Any, k: number) => `<span style="--k:${k}">${art('artist', x.id, 120)}</span>`).join('')}</div>
        <div class="pr-cols"><div><span>${L('Артисти', 'Artists')}</span><ol>${ar.map((x: Any) => `<li>${esc(x.name)}</li>`).join('')}</ol></div><div><span>${L('Треки', 'Tracks')}</span><ol>${tr.map((x: Any) => `<li>${esc(x.name)}</li>`).join('')}</ol></div></div>
        <div class="pr-foot"><div><span>${L('Хвилин', 'Minutes')}</span><b>${num(s.value || 0)}</b></div><div><span>${L('Сутність', 'True form')}</span><b>${esc(s.extra[1])}</b></div></div>
        <button class="rite" id="sumsave">${L('Зберегти картку для сторіс', 'Save story card')}</button></div></div>`;
    }
  }
  return '';
}
function spiral() { let d = ''; for (let k = 0; k <= 520; k++) { const a = k * 0.12, r = 18 + k * 0.52; d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); } return d; }

/** start the device of a frame once it is on stage */
export function mountFrame(w: HTMLElement, s: Any) {
  const q = <T extends Element = HTMLElement>(sel: string) => w.querySelector(sel) as T | null;
  const RMx = RM();
  switch (s.k) {
    case 'intro': if (!RMx) { gsap.fromTo(w.querySelectorAll('.hx-l'), { opacity: 0, yPercent: 110, rotateX: -90 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.7, stagger: 0.07, delay: 0.35, ease: 'back.out(1.7)' }); gsap.fromTo(q('.hx-lens'), { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'expo.out' }); const p = q<SVGPathElement>('.w-scrib path'); if (p) { const Lp = p.getTotalLength(); p.style.strokeDasharray = String(Lp); gsap.fromTo(p, { strokeDashoffset: Lp }, { strokeDashoffset: 0, duration: 1.4, delay: 0.8, ease: 'power2.inOut' }); } } break;
    case 'minutes': { const cv = q<HTMLCanvasElement>('.w-rain'), m = q('.moon'); if (cv && m) glyphRain(cv, () => { const a = m.getBoundingClientRect(), b = w.getBoundingClientRect(); return { x: a.left - b.left + 10, y: a.top - b.top + 30, word: '0123456789' }; }); break; }
    case 'artists': { const cv = q<HTMLCanvasElement>('.w-dots'); if (cv) dotsBG(cv); if (!RMx) { const cs = w.querySelectorAll<HTMLElement>('.pp-c'); const n = cs.length; const tl = gsap.timeline(); cs.forEach((c, k) => { const a = (k / n) * Math.PI * 2; tl.fromTo(c, { x: 0, y: 0, scale: 0.1, rotate: 0 }, { x: Math.cos(a) * 120, y: Math.sin(a) * 120, scale: 1, rotate: (k - 2) * 8, duration: 0.6, ease: 'back.out(1.5)' }, k * 0.08); }); tl.to(cs, { rotate: '+=180', duration: 0.6, ease: 'power2.inOut' }, '+=0.1').to(cs, { x: (k: number) => -130 + k * 66, y: -150, scale: 0.45, rotate: 0, duration: 0.7, ease: 'expo.inOut', stagger: 0.04 }).fromTo(w.querySelectorAll('.pp-list li'), { opacity: 0, x: -30 }, { opacity: 1, x: 0, stagger: 0.07, duration: 0.35 }, '-=0.4'); } break; }
    case 'tracks': { const st = q('.ty-stage'); const lst = q('.ty-list'); if (st && lst && !RMx) { lst.style.opacity = '0'; tokenCascade(st, s.items.map((x: Any) => x.name).join(' '), () => { gsap.to(lst, { opacity: 1, duration: 0.3 }); gsap.fromTo(lst.querySelectorAll('li'), { x: -40, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.1, duration: 0.4 }); }); } break; }
    case 'clock': { const stem = q<SVGPathElement>('.stem'); if (stem && !RMx) { const Ls = stem.getTotalLength(); stem.style.strokeDasharray = String(Ls); gsap.timeline().fromTo(stem, { strokeDashoffset: Ls }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }).from(w.querySelectorAll('.pet'), { scale: 0, transformOrigin: '50% 100%', duration: 0.8, ease: 'back.out(1.8)', stagger: { each: 0.03, from: 'random' } }, '-=0.1'); } break; }
    case 'fresh': { const pl = q('.rbw-plane'); if (pl && !RMx) gsap.fromTo(pl, { rotateX: 0, y: 0 }, { rotateX: 58, y: () => -(pl.scrollHeight - 200), duration: 7, ease: 'none' }); break; }
    case 'loud': { const sh = q('.sky-sheet'); if (sh && !RMx) gsap.to(sh, { rotate: -24, x: '-120%', y: '-40%', transformOrigin: '100% 100%', duration: 1.3, delay: 0.6, ease: 'power3.in' }); else if (sh) sh.remove(); break; }
    case 'skips': { const cv = q<HTMLCanvasElement>('.w-plinko'); if (cv) lightPlinko(cv, s.extra.share, s.extra.colors); break; }
    case 'arch': { const cv = q<HTMLCanvasElement>('.spcv'); if (cv) specimen2(cv, s.extra[0], [L('Сяйво', 'Glow'), L('Трекінг', 'Tracking'), L('Креслення', 'Blueprint'), 'ASCII', L('Лідар', 'Lidar')]); break; }
    case 'credits': { const cv = q<HTMLCanvasElement>('.w-fish'); if (cv) asciiFish(cv); break; }
  }
}
function dotsBG(cv: HTMLCanvasElement) {
  const dpr = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; const c = cv.getContext('2d')!; c.scale(dpr, dpr);
  const off = document.createElement('canvas'); const cols = 40, rows = Math.round(cols * h / w); off.width = cols; off.height = rows; const o = off.getContext('2d')!;
  o.font = `900 ${rows * 0.42}px "Sofia X", sans-serif`; o.textAlign = 'center'; o.fillText('TOP', cols / 2, rows * 0.55); o.fillText('05', cols / 2, rows * 0.95);
  const d = o.getImageData(0, 0, cols, rows).data; const s = w / cols;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = d[(y * cols + x) * 4 + 3] > 100; c.fillStyle = on ? 'rgba(0,0,0,.07)' : 'rgba(0,0,0,.025)'; c.beginPath(); c.arc(x * s + s / 2, y * s + s / 2, s * (on ? 0.38 : 0.12), 0, 6.283); c.fill(); }
}
export const _g = glyph;
