// Signature devices: one per section. Each answers a piece of data, not decoration.
import { gsap, ScrollTrigger } from './motion';

const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive = (el: Element) => el.isConnected;

/* ───────── I · Drum: names on a cylinder, ticks like a slot reel, drag to spin ───────── */
export function drum(root: HTMLElement, onFront: (i: number) => void) {
  const ring = root.querySelector<HTMLElement>('.drum-ring'); if (!ring) return;
  const words = [...ring.children] as HTMLElement[]; const n = words.length; if (!n) return;
  const step = 360 / n;
  let R = 0, a = 0, v = 0, drag = false, moved = 0, lastY = 0, front = -1, idle = performance.now() + 1200;
  const layout = () => {
    const h = words[0].offsetHeight || 60;
    R = (h * 0.5) / Math.tan((step / 2) * Math.PI / 180) * 1.04;
    words.forEach((w, i) => w.style.transform = `rotateX(${-i * step}deg) translateZ(${R}px)`);
    root.style.setProperty('--R', R + 'px');
  };
  layout();
  const ro = new ResizeObserver(layout); ro.observe(root);
  const render = () => {
    ring.style.transform = `translateZ(${-R}px) rotateX(${a}deg)`;
    let best = 0, bd = 999;
    words.forEach((w, i) => {
      let rel = ((a - i * step) % 360 + 540) % 360 - 180;
      const c = Math.cos(rel * Math.PI / 180);
      w.style.opacity = c > 0 ? String(0.1 + 0.9 * c * c * c) : '0';
      w.style.visibility = c > -0.05 ? 'visible' : 'hidden';
      if (Math.abs(rel) < bd) { bd = Math.abs(rel); best = i; }
    });
    if (best !== front) { words[front]?.classList.remove('on'); front = best; words[best].classList.add('on'); onFront(best); }
  };
  let target: number | null = null;
  const tick = (t: number) => {
    if (!alive(root)) { ro.disconnect(); return; }
    if (!drag) {
      if (Math.abs(v) > 0.05) { a += v; v *= 0.93; idle = t; }
      else {
        v = 0;
        const snap = Math.round(a / step) * step;
        if (target === null) a += (snap - a) * 0.18;
        if (!RM() && t - idle > 2600) { target = snap + step; idle = t; }
      }
      if (target !== null) { a += (target - a) * 0.09; if (Math.abs(target - a) < 0.05) { a = target; target = null; } }
    }
    render();
    requestAnimationFrame(tick);
  };
  root.addEventListener('pointerdown', (e) => { drag = true; moved = 0; lastY = e.clientY; v = 0; target = null; root.setPointerCapture(e.pointerId); root.classList.add('grab'); });
  root.addEventListener('pointermove', (e) => { if (!drag) return; const dy = e.clientY - lastY; lastY = e.clientY; moved += Math.abs(dy); a -= dy * 0.32; v = -dy * 0.32; });
  const up = (e: PointerEvent) => { if (!drag) return; drag = false; idle = performance.now(); root.classList.remove('grab'); try { root.releasePointerCapture(e.pointerId); } catch {} };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('click', (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); target = (Math.round(a / step) + (e.key === 'ArrowDown' ? 1 : -1)) * step; idle = performance.now(); } });
  a = -step * 2.4; target = 0;
  requestAnimationFrame(tick);
}

/* ───────── II · Board: covers dealt onto a table; throw them around ───────── */
function rnd(seed: number) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function board(root: HTMLElement, seed: number) {
  const cards = [...root.querySelectorAll<HTMLElement>('.bcard')]; if (!cards.length) return;
  const r = rnd(seed); let z = cards.length + 2;
  const W = () => root.clientWidth, H = () => root.clientHeight;
  type P = { x: number; y: number; rot: number; vx: number; vy: number; el: HTMLElement };
  // loose grid, cells ordered by distance from centre: rank 1 lands in the middle, the tail at the edges
  const cols = W() < 600 ? 3 : 5, rowsN = Math.ceil(cards.length / cols) + (W() < 600 ? 1 : 0);
  const cells: [number, number][] = []; for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) cells.push([(cx + 0.5) / cols, (cy + 0.5) / rowsN]);
  cells.sort((p, q) => Math.hypot(p[0] - 0.5, (p[1] - 0.45) * 0.8) - Math.hypot(q[0] - 0.5, (q[1] - 0.45) * 0.8));
  const ps: P[] = cards.map((el, i) => {
    const w = el.offsetWidth, h = el.offsetHeight; const [cx, cy] = cells[i % cells.length];
    const x = Math.min(Math.max(0, cx * W() - w / 2 + (r() - 0.5) * W() / cols * 0.5), W() - w), y = Math.min(Math.max(0, cy * H() - h / 2 + (r() - 0.5) * H() / rowsN * 0.4), H() - h);
    el.style.zIndex = String(cards.length - i);
    return { x, y, rot: (r() - 0.5) * (i < 3 ? 8 : 18), vx: 0, vy: 0, el };
  });
  const put = (p: P) => p.el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.rot}deg)`;
  ps.forEach(put);
  if (!RM()) gsap.from(cards, { x: () => W() / 2 - 80, y: () => H() / 2 - 80, rotation: 0, scale: 0.5, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.05, from: 'start' }, clearProps: 'x,y,scale,rotation,opacity', onComplete: () => ps.forEach(put) });
  let cur: P | null = null, ox = 0, oy = 0, lx = 0, ly = 0, moved = 0;
  const clamp = (p: P) => { const mw = W() - p.el.offsetWidth, mh = H() - p.el.offsetHeight; if (p.x < 0) { p.x = 0; p.vx *= -0.5; } if (p.x > mw) { p.x = mw; p.vx *= -0.5; } if (p.y < 0) { p.y = 0; p.vy *= -0.5; } if (p.y > mh) { p.y = mh; p.vy *= -0.5; } };
  ps.forEach((p) => {
    p.el.addEventListener('pointerdown', (e) => { cur = p; moved = 0; ox = e.clientX - p.x; oy = e.clientY - p.y; lx = e.clientX; ly = e.clientY; p.vx = p.vy = 0; p.el.style.zIndex = String(++z); p.el.setPointerCapture(e.pointerId); p.el.classList.add('held'); });
    p.el.addEventListener('pointermove', (e) => { if (cur !== p) return; p.vx = e.clientX - lx; p.vy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(p.vx) + Math.abs(p.vy); p.x = e.clientX - ox; p.y = e.clientY - oy; p.rot += p.vx * 0.06; clamp(p); put(p); });
    const up = () => { if (cur !== p) return; cur = null; p.el.classList.remove('held'); fling(p); };
    p.el.addEventListener('pointerup', up); p.el.addEventListener('pointercancel', up);
    p.el.addEventListener('click', (e) => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); } }, true);
  });
  const fling = (p: P) => { const go = () => { if (!alive(root) || cur === p) return; p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; p.rot += p.vx * 0.05; clamp(p); put(p); if (Math.abs(p.vx) + Math.abs(p.vy) > 0.3) requestAnimationFrame(go); }; requestAnimationFrame(go); };
  const reflow = () => ps.forEach((p) => { clamp(p); put(p); });
  const ro = new ResizeObserver(() => { if (!alive(root)) return ro.disconnect(); reflow(); }); ro.observe(root);
  return { shuffle() { const rr = rnd(Date.now() % 9999); ps.forEach((p) => { p.vx = (rr() - 0.5) * 60; p.vy = (rr() - 0.5) * 60; fling(p); }); } };
}

/* ───────── III · LED scoreboard: each hour is a 4×4 cell of bulbs, lit by Bayer dither ───────── */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function ledboard(cv: HTMLCanvasElement, vals: number[], cols: number, rows: number, hover: (c: number, r: number, x: number, y: number) => void) {
  const ctx = cv.getContext('2d')!; const mx = Math.max(1, ...vals);
  const sorted = [...vals].sort((x, y) => y - x); const hot = sorted[Math.max(0, Math.floor(vals.length * 0.04))] || mx;
  const css = getComputedStyle(cv); const lit = css.getPropertyValue('--lit').trim() || '#ffae2b'; const red = css.getPropertyValue('--hot').trim() || '#e3101e';
  let sweep = RM() ? 1 : 0, hc = -1, hr = -1, t0 = performance.now();
  const draw = () => {
    const dpr = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows, s = Math.min(cw, ch) / 4.6, rad = s * 0.36;
    const edge = sweep * (cols + 3);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const v = vals[r * cols + c]; const on = c < edge ? Math.round((v / mx) * 16) : 0;
      const isHot = v >= hot && v > 0; const ox = c * cw + (cw - s * 4) / 2, oy = r * ch + (ch - s * 4) / 2;
      const scan = Math.abs(c - edge + 1.5) < 1.2 && sweep < 1;
      for (let k = 0; k < 16; k++) {
        const x = ox + (k % 4) * s + s / 2, y = oy + Math.floor(k / 4) * s + s / 2;
        const isOn = BAYER[k] < on;
        ctx.fillStyle = isOn ? (isHot ? red : lit) : scan ? 'rgba(255,255,255,.28)' : 'rgba(230,222,209,.07)';
        ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832); ctx.fill();
      }
      if (c === hc && r === hr) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(ox - 2.5, oy - 2.5, s * 4 + 5, s * 4 + 5); }
    }
  };
  const loop = (t: number) => { if (!alive(cv)) return; sweep = Math.min(1, (t - t0) / 1400); draw(); if (sweep < 1) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && sweep >= 1 && !RM()) { t0 = performance.now(); sweep = 0; requestAnimationFrame(loop); io.disconnect(); } }, { threshold: 0.4 });
  setTimeout(() => io.observe(cv), 1600);
  cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); const c = Math.floor((e.clientX - b.left) / b.width * cols), r = Math.floor((e.clientY - b.top) / b.height * rows); if (c === hc && r === hr) return; hc = c; hr = r; draw(); hover(c, r, (c + 0.5) / cols, r / rows); });
  cv.addEventListener('pointerleave', () => { hc = hr = -1; draw(); hover(-1, -1, 0, 0); });
  new ResizeObserver(() => alive(cv) && draw()).observe(cv);
}

/* ───────── III · Bloom: the day as 24 petals ───────── */
export function bloomSVG(h: number[], label: (k: number) => string) {
  const mx = Math.max(1, ...h); let peak = 0; h.forEach((v, k) => { if (v > h[peak]) peak = k; });
  const pet = h.map((v, k) => {
    const L = 26 + 150 * Math.sqrt(v / mx), w = 22; const night = k < 5 || k >= 22;
    return `<g transform="rotate(${k * 15})" class="pg" data-h="${k}"><path class="pet ${night ? 'n' : ''} ${k === peak ? 'pk' : ''}" d="M0,0 C${w},${-L * 0.32} ${w * 0.55},${-L * 0.86} 0,${-L} C${-w * 0.55},${-L * 0.86} ${-w},${-L * 0.32} 0,0Z"/><path class="hit" d="M0,0 L${-w},-190 L${w},-190Z"/></g>`;
  }).join('');
  const ticks = [0, 3, 6, 9, 12, 15, 18, 21].map((k) => { const a = (k * 15 - 90) * Math.PI / 180; return `<text x="${Math.cos(a) * 192}" y="${Math.sin(a) * 192 + 5}">${String(k).padStart(2, '0')}</text>`; }).join('');
  return `<svg class="bloom" viewBox="-215 -215 430 520" role="img" aria-label="${label(peak)}"><path class="stem" d="M0,300 C-26,230 22,150 -6,96 C-14,78 4,60 0,44"/><circle r="178" class="orbit"/>${pet}${ticks}<circle r="44" class="core"/><text class="bh" y="-2">${String(peak).padStart(2, '0')}:00</text><text class="bm" y="20">${label(peak)}</text></svg>`;
}
export function bloom(svg: SVGSVGElement, h: number[], label: (k: number) => string) {
  const gs = [...svg.querySelectorAll<SVGGElement>('.pg')]; const bh = svg.querySelector('.bh')!, bm = svg.querySelector('.bm')!;
  let peak = 0; h.forEach((v, k) => { if (v > h[peak]) peak = k; });
  const show = (k: number) => { bh.textContent = String(k).padStart(2, '0') + ':00'; bm.textContent = label(k); gs.forEach((g) => g.classList.toggle('on', +g.dataset.h! === k)); };
  gs.forEach((g) => { g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(+g.dataset.h!); }); g.addEventListener('click', () => show(+g.dataset.h!)); });
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(peak); });
}

/* ───────── IV · Runway: months come at you down a corridor as you scroll ───────── */
export function runway(sec: HTMLElement) {
  const world = sec.querySelector<HTMLElement>('.rw-world'); const fr = [...sec.querySelectorAll<HTMLElement>('.rw-f')]; if (!world || !fr.length) return;
  const GAP = 900; fr.forEach((f, i) => f.style.setProperty('--z', String(-i * GAP)));
  const meter = sec.querySelector<HTMLElement>('.rw-meter i');
  const set = (p: number) => {
    const z = p * (fr.length - 1) * GAP;
    world.style.transform = `translateZ(${z}px)`;
    fr.forEach((f, i) => { const dz = z - i * GAP; const o = dz > 250 ? Math.max(0, 1 - (dz - 250) / 300) : dz < -GAP * 3 ? 0 : 1 - Math.min(1, -dz / (GAP * 3)) * 0.85; f.style.opacity = o.toFixed(3); f.classList.toggle('near', Math.abs(dz) < GAP / 2); });
    if (meter) meter.style.transform = `scaleX(${p})`;
    sec.style.setProperty('--fz', (z % 120).toFixed(1) + 'px');
  };
  set(0);
  if (RM()) { sec.classList.add('flat'); return; }
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + Math.min(fr.length, 30) * innerHeight * 0.45, pin: true, pinSpacing: true, scrub: 0.6, invalidateOnRefresh: true, onUpdate: (st) => set(st.progress) });
  setTimeout(() => alive(sec) && ScrollTrigger.refresh(), 1300);
}

/* ───────── V · Plinko: plays fall through pegs; the bins are how tracks ended ───────── */
export function plinko(cv: HTMLCanvasElement, share: number[], colors: string[]) {
  const ctx = cv.getContext('2d')!; const B = share.length, ROWS = 11, N = 180;
  // deterministic outcomes: exactly the real proportions, shuffled
  const out: number[] = []; let acc = 0; share.forEach((s, b) => { const k = Math.round((acc + s) * N) - Math.round(acc * N); acc += s; for (let j = 0; j < k; j++) out.push(b); });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const fill = new Array(B).fill(0);
  type Ball = { b: number; path: number[]; t: number; x: number; y: number };
  const balls: Ball[] = []; let spawned = 0, last = 0, done = 0;
  const geom = () => { const w = cv.clientWidth, h = cv.clientHeight; const binW = w / B; const top = 24, pegH = h * 0.58; return { w, h, binW, top, pegH, rowH: pegH / ROWS }; };
  // a path of ROWS lateral offsets (in bin units) ending at the bin centre
  const pathTo = (b: number) => { let x = (B - 1) / 2; const p = [x]; for (let r = 1; r <= ROWS; r++) { const left = ROWS - r; const ok = [-0.5, 0.5].filter((st) => { const nx = x + st; return nx >= -0.01 && nx <= B - 0.99 && Math.abs(b - nx) <= left * 0.5 + 0.01; }); x = r === ROWS ? b : ok.length ? x + ok[Math.floor(Math.random() * ok.length)] : x + Math.sign(b - x) * 0.5; p.push(x); } return p; };
  const draw = (t: number) => {
    if (!alive(cv)) return;
    const dpr = Math.min(2, devicePixelRatio || 1); const g = geom();
    if (cv.width !== Math.round(g.w * dpr)) { cv.width = Math.round(g.w * dpr); cv.height = Math.round(g.h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, g.w, g.h);
    // pegs
    ctx.fillStyle = 'rgba(230,222,209,.35)';
    for (let r = 1; r <= ROWS; r++) { const off = r % 2 ? 0.25 : 0.5; for (let c = 0; c < B * 2; c++) { const x = (c * 0.5 + off) * g.binW; if (x < 4 || x > g.w - 4) continue; ctx.beginPath(); ctx.arc(x, g.top + r * g.rowH - g.rowH / 2, 2, 0, 6.28); ctx.fill(); } }
    // bin walls
    ctx.strokeStyle = 'rgba(230,222,209,.18)'; ctx.lineWidth = 1;
    for (let b = 1; b < B; b++) { ctx.beginPath(); ctx.moveTo(b * g.binW, g.top + g.pegH + 6); ctx.lineTo(b * g.binW, g.h); ctx.stroke(); }
    // stacks
    const rad = Math.max(2.5, Math.min(6, g.binW / 14)); const perRow = Math.max(1, Math.floor((g.binW - 8) / (rad * 2.2)));
    fill.forEach((n, b) => { ctx.fillStyle = colors[b]; for (let k = 0; k < n; k++) { const cx = b * g.binW + 4 + rad + (k % perRow) * rad * 2.2 + ((Math.floor(k / perRow) % 2) * rad * 0.6); const cy = g.h - rad - 2 - Math.floor(k / perRow) * rad * 1.9; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.28); ctx.fill(); } });
    // spawn
    if (spawned < out.length && t - last > (RM() ? 0 : 38)) { const b = out[spawned++]; balls.push({ b, path: pathTo(b), t: 0, x: 0, y: 0 }); last = t; }
    for (let i = balls.length - 1; i >= 0; i--) {
      const o = balls[i]; o.t += RM() ? 99 : 0.22; const seg = Math.min(ROWS, Math.floor(o.t)), f = o.t - seg;
      if (o.t >= ROWS + 1.4) { fill[o.b]++; balls.splice(i, 1); done++; continue; }
      const xa = o.path[seg], xb = o.path[Math.min(ROWS, seg + 1)];
      const lx = xa + (xb - xa) * f; const bounce = Math.sin(f * Math.PI) * g.rowH * 0.25;
      o.x = (lx + 0.5) * g.binW; o.y = Math.min(g.h - 10, g.top + Math.min(o.t, ROWS + 1.4) * g.rowH - bounce);
      ctx.fillStyle = colors[o.b]; ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, 6.28); ctx.fill();
    }
    if (done < out.length) requestAnimationFrame(draw); else idleDraw();
  };
  const idleDraw = () => {}; // final state stays on canvas
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); requestAnimationFrame(draw); } }, { threshold: 0.3 }); io.observe(cv);
  new ResizeObserver(() => { if (alive(cv) && done >= out.length) { done = 0; spawned = out.length; requestAnimationFrame(draw); } }).observe(cv);
}

/* ───────── VI · Tesseract: a 4D cube turning slowly; drag to tumble it ───────── */
export function tesseract(cv: HTMLCanvasElement) {
  const ctx = cv.getContext('2d')!; const V: number[][] = []; for (let i = 0; i < 16; i++) V.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const E: [number, number][] = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) E.push([i, j]); }
  const col = getComputedStyle(cv).getPropertyValue('--c').trim() || '#e6ded1';
  let a = 0.4, b = 0.2, va = 0.006, vb = 0.004, drag = false, lx = 0, ly = 0;
  const rot = (p: number[], i: number, j: number, t: number) => { const c = Math.cos(t), s = Math.sin(t); const x = p[i], y = p[j]; p[i] = x * c - y * s; p[j] = x * s + y * c; };
  const frame = () => {
    if (!alive(cv)) return;
    const dpr = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    if (!drag && !RM()) { a += va; b += vb; va += (0.006 - va) * 0.02; vb += (0.004 - vb) * 0.02; }
    const sc = Math.min(w, h) * 0.27;
    const P = V.map((v) => { const p = [...v]; rot(p, 0, 3, a); rot(p, 1, 2, b); rot(p, 0, 2, a * 0.5); const k = 2.4 / (3 - p[3]); const q = [p[0] * k, p[1] * k, p[2] * k]; const k2 = 3.2 / (4.2 - q[2]); return [w / 2 + q[0] * k2 * sc, h / 2 + q[1] * k2 * sc, p[3]]; });
    ctx.lineWidth = 1;
    for (const [i, j] of E) { const d = (P[i][2] + P[j][2]) / 2; ctx.strokeStyle = d > 0 ? col : 'rgba(230,222,209,.28)'; ctx.globalAlpha = d > 0 ? 0.95 : 0.6; ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke(); }
    ctx.globalAlpha = 1;
    P.forEach((p) => { ctx.fillStyle = p[2] > 0 ? col : '#5a5650'; ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
    requestAnimationFrame(frame);
  };
  cv.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; va = (e.clientX - lx) * 0.004; vb = (e.clientY - ly) * 0.004; a += va; b += vb; lx = e.clientX; ly = e.clientY; });
  cv.addEventListener('pointerup', () => drag = false); cv.addEventListener('pointercancel', () => drag = false);
  requestAnimationFrame(frame);
}

/* ───────── VII · Detector: the question gets scanned, every understood token gets a box ───────── */
export function detect(text: string, artists: string[], L: (u: string, e: string) => string) {
  const low = text.toLowerCase(); const marks: { a: number; b: number; tag: string }[] = [];
  const add = (a: number, b: number, tag: string) => { if (a < 0 || marks.some((m) => a < m.b && b > m.a)) return; marks.push({ a, b, tag }); };
  // artists: longest names first
  const cand = artists.filter((n) => n.length >= 3 && low.includes(n.toLowerCase())).sort((p, q) => q.length - p.length).slice(0, 3);
  for (const n of cand) { const a = low.indexOf(n.toLowerCase()); add(a, a + n.length, L('артист', 'artist')); }
  const rules: [RegExp, string][] = [
    [/\b(19|20)\d{2}\b/g, L('рік', 'year')],
    [/(січ|лют|берез|квіт|трав|черв|лип|серп|верес|жовт|листоп|груд|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[\p{L}]*/giu, L('місяць', 'month')],
    [/(вночі|ночі|вранці|зранку|ввечері|вдень|at night|morning|evening|night)/giu, L('час доби', 'time of day')],
    [/(понеділ|вівтор|серед|четвер|п.ятниц|субот|неділ|monday|tuesday|wednesday|thursday|friday|saturday|sunday)[\p{L}]*/giu, L('день', 'day')],
    [/(топ\s*\d*|top\s*\d*|найбільше|most)/giu, L('рейтинг', 'ranking')],
    [/(трек[\p{L}]*|пісн[\p{L}]*|артист[\p{L}]*|альбом[\p{L}]*|скіп[\p{L}]*|tracks?|songs?|artists?|albums?|skips?)/giu, L('що рахуємо', 'measure')],
    [/(скільки|коли|вперше|востаннє|о котрій|how much|when|first|last|what time)/giu, L('питання', 'question')],
    [/\b\d{1,2}\b/g, L('число', 'number')],
  ];
  for (const [re, tag] of rules) { let m: RegExpExecArray | null; re.lastIndex = 0; while ((m = re.exec(text))) add(m.index, m.index + m[0].trim().length, tag); }
  marks.sort((p, q) => p.a - q.a);
  let out = '', k = 0; const e = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
  marks.forEach((m, i) => { out += e(text.slice(k, m.a)) + `<span class="det" style="--i:${i}"><span class="dl">${e(m.tag)}</span>${e(text.slice(m.a, m.b))}</span>`; k = m.b; });
  return { html: out + e(text.slice(k)), n: marks.length };
}

/* ───────── VIII · Genie: a panel pours out of (or back into) a point, macOS-style ───────── */
export function genie(el: HTMLElement, from: HTMLElement, open = true) {
  if (RM()) return Promise.resolve();
  const a = from.getBoundingClientRect(), b = el.getBoundingClientRect();
  const ox = ((a.left + a.width / 2 - b.left) / b.width) * 100;
  const st = { p: open ? 0 : 1 };
  el.style.transformOrigin = `${ox}% 0%`;
  return new Promise<void>((res) => gsap.to(st, { p: open ? 1 : 0, duration: open ? 0.75 : 0.45, ease: open ? 'expo.out' : 'power3.in', onUpdate: () => {
    const p = st.p; const pinch = 1 - p; // bottom narrows more than top: the genie funnel
    el.style.clipPath = `polygon(${ox * pinch}% 0, ${100 - (100 - ox) * pinch}% 0, ${100 - (100 - ox) * Math.min(1, pinch * 1.4)}% ${100 * p}%, ${ox * Math.min(1, pinch * 1.4)}% ${100 * p}%)`;
    el.style.transform = `scaleY(${0.25 + 0.75 * p})`; el.style.opacity = String(Math.min(1, p * 2.2));
  }, onComplete: () => { if (open) { el.style.clipPath = ''; el.style.transform = ''; el.style.opacity = ''; } res(); } }));
}

/* ───────── IX · Specimen: one symbol through scan, lidar, blueprint and skeleton passes ───────── */
export function specimen(cv: HTMLCanvasElement, glyphTxt: string, labels: string[]) {
  const ctx = cv.getContext('2d')!; const S = 220; const off = document.createElement('canvas'); off.width = off.height = S; const o = off.getContext('2d')!;
  o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = `${S * 0.78}px "Triodion", "Bona Nova", serif`; o.fillText(glyphTxt, S / 2, S / 2 + S * 0.04);
  const px = o.getImageData(0, 0, S, S).data; const on = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && px[(y * S + x) * 4 + 3] > 120;
  const pts: [number, number][] = [], edge: [number, number][] = [];
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (on(x, y)) { pts.push([x, y]); if (!on(x - 2, y) || !on(x + 2, y) || !on(x, y - 2) || !on(x, y + 2)) edge.push([x, y]); }
  if (!pts.length) return;
  let x0 = S, y0 = S, x1 = 0, y1 = 0; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  // skeleton joints: farthest-point sampling over the shape
  const J: [number, number][] = [pts[Math.floor(pts.length / 2)]]; while (J.length < 9) { let best = pts[0], bd = -1; for (let k = 0; k < pts.length; k += 3) { const p = pts[k]; const d = Math.min(...J.map((j) => Math.hypot(j[0] - p[0], j[1] - p[1]))); if (d > bd) { bd = d; best = p; } } J.push(best); }
  const lab = cv.parentElement?.querySelector<HTMLElement>('.sp-tag'); const col = getComputedStyle(cv).getPropertyValue('--c').trim() || '#e6ded1';
  const t0 = performance.now(); let lastMode = -1;
  const frame = (t: number) => {
    if (!alive(cv)) return;
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const k = Math.min(w, h) * 0.66 / Math.max(1, x1 - x0, y1 - y0), ox = w / 2 - (x0 + x1) / 2 * k, oy = h / 2 - (y0 + y1) / 2 * k; const X = (x: number) => ox + x * k, Y = (y: number) => oy + y * k;
    const el = (t - t0) / 1000; const mode = RM() ? 2 : Math.floor(el / 2.8) % 4; const ph = (el % 2.8) / 2.8;
    if (mode !== lastMode) { lastMode = mode; if (lab) lab.textContent = labels[mode]; }
    ctx.strokeStyle = col; ctx.fillStyle = col;
    if (mode === 0) { // scan lines with a travelling beam
      const beam = y0 + (y1 - y0) * ph;
      for (let y = y0; y <= y1; y += 4) { ctx.globalAlpha = Math.abs(y - beam) < 6 ? 1 : 0.35; let run = -1; for (let x = 0; x <= S; x += 2) { const v = on(x, y); if (v && run < 0) run = x; if (!v && run >= 0) { ctx.fillRect(X(run), Y(y), (x - run) * k, Math.max(1, k * 1.2)); run = -1; } } }
      ctx.globalAlpha = 1; ctx.fillStyle = '#ff2a1c'; ctx.fillRect(X(x0 - 10), Y(beam), (x1 - x0 + 20) * k, 1.5);
    } else if (mode === 1) { // lidar: sparse points sweeping in
      const n = Math.floor(pts.length * Math.min(1, ph * 1.6)); for (let i = 0; i < n; i += 2) { const p = pts[(i * 7919) % pts.length]; const j = Math.sin(i + el * 3) * 0.6; ctx.globalAlpha = 0.4 + ((i * 13) % 7) / 10; ctx.fillRect(X(p[0] + j) - 0.8, Y(p[1]) - 0.8, 1.6, 1.6); }
      ctx.globalAlpha = 1;
    } else if (mode === 2) { // blueprint: grid, outline, dimensions
      ctx.globalAlpha = 0.12; ctx.lineWidth = 1; for (let g = 0; g <= S; g += 20) { ctx.beginPath(); ctx.moveTo(X(g), Y(0)); ctx.lineTo(X(g), Y(S)); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(S), Y(g)); ctx.stroke(); }
      ctx.globalAlpha = 0.9; for (const [x, y] of edge) ctx.fillRect(X(x), Y(y), 1.2, 1.2);
      ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(x0), Y(y1 + 12)); ctx.lineTo(X(x1), Y(y1 + 12)); ctx.moveTo(X(x1 + 12), Y(y0)); ctx.lineTo(X(x1 + 12), Y(y1)); ctx.stroke();
      ctx.font = '500 11px "Sofia X", sans-serif'; ctx.fillText(`W ${x1 - x0}`, X((x0 + x1) / 2) - 12, Y(y1 + 26)); ctx.fillText(`H ${y1 - y0}`, X(x1 + 18), Y((y0 + y1) / 2));
    } else { // skeleton
      ctx.globalAlpha = 0.18; for (let i = 0; i < pts.length; i += 6) ctx.fillRect(X(pts[i][0]), Y(pts[i][1]), 1, 1);
      ctx.globalAlpha = 1; ctx.lineWidth = 1.2; const m = Math.min(J.length, 2 + Math.floor(ph * 10));
      for (let i = 1; i < m; i++) { let bj = 0, bd = 1e9; for (let q = 0; q < i; q++) { const d = Math.hypot(J[q][0] - J[i][0], J[q][1] - J[i][1]); if (d < bd) { bd = d; bj = q; } } ctx.beginPath(); ctx.moveTo(X(J[bj][0]), Y(J[bj][1])); ctx.lineTo(X(J[i][0]), Y(J[i][1])); ctx.stroke(); }
      for (let i = 0; i < m; i++) { ctx.beginPath(); ctx.arc(X(J[i][0]), Y(J[i][1]), 3.5, 0, 6.28); ctx.fillStyle = i === 0 ? '#ff2a1c' : col; ctx.fill(); }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ───────── X · Pixel VFX: stepped sprite bursts on a hard pixel grid ───────── */
export function pixelBurst(x: number, y: number, ok: boolean) {
  if (RM()) return;
  const cv = document.createElement('canvas'); const W = 260; cv.width = cv.height = W; cv.className = 'pxfx';
  cv.style.cssText = `position:fixed;left:${x - W / 2}px;top:${y - W / 2}px;width:${W}px;height:${W}px;pointer-events:none;z-index:90;image-rendering:pixelated`;
  document.body.appendChild(cv); const c = cv.getContext('2d')!; const P = 8; const N = ok ? 26 : 18;
  const parts = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 + Math.random() * 0.3; const sp = ok ? 3 + Math.random() * 2 : 1 + Math.random() * 2; return { a, sp, vy: ok ? 0 : -2 - Math.random() * 2, vx: Math.cos(a) * sp }; });
  let f = 0; const frames = 12;
  const step = () => {
    c.clearRect(0, 0, W, W); const cx = W / 2, cy = W / 2;
    if (ok) { const r = (f + 1) * 9; c.fillStyle = f < 3 ? '#fff' : '#e6ded1'; for (let a = 0; a < 6.28; a += 0.18) { const px = Math.round((cx + Math.cos(a) * r) / P) * P, py = Math.round((cy + Math.sin(a) * r) / P) * P; if (f < frames - 3) c.fillRect(px, py, P, P); } }
    parts.forEach((p, i) => { const t = f; let px = ok ? cx + Math.cos(p.a) * p.sp * t * 4 : cx + p.vx * t * 3; let py = ok ? cy + Math.sin(p.a) * p.sp * t * 4 : cy + p.vy * t * 3 + 0.9 * t * t; px = Math.round(px / P) * P; py = Math.round(py / P) * P; c.fillStyle = ok ? (i % 3 ? '#e6ded1' : '#ff2a1c') : (i % 2 ? '#ff2a1c' : '#5a1010'); const s = ok && f > frames - 4 ? P / 2 : P; c.fillRect(px, py, s, s); });
    f++; if (f <= frames) setTimeout(step, 1000 / 20); else cv.remove();
  };
  step();
}
