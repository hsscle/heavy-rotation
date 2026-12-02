// «Протокол» visual language: rotation log, the eye scan, HUD tags, hand-drawn scribble.
import { gsap } from './motion';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Rows of what you played, highlights jumping between words like a scanner. */
export function rotationLog(el: HTMLElement, words: string[], rows = 18) {
  let h = '';
  for (let r = 0; r < rows; r++) {
    const n = 6 + (r * 7) % 9; let line = '';
    for (let k = 0; k < n; k++) line += `<b>${words[(r * 3 + k * 5) % words.length].replace(/</g, '&lt;')}</b> ✱ `;
    h += `<p style="padding-left:${((Math.sin(r * 1.7) * 0.5 + 0.5) * 22).toFixed(1)}%">${line}</p>`;
  }
  el.innerHTML = h;
  const bs = [...el.querySelectorAll('b')]; const cls = ['h1', 'h2', 'h3', 'h4'];
  let t = 0;
  const tick = () => { bs.forEach((b) => (b.className = '')); for (let i = 0; i < 14; i++) { const b = bs[(Math.random() * bs.length) | 0]; if (b) b.className = cls[i < 3 ? (Math.random() * 4) | 0 : (Math.random() * 2) | 0]; } };
  tick();
  if (!reduce()) {
    t = window.setInterval(() => { if (!document.body.contains(el)) { clearInterval(t); return; } tick(); }, 140);
    gsap.fromTo(el.querySelectorAll('p'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'steps(12)', stagger: 0.05 });
  }
  return () => clearInterval(t);
}

/** An engraved eye re-printed as a dot matrix. */
export function drawEye(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d')!; g.scale(dpr, dpr);
  const W = r.width, o = document.createElement('canvas'); o.width = o.height = Math.round(W); const og = o.getContext('2d')!;
  og.fillStyle = '#000'; og.fillRect(0, 0, W, W); og.strokeStyle = '#fff'; og.lineWidth = W * 0.014;
  const cx = W / 2, cy = W / 2;
  const lid = () => { og.beginPath(); og.moveTo(W * 0.04, cy); og.quadraticCurveTo(cx, cy - W * 0.62, W * 0.96, cy); og.quadraticCurveTo(cx, cy + W * 0.62, W * 0.04, cy); };
  lid(); og.stroke(); og.save(); lid(); og.clip();
  const iris = W * 0.27; const grd = og.createRadialGradient(cx, cy, iris * 0.3, cx, cy, iris); grd.addColorStop(0, '#666'); grd.addColorStop(0.7, '#bbb'); grd.addColorStop(1, '#fff');
  og.fillStyle = grd; og.beginPath(); og.arc(cx, cy, iris, 0, 7); og.fill();
  og.strokeStyle = '#000'; og.lineWidth = W * 0.006;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; og.beginPath(); og.moveTo(cx + Math.cos(a) * iris * 0.38, cy + Math.sin(a) * iris * 0.38); og.lineTo(cx + Math.cos(a) * iris * 0.98, cy + Math.sin(a) * iris * 0.98); og.stroke(); }
  og.fillStyle = '#000'; og.beginPath(); og.arc(cx, cy, iris * 0.36, 0, 7); og.fill(); og.restore();
  for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.095; og.strokeStyle = '#fff'; og.lineWidth = W * 0.008; og.beginPath(); og.moveTo(W * t, cy - W * (0.29 - Math.abs(0.5 - t) * 0.5)); og.lineTo(W * (t - 0.02), cy - W * (0.36 - Math.abs(0.5 - t) * 0.5)); og.stroke(); }
  const d = og.getImageData(0, 0, o.width, o.height).data; const step = Math.max(5, W / 70);
  g.clearRect(0, 0, W, W);
  for (let y = step / 2; y < W; y += step) for (let x = step / 2; x < W; x += step) { const v = d[((y | 0) * o.width + (x | 0)) * 4] / 255; if (v < 0.06) continue; g.fillStyle = v > 0.55 ? '#e6ded1' : '#6a645d'; g.beginPath(); g.arc(x, y, step * 0.4 * (0.35 + v * 0.65), 0, 7); g.fill(); }
}

/** HUD tags that jump between points of interest; pupil box cycles words. */
export function scanEye(root: HTMLElement, words: string[]) {
  const POS = [[[30, 26, 40, 48], [62, 36, 30, 22]], [[20, 34, 26, 30], [36, 22, 28, 56]], [[6, 40, 20, 20], [33, 30, 34, 40]]];
  const h = [...root.querySelectorAll<HTMLElement>('.hud')]; const pb = root.querySelector<HTMLElement>('.pbox');
  let k = 0, q = 0;
  const move = () => h.forEach((el, i) => { const [x, y, w, hh] = POS[k % POS.length][i] || POS[0][0]; Object.assign(el.style, { left: x + '%', top: y + '%', width: w + '%', height: hh + '%' }); });
  move();
  if (reduce()) return () => {};
  const a = window.setInterval(() => { if (!document.body.contains(root)) { clearInterval(a); clearInterval(b); return; } k++; move(); }, 2400);
  const b = window.setInterval(() => { if (!pb || pb.dataset.hold) return; pb.textContent = words[++q % words.length]; gsap.fromTo(pb, { scale: 1.25 }, { scale: 1, duration: 0.35, ease: 'expo.out' }); }, 1100);
  return () => { clearInterval(a); clearInterval(b); };
}

/** Hand-drawn loop around a number. */
export function scribble(path: SVGPathElement | null, delay = 1.2) {
  if (!path) return; const L = path.getTotalLength();
  if (reduce()) return;
  gsap.fromTo(path, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', delay });
}
export const SCRIBBLE = '<svg class="scrib" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="M40 18 C120 -6 268 4 288 50 C304 92 210 118 120 112 C40 106 6 82 10 54 C14 28 60 14 120 12 C170 10 240 16 262 30"/></svg>';
export const REGS = '<div class="reg r1"><i></i></div><div class="reg r2"><i></i></div><div class="reg r3"><i></i></div><div class="reg r4"><i></i></div>';
export const EYE = (label: string, cap: [string, string]) => `<div class="spec"><canvas class="eyecv"></canvas><div class="eseg" aria-hidden="true"><i style="top:30%;height:7%"></i><i style="top:46%;height:4%;transition-delay:.05s"></i><i style="top:58%;height:9%;transition-delay:.1s"></i></div><div class="hud"><span>${label}</span></div><div class="hud r"><span>Петля · 41×</span></div><div class="pbox">HR</div><div class="cap3"><span>${cap[0]}</span><span>${cap[1]}</span></div></div>`;
