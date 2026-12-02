// Second pass: devices rebuilt from frame-by-frame study of the references.
import { gsap, ScrollTrigger } from './motion';

const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive = (el: Element) => el.isConnected;
const fit = (cv: HTMLCanvasElement) => { const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } const c = cv.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, 0, 0); return { c, w, h }; };

/* I · dream words: letters of the name in the window pour out of a black square with a moon */
export function glyphRain(cv: HTMLCanvasElement, src: () => { x: number; y: number; word: string }) {
  type G = { ch: string; x: number; y: number; vx: number; vy: number; r: number; vr: number; life: number; s: number };
  const gs: G[] = []; let last = 0;
  const loop = (t: number) => {
    if (!alive(cv)) return; const { c, w, h } = fit(cv); c.clearRect(0, 0, w, h);
    const s = src();
    if (!RM() && t - last > 55 && s.word) { last = t; const ch = s.word[Math.floor(Math.random() * s.word.length)]; if (ch.trim()) gs.push({ ch, x: s.x + (Math.random() - 0.5) * 50, y: s.y, vx: -0.5 - Math.random() * 1.2, vy: 0.4 + Math.random() * 0.8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.06, life: 1, s: 11 + Math.random() * 16 }); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = gs.length - 1; i >= 0; i--) {
      const g = gs[i]; g.vy += 0.025; g.x += g.vx + Math.sin(t / 600 + i) * 0.3; g.y += g.vy; g.r += g.vr; g.life -= 0.0045;
      if (g.life <= 0 || g.y > h + 20 || g.x < -20) { gs.splice(i, 1); continue; }
      c.save(); c.globalAlpha = Math.min(1, g.life * 1.6); c.translate(g.x, g.y); c.rotate(g.r); c.font = `500 ${g.s}px "Sofia X", sans-serif`; c.fillText(g.ch, 0, 0); c.restore();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* II · orbit: covers ride a tilted ring around giant dot-matrix type; click pulls one to the front */
export function orbit(root: HTMLElement, onPick: (i: number) => void) {
  const cards = [...root.querySelectorAll<HTMLElement>('.oc')]; const n = cards.length; if (!n) return;
  let a = 0, v = RM() ? 0 : 0.0025, drag = false, lx = 0, moved = 0, picked = -1; const born = performance.now();
  const R = () => Math.min(root.clientWidth * 0.36, root.clientHeight * 0.4);
  const frame = () => {
    if (!alive(root)) return;
    if (!drag && picked < 0) { a += v; v += ((RM() ? 0 : 0.0025) - v) * 0.02; }
    const r = R(), cx = root.clientWidth / 2, cy = root.clientHeight / 2;
    cards.forEach((el, i) => {
      if (i === picked) return;
      const grow = RM() ? 1 : Math.max(0, Math.min(1, ((performance.now() - born) / 1000 - i * 0.05) / 0.6)); const ge = 1 - Math.pow(1 - grow, 3);
      const t = a + (i / n) * Math.PI * 2 * ge; const x = Math.cos(t) * r * 1.05 * ge, y = Math.sin(t) * r * ge, z = Math.sin(t + 0.9) * 0.5 + 0.5;
      const sc = (0.55 + z * 0.6) * (picked >= 0 ? 0.7 : 1) * (0.2 + 0.8 * ge);
      el.style.transform = `translate(${cx + x - el.offsetWidth / 2}px, ${cy + y - el.offsetHeight / 2}px) rotateY(${Math.cos(t) * -28}deg) rotateZ(${Math.cos(t) * 6}deg) scale(${sc})`;
      el.style.zIndex = String(Math.round(z * 100)); el.style.opacity = picked >= 0 ? '.25' : String(0.55 + z * 0.45);
    });
    requestAnimationFrame(frame);
  };
  root.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('.oc-feature')) return; drag = true; lx = e.clientX; moved = 0; root.setPointerCapture(e.pointerId); });
  root.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - lx; lx = e.clientX; moved += Math.abs(dx); v = dx * 0.004; a += v; });
  root.addEventListener('pointerup', () => drag = false); root.addEventListener('pointercancel', () => drag = false);
  cards.forEach((el, i) => el.addEventListener('click', (e) => {
    if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; return; }
    e.preventDefault(); e.stopPropagation();
    if (picked === i) { picked = -1; el.classList.remove('on'); root.classList.remove('picking'); return; }
    if (picked >= 0) cards[picked].classList.remove('on');
    picked = i; el.classList.add('on'); root.classList.add('picking'); el.style.zIndex = '200'; el.style.opacity = '1';
    gsap.to(el, { duration: 0.7, ease: 'expo.out', x: 0, y: 0, onStart: () => { el.style.transform = `translate(${root.clientWidth * 0.06}px, ${root.clientHeight / 2 - el.offsetHeight * 0.75}px) scale(1.5)`; } });
    onPick(i);
  }, true));
  requestAnimationFrame(frame);
  return { release() { if (picked >= 0) cards[picked].classList.remove('on'); picked = -1; root.classList.remove('picking'); } };
}
/** giant dotted word drawn as grey discs, like a dot-matrix sign */
export function dotWord(cv: HTMLCanvasElement, word: string) {
  const draw = () => {
    if (!alive(cv)) return; const { c, w, h } = fit(cv); c.clearRect(0, 0, w, h);
    const off = document.createElement('canvas'); const cols = 90, rows = Math.round(cols * h / w); off.width = cols; off.height = rows; const o = off.getContext('2d')!;
    o.fillStyle = '#000'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = `900 ${rows * 0.92}px "Sofia X", sans-serif`; o.fillText(word, cols / 2, rows / 2 + rows * 0.04);
    const d = o.getImageData(0, 0, cols, rows).data; const s = w / cols;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = d[(y * cols + x) * 4 + 3] > 100; c.fillStyle = on ? 'rgba(20,20,20,.16)' : 'rgba(20,20,20,.035)'; c.beginPath(); c.arc(x * s + s / 2, y * s + s / 2, s * (on ? 0.38 : 0.12), 0, 6.283); c.fill(); }
  };
  document.fonts.ready.then(draw); new ResizeObserver(() => draw()).observe(cv);
}

/* III · isometric diorama: the week as a little court of columns on white */
export function isoCity(cv: HTMLCanvasElement, vals: number[], cols: number, rows: number, hover: (c: number, r: number, px: number, py: number) => void) {
  const mx = Math.max(1, ...vals); const hot = [...vals].sort((x, y) => y - x)[Math.max(0, Math.floor(vals.length * 0.04))] || mx;
  let grow = RM() ? 1 : 0, hc = -1, hr = -1, t0 = 0;
  const geo = (w: number, h: number) => { const u = Math.min(w / (cols + rows) / 0.92, h / ((cols + rows) * 0.5 + 9)); const ox = w / 2 - (cols - rows) * u * 0.45, oy = h * 0.2; return { u, P: (x: number, y: number, z: number) => [ox + (x - y) * u * 0.9, oy + (x + y) * u * 0.45 - z] as [number, number] }; };
  const poly = (c: CanvasRenderingContext2D, pts: [number, number][], fill: string) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); };
  const draw = () => {
    if (!alive(cv)) return; const { c, w, h } = fit(cv); c.clearRect(0, 0, w, h); const { u, P } = geo(w, h);
    // grass rim, asphalt slab, court
    const g = 1.2; poly(c, [P(-g, -g, 0), P(cols + g, -g, 0), P(cols + g, rows + g, 0), P(-g, rows + g, 0)], '#6d9a3f');
    poly(c, [P(-g, rows + g, 0), P(cols + g, rows + g, 0), P(cols + g, rows + g, -u * 0.5), P(-g, rows + g, -u * 0.5)], '#4b3a26');
    poly(c, [P(cols + g, -g, 0), P(cols + g, rows + g, 0), P(cols + g, rows + g, -u * 0.5), P(cols + g, -g, -u * 0.5)], '#5c4730');
    poly(c, [P(-0.4, -0.4, 0), P(cols + 0.4, -0.4, 0), P(cols + 0.4, rows + 0.4, 0), P(-0.4, rows + 0.4, 0)], '#3a3c40');
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); [[0, 0, cols, 0], [cols, 0, cols, rows], [cols, rows, 0, rows], [0, rows, 0, 0], [12, 0, 12, rows]].forEach(([a, b, x, y]) => { const p = P(a, b, 0), q = P(x, y, 0); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }); c.stroke();
    // columns, back to front
    for (let s = 0; s < cols + rows; s++) for (let r = 0; r < rows; r++) {
      const col = s - r; if (col < 0 || col >= cols) continue; const v = vals[r * cols + col]; if (!v) continue;
      const k = Math.max(0, Math.min(1, grow * 1.6 - (col / cols) * 0.6)); const H = (v / mx) * u * 5.5 * k; const isHot = v >= hot; const on = col === hc && r === hr;
      const x0 = col + 0.16, y0 = r + 0.16, x1 = col + 0.84, y1 = r + 0.84;
      const top = on ? '#ffffff' : isHot ? '#ff3b2a' : '#f2c14e', left = isHot ? '#b3201a' : '#c08f22', right = isHot ? '#8a1612' : '#9c711a';
      poly(c, [P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, H), P(x0, y1, H)], left);
      poly(c, [P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, H), P(x1, y0, H)], right);
      poly(c, [P(x0, y0, H), P(x1, y0, H), P(x1, y1, H), P(x0, y1, H)], top);
    }
  };
  const loop = (t: number) => { if (!alive(cv)) return; if (!t0) t0 = t; grow = Math.min(1, (t - t0) / 1600); draw(); if (grow < 1) requestAnimationFrame(loop); };
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); requestAnimationFrame(loop); } }, { threshold: 0.25 }); io.observe(cv);
  if (RM()) draw();
  cv.addEventListener('pointermove', (e) => {
    const b = cv.getBoundingClientRect(); const { u, P } = geo(b.width, b.height); const o = P(0, 0, 0); const dx = e.clientX - b.left - o[0], dy = e.clientY - b.top - o[1];
    const x = (dx / (u * 0.9) + dy / (u * 0.45)) / 2, y = (dy / (u * 0.45) - dx / (u * 0.9)) / 2; const c = Math.floor(x), r = Math.floor(y);
    const ok = c >= 0 && c < cols && r >= 0 && r < rows; const nc = ok ? c : -1, nr = ok ? r : -1; if (nc === hc && nr === hr) return; hc = nc; hr = nr; draw(); hover(hc, hr, e.clientX - b.left, e.clientY - b.top);
  });
  cv.addEventListener('pointerleave', () => { hc = hr = -1; draw(); hover(-1, -1, 0, 0); });
  new ResizeObserver(() => grow >= 1 && draw()).observe(cv);
}

/* III · bloom grows: a stem draws itself, then the 24 petals open */
export function growBloom(svg: SVGSVGElement) {
  const stem = svg.querySelector<SVGPathElement>('.stem'); const pets = svg.querySelectorAll('.pet');
  if (RM() || !stem) return;
  const L = stem.getTotalLength(); stem.style.strokeDasharray = String(L);
  const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 75%' } });
  tl.fromTo(stem, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' })
    .from(pets, { scale: 0, transformOrigin: '50% 100%', duration: 0.9, ease: 'back.out(1.8)', stagger: { each: 0.03, from: 'random' } }, '-=0.15');
}

/* IV · ribbon: one long tilted plane of coloured year sections slides under the camera */
export function ribbon(sec: HTMLElement) {
  const plane = sec.querySelector<HTMLElement>('.rb-plane'); if (!plane) return;
  const meter = sec.querySelector<HTMLElement>('.rw-meter i'); const lab = sec.querySelector<HTMLElement>('.rb-now');
  const blocks = [...plane.querySelectorAll<HTMLElement>('.rb-m')];
  const set = (p: number) => {
    const len = plane.scrollHeight - sec.clientHeight * 0.6; const tilt = Math.min(1, p / 0.06); const ease = 1 - Math.pow(1 - tilt, 3); plane.style.transform = `translateX(-50%) rotateX(${(ease * 60).toFixed(2)}deg) translateY(${(-p * len).toFixed(1)}px) scale(${(1.15 - ease * 0.15).toFixed(3)})`;
    if (meter) meter.style.transform = `scaleX(${p})`;
    const y = p * len + sec.clientHeight * 0.25; const cur = blocks.find((b) => b.offsetTop + b.offsetHeight > y) || blocks[blocks.length - 1]; if (lab && cur) lab.textContent = cur.dataset.label || '';
  };
  set(0);
  if (RM()) { sec.classList.add('flat'); return; }
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + Math.max(innerHeight * 2, plane.scrollHeight * 0.9), pin: true, pinSpacing: true, scrub: 0.5, invalidateOnRefresh: true, onUpdate: (st) => set(st.progress) });
  setTimeout(() => alive(sec) && ScrollTrigger.refresh(), 1300);
}

/* V · plinko of lights: every ball is a lamp, every peg throws a shadow */
export function lightPlinko(cv: HTMLCanvasElement, share: number[], colors: string[]) {
  const B = share.length, ROWS = 10, N = 150;
  const out: number[] = []; let acc = 0; share.forEach((s, b) => { const k = Math.round((acc + s) * N) - Math.round(acc * N); acc += s; for (let j = 0; j < k; j++) out.push(b); });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const fill = new Array(B).fill(0); const balls: { b: number; path: number[]; t: number }[] = []; let spawned = 0, last = 0, done = 0;
  const pathTo = (b: number) => { let x = (B - 1) / 2; const p = [x]; for (let r = 1; r <= ROWS; r++) { const left = ROWS - r; const ok = [-0.5, 0.5].filter((st) => { const nx = x + st; return nx >= -0.01 && nx <= B - 0.99 && Math.abs(b - nx) <= left * 0.5 + 0.01; }); x = r === ROWS ? b : ok.length ? x + ok[Math.floor(Math.random() * ok.length)] : x + Math.sign(b - x) * 0.5; p.push(x); } return p; };
  const draw = (t: number) => {
    if (!alive(cv)) return; const { c, w, h } = fit(cv); const bw = w / B, top = 20, pegH = h * 0.6, rh = pegH / ROWS;
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const pegs: [number, number][] = []; for (let r = 1; r <= ROWS; r++) { const off = r % 2 ? 0.25 : 0.5; for (let k = 0; k < B * 2; k++) { const x = (k * 0.5 + off) * bw; if (x > 6 && x < w - 6) pegs.push([x, top + r * rh - rh / 2]); } }
    if (spawned < out.length && t - last > (RM() ? 0 : 60)) { balls.push({ b: out[spawned], path: pathTo(out[spawned]), t: 0 }); spawned++; last = t; }
    const lights: [number, number, string, number][] = [];
    for (let i = balls.length - 1; i >= 0; i--) { const o = balls[i]; o.t += RM() ? 99 : 0.16; if (o.t >= ROWS + 1.3) { fill[o.b]++; balls.splice(i, 1); done++; continue; } const seg = Math.min(ROWS, Math.floor(o.t)), f = o.t - seg; const xa = o.path[seg], xb = o.path[Math.min(ROWS, seg + 1)]; lights.push([((xa + (xb - xa) * f) + 0.5) * bw, top + Math.min(o.t, ROWS + 1.3) * rh - Math.sin(f * Math.PI) * rh * 0.3, colors[o.b], 1]); }
    // lights (additive)
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, col] of lights) { const g = c.createRadialGradient(x, y, 0, x, y, 190); g.addColorStop(0, col === '#e6ded1' ? 'rgba(220,230,255,.6)' : col + '99'); g.addColorStop(0.3, col === '#e6ded1' ? 'rgba(150,165,210,.16)' : col + '22'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 190, y - 190, 380, 380); }
    // peg shadows: dark wedges cast away from each nearby lamp
    c.globalCompositeOperation = 'source-over';
    for (const [lx, ly] of lights) for (const [px, py] of pegs) { const dx = px - lx, dy = py - ly, d = Math.hypot(dx, dy); if (d > 170 || d < 4) continue; const ux = dx / d, uy = dy / d, nx = -uy * 3, ny = ux * 3, L = 150 * (1 - d / 190); const g = c.createLinearGradient(px, py, px + ux * L, py + uy * L); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(px + nx, py + ny); c.lineTo(px - nx, py - ny); c.lineTo(px - nx * 3.2 + ux * L, py - ny * 3.2 + uy * L); c.lineTo(px + nx * 3.2 + ux * L, py + ny * 3.2 + uy * L); c.closePath(); c.fill(); }
    c.fillStyle = '#26262a'; for (const [px, py] of pegs) { c.beginPath(); c.arc(px, py, 2.6, 0, 6.283); c.fill(); }
    // bins
    c.strokeStyle = 'rgba(230,222,209,.14)'; c.lineWidth = 1; for (let b = 1; b < B; b++) { c.beginPath(); c.moveTo(b * bw, top + pegH + 8); c.lineTo(b * bw, h); c.stroke(); }
    const rad = Math.max(2.5, Math.min(5.5, bw / 15)), per = Math.max(1, Math.floor((bw - 8) / (rad * 2.2)));
    fill.forEach((n, b) => { for (let k = 0; k < n; k++) { const x = b * bw + 4 + rad + (k % per) * rad * 2.2, y = h - rad - 2 - Math.floor(k / per) * rad * 2; c.fillStyle = colors[b]; c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, rad, 0, 6.283); c.fill(); } }); c.globalAlpha = 1;
    for (const [x, y, col] of lights) { c.fillStyle = col === '#e6ded1' ? '#fff' : col; c.shadowColor = '#fff'; c.shadowBlur = 14; c.beginPath(); c.arc(x, y, rad + 1.5, 0, 6.283); c.fill(); c.shadowBlur = 0; }
    if (done < out.length) requestAnimationFrame(draw);
  };
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); requestAnimationFrame(draw); } }, { threshold: 0.3 }); io.observe(cv);
}

/* VI · poster rings: concentric hand-drawn wobbly loops, slowly breathing */
export function ringsSVG(seed: number, cols: [string, string]) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let out = '';
  for (let k = 0; k < 9; k++) {
    const R = 18 + k * 13, pts: string[] = []; const ph = r() * 6, amp = 2 + r() * 3.5, fr = 3 + Math.floor(r() * 4);
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const rr = R + Math.sin(a * fr + ph) * amp + (r() - 0.5) * 1.6; pts.push(`${(100 + Math.cos(a) * rr).toFixed(1)},${(100 + Math.sin(a) * rr).toFixed(1)}`); }
    out += `<polyline points="${pts.join(' ')}" fill="none" stroke="${cols[k % 2]}" stroke-width="${(3 + r() * 5).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round" class="ring" style="--d:${(k * 0.4).toFixed(1)}s"/>`;
  }
  return `<svg class="rings" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`;
}

/* VIII · cloth peel: the old day lifts off from a corner and reveals the new one underneath */
export function peel(host: HTMLElement, oldHTML: string) {
  if (RM()) return;
  const W = host.clientWidth, H = Math.min(host.clientHeight, innerHeight * 1.2);
  const front = document.createElement('div'); front.className = 'peel-front'; front.innerHTML = oldHTML;
  const flap = document.createElement('div'); flap.className = 'peel-flap';
  host.append(front, flap);
  const clip = (poly: [number, number][], nx: number, ny: number, d: number, keep: boolean) => { const outp: [number, number][] = []; const side = (p: [number, number]) => (p[0] * nx + p[1] * ny - d) * (keep ? -1 : 1) >= 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; const sa = side(a), sb = side(b); if (sa) outp.push(a); if (sa !== sb) { const da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d; const t = da / (da - db); outp.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return outp; };
  const st = { p: 0 };
  gsap.to(st, { p: 1, duration: 1.15, ease: 'power2.inOut', onUpdate: () => {
    const C: [number, number] = [W, H]; const tip: [number, number] = [W - (W * 1.35) * st.p, H - (H * 1.35) * st.p - Math.sin(st.p * Math.PI) * H * 0.15];
    const mx = (C[0] + tip[0]) / 2, my = (C[1] + tip[1]) / 2; let nx = C[0] - tip[0], ny = C[1] - tip[1]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const d = mx * nx + my * ny;
    const rect: [number, number][] = [[0, 0], [W, 0], [W, H], [0, H]];
    const keep = clip(rect, nx, ny, d, true), cut = clip(rect, nx, ny, d, false);
    const refl = cut.map(([x, y]) => { const k = x * nx + y * ny - d; return [x - 2 * k * nx, y - 2 * k * ny] as [number, number]; });
    const pc = (pts: [number, number][]) => pts.length ? `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0)';
    front.style.clipPath = pc(keep); flap.style.clipPath = pc(refl);
    flap.style.background = `linear-gradient(${Math.atan2(ny, nx) * 180 / Math.PI + 90}deg, #d9d4cb, #f4f1ea 45%, #a9a49b)`;
  }, onComplete: () => { front.remove(); flap.remove(); } });
}

/* IX · specimen v2: glow, trackers with coordinates, blueprint, ascii, lidar */
export function specimen2(cv: HTMLCanvasElement, glyphTxt: string, labels: string[]) {
  const S = 220; const off = document.createElement('canvas'); off.width = off.height = S; const o = off.getContext('2d')!;
  o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = `${S * 0.78}px "Triodion", "Bona Nova", serif`; o.fillText(glyphTxt, S / 2, S / 2 + S * 0.04);
  const px = o.getImageData(0, 0, S, S).data; const on = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && px[(y * S + x) * 4 + 3] > 120;
  const pts: [number, number][] = [], edge: [number, number][] = []; for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (on(x, y)) { pts.push([x, y]); if (!on(x - 2, y) || !on(x + 2, y) || !on(x, y - 2) || !on(x, y + 2)) edge.push([x, y]); }
  if (!pts.length) return;
  let x0 = S, y0 = S, x1 = 0, y1 = 0; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const J: [number, number][] = [pts[Math.floor(pts.length / 2)]]; while (J.length < 7) { let best = pts[0], bd = -1; for (let k = 0; k < pts.length; k += 3) { const p = pts[k]; const d = Math.min(...J.map((j) => Math.hypot(j[0] - p[0], j[1] - p[1]))); if (d > bd) { bd = d; best = p; } } J.push(best); }
  const lab = cv.parentElement?.querySelector<HTMLElement>('.sp-tag'); const BL = '#4a6bff', BL2 = '#b9c6ff'; const t0 = performance.now(); let lm = -1;
  const frame = (t: number) => {
    if (!alive(cv)) return; const { c, w, h } = fit(cv); c.clearRect(0, 0, w, h);
    const k = Math.min(w, h) * 0.6 / Math.max(1, x1 - x0, y1 - y0), ox = w / 2 - (x0 + x1) / 2 * k, oy = h / 2 - (y0 + y1) / 2 * k; const X = (x: number) => ox + x * k, Y = (y: number) => oy + y * k;
    const el = (t - t0) / 1000; const mode = RM() ? 1 : Math.floor(el / 2.6) % 5, ph = (el % 2.6) / 2.6; if (mode !== lm) { lm = mode; if (lab) lab.textContent = labels[mode]; }
    c.font = '500 11px "Plex Mono", monospace';
    if (mode === 0) { // soft blue glow
      c.shadowColor = BL; c.shadowBlur = 30; c.fillStyle = BL; for (let i = 0; i < pts.length; i += 2) c.fillRect(X(pts[i][0]), Y(pts[i][1]), k * 2.2, k * 2.2); c.shadowBlur = 0;
      c.globalAlpha = 0.6; c.fillStyle = BL2; for (let i = 0; i < pts.length; i += 7) c.fillRect(X(pts[i][0]), Y(pts[i][1]), k * 1.4, k * 1.4); c.globalAlpha = 1;
    } else if (mode === 1) { // trackers with coordinates
      c.globalAlpha = 0.5; c.fillStyle = BL; for (let i = 0; i < pts.length; i += 3) c.fillRect(X(pts[i][0]), Y(pts[i][1]), k * 1.8, k * 1.8); c.globalAlpha = 1;
      c.strokeStyle = BL2; c.lineWidth = 1; const m = Math.min(J.length, 1 + Math.floor(ph * 9));
      for (let i = 0; i < m; i++) { const [jx, jy] = J[i]; const bx = X(jx), by = Y(jy); c.strokeRect(bx - 6, by - 6, 12, 12); c.beginPath(); c.moveTo(bx + 6, by); c.lineTo(bx + 26, by - 10); c.stroke(); c.fillStyle = '#fff'; c.fillText(`x: ${Math.round(jx * 3.1 + 140)} y: ${Math.round(jy * 3.1 + 90)}`, bx + 30, by - 8); }
      c.beginPath(); c.moveTo(0, h); c.lineTo(X(J[0][0]), Y(J[0][1])); c.strokeStyle = 'rgba(185,198,255,.35)'; c.stroke();
    } else if (mode === 2) { // blueprint
      c.strokeStyle = 'rgba(74,107,255,.25)'; c.lineWidth = 1; for (let g = 0; g <= S; g += 20) { c.beginPath(); c.moveTo(X(g), Y(0)); c.lineTo(X(g), Y(S)); c.moveTo(X(0), Y(g)); c.lineTo(X(S), Y(g)); c.stroke(); }
      c.strokeStyle = BL2; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = BL2; for (const [x, y] of edge) c.fillRect(X(x), Y(y), 1.3, 1.3);
      c.beginPath(); c.moveTo(X(x0), Y(y1 + 10)); c.lineTo(X(x1), Y(y1 + 10)); c.moveTo(X(x1 + 10), Y(y0)); c.lineTo(X(x1 + 10), Y(y1)); c.stroke();
      c.fillText(`${(x1 - x0) * 0.1}`.slice(0, 4) + ' cm', X((x0 + x1) / 2) - 14, Y(y1 + 24)); c.fillText(`${(y1 - y0) * 0.1}`.slice(0, 4) + ' cm', X(x1 + 16), Y((y0 + y1) / 2));
      c.fillText('OBJECT · SYMBOL', w - 130, h - 22);
    } else if (mode === 3) { // ascii
      const chars = '@#%*+=-:. '; const step = 6; c.fillStyle = BL2; c.font = '600 9px "Plex Mono", monospace';
      for (let y = y0; y <= y1; y += step / k * 1.4) for (let x = x0; x <= x1; x += step / k) { if (!on(Math.round(x / 2) * 2, Math.round(y / 2) * 2)) continue; const n = Math.abs(Math.sin(x * 0.3 + y * 0.2 + el * 4)); c.fillText(chars[Math.floor(n * 6)], X(x), Y(y)); }
    } else { // lidar box
      const n = Math.floor(pts.length * Math.min(1, ph * 1.5)); c.fillStyle = '#fff'; for (let i = 0; i < n; i += 2) { const p = pts[(i * 7919) % pts.length]; c.globalAlpha = 0.3 + ((i * 13) % 7) / 10; c.fillRect(X(p[0]), Y(p[1]), 1.5, 1.5); } c.globalAlpha = 1;
      c.strokeStyle = BL; c.strokeRect(X(x0 - 8), Y(y0 - 8), (x1 - x0 + 16) * k, (y1 - y0 + 16) * k); c.strokeRect(X(x0 - 8) + 16, Y(y0 - 8) - 12, (x1 - x0 + 16) * k, (y1 - y0 + 16) * k);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* X · magic circle sprites on a 4px grid */
export function spell(x: number, y: number, ok: boolean) {
  if (RM()) return;
  const G = 72, P = 4; const cv = document.createElement('canvas'); cv.width = cv.height = G; cv.className = 'pxfx';
  cv.style.cssText = `position:fixed;left:${x - G * P / 2}px;top:${y - G * P / 2}px;width:${G * P}px;height:${G * P}px;pointer-events:none;z-index:90;image-rendering:pixelated`;
  document.body.appendChild(cv); const c = cv.getContext('2d')!; let f = 0; const F = 16; const cx = G / 2, cy = G / 2;
  const pal = ok ? ['#7ef2ff', '#b37bff', '#ffd36b', '#ffffff'] : ['#ff3b2a', '#ff8a3d', '#5a1010', '#ffd36b'];
  const step = () => {
    c.clearRect(0, 0, G, G); const p = f / F;
    if (ok) {
      const R = 6 + p * 26; c.fillStyle = pal[0]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + p, b = (i + 1) / 8 * Math.PI * 2 + p; for (let s = 0; s <= 8; s++) { const t = a + (b - a) * s / 8, r = R; c.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r * 0.45), 1, 1); } }
      c.fillStyle = pal[1]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - p * 2; for (let r = 2; r < R * 0.7; r += 1.2) c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy - 4 + Math.sin(a) * r * 0.45 - p * 10), 1, 1); }
      c.fillStyle = pal[2]; for (let i = 0; i < 10; i++) { const a = i * 2.4, r = p * 30 + (i % 3) * 3; const sx = Math.round(cx + Math.cos(a) * r), sy = Math.round(cy - p * 22 + Math.sin(a) * r * 0.6); c.fillRect(sx, sy, 1, 1); if (f % 2) { c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); } }
      if (f < 4) { c.fillStyle = pal[3]; c.fillRect(cx - 2, cy - 2, 4, 4); }
    } else {
      c.fillStyle = pal[0]; for (let i = 0; i < 7; i++) { let px = cx, py = cy; const a = i / 7 * Math.PI * 2; for (let s = 0; s < p * 24; s++) { px += Math.cos(a + Math.sin(s * 1.7 + i) * 0.6); py += Math.sin(a + Math.sin(s * 1.3 + i) * 0.6); c.fillRect(Math.round(px), Math.round(py), 1, 1); } }
      c.fillStyle = pal[1]; for (let i = 0; i < 12; i++) { const bx = cx + Math.cos(i * 0.9) * (6 + p * 18), by = cy + Math.sin(i * 0.9) * 8 + p * p * 30; c.fillRect(Math.round(bx), Math.round(by), 2, 2); }
    }
    f++; if (f <= F) setTimeout(step, 50); else cv.remove();
  };
  step();
}

/* footer · two fish woven from tiny characters, hanging in the water, fins flowing */
export function asciiFish(cv: HTMLCanvasElement) {
  const CH = '01/\\|-+:*'; let t0 = 0;
  const fish = (c: CanvasRenderingContext2D, fx: number, fy: number, L: number, el: number, dir: number, ph: number) => {
    const Hh = L * 0.3, step = 6;
    for (let u = -L / 2; u < L / 2; u += step) for (let v = -Hh * 1.6; v <= Hh * 1.6; v += step) {
      const nx = (u + L / 2) / L; // 0 tail .. 1 head
      const body = nx > 0.28 ? Math.sin(Math.PI * Math.min(1, (nx - 0.28) / 0.74)) * Hh : 0;
      const tailW = nx <= 0.32 ? (0.32 - nx) / 0.32 * Hh * 1.5 + Hh * 0.15 : 0; // fan tail
      const tailGap = nx < 0.2 && Math.abs(v) < (0.2 - nx) * Hh * 2.2; // forked tail
      const finTop = nx > 0.42 && nx < 0.66 && v < 0 ? Hh * 0.6 * Math.sin((nx - 0.42) / 0.24 * Math.PI) : 0;
      const finBot = nx > 0.45 && nx < 0.6 && v > 0 ? Hh * 0.45 * Math.sin((nx - 0.45) / 0.15 * Math.PI) : 0;
      const lim = Math.max(body + (v < 0 ? finTop : finBot), tailW); if (Math.abs(v) > lim || tailGap) continue;
      const wave = Math.sin(el * 2.6 + ph - nx * 5) * (1 - nx) * 9;
      const x = fx + u * dir, y = fy + v + wave;
      const eye = nx > 0.84 && nx < 0.9 && v < -Hh * 0.05 && v > -Hh * 0.32;
      const shade = 0.25 + 0.55 * (1 - Math.abs(v) / (lim + 1)) + 0.2 * Math.sin(u * 0.5 + el * 2);
      c.fillStyle = eye ? '#ff2a1c' : `rgba(196,210,240,${Math.max(0.15, shade).toFixed(2)})`;
      c.fillText(eye ? 'o' : CH[Math.abs(Math.floor(u * 3 + v * 7 + el * 4)) % CH.length], x, y);
    }
  };
  const frame = (t: number) => {
    if (!alive(cv)) return; if (!t0) t0 = t; const { c, w, h } = fit(cv); c.clearRect(0, 0, w, h);
    const el = (t - t0) / 1000; c.font = '500 8px "Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const L = Math.min(240, w * 0.32);
    fish(c, w * 0.42 + Math.sin(el * 0.25) * w * 0.06, h * 0.42 + Math.sin(el * 0.7) * 6, L, el, 1, 0);
    fish(c, w * 0.6 + Math.sin(el * 0.2 + 2) * w * 0.05, h * 0.62 + Math.sin(el * 0.6 + 1) * 6, L * 0.85, el, 1, 1.7);
    if (!RM()) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* fold geometry shared by the automatic and the hand-dragged peel */
function foldGeom(W: number, H: number, tip: [number, number]) {
  const C: [number, number] = [W, H]; const mx = (C[0] + tip[0]) / 2, my = (C[1] + tip[1]) / 2; let nx = C[0] - tip[0], ny = C[1] - tip[1]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const d = mx * nx + my * ny;
  const clip = (poly: [number, number][], keep: boolean) => { const o: [number, number][] = []; const f = (p: [number, number]) => (p[0] * nx + p[1] * ny - d) * (keep ? -1 : 1) >= 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; const sa = f(a), sb = f(b); if (sa) o.push(a); if (sa !== sb) { const da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d; const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  const rect: [number, number][] = [[0, 0], [W, 0], [W, H], [0, H]];
  const keep = clip(rect, true), cut = clip(rect, false).map(([x, y]) => { const k = x * nx + y * ny - d; return [x - 2 * k * nx, y - 2 * k * ny] as [number, number]; });
  const pc = (p: [number, number][]) => p.length ? `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)';
  const ang = Math.atan2(ny, nx) * 180 / Math.PI + 90;
  // the back of the sheet: cream paper with a soft curl highlight running along the fold
  const bg = `linear-gradient(${ang}deg, #b9b2a5 0%, #efe9dd 18%, #fffdf7 30%, #e4ddcf 55%, #cfc7b8 100%)`;
  return { front: pc(keep), flap: pc(cut), bg, shadow: `drop-shadow(${(-nx * 18).toFixed(1)}px ${(-ny * 18).toFixed(1)}px 18px rgba(0,0,0,.55))` };
}
/** Grab the bottom-right corner and pull: the day lifts like a sheet and shows the next one. Let go early and it springs back. */
export function peelDrag(host: HTMLElement, under: () => string, commit: () => void) {
  const grip = document.createElement('button'); grip.className = 'peel-grip'; grip.setAttribute('aria-label', 'Відгорнути день'); host.appendChild(grip);
  let st: { W: number; H: number; sheet: HTMLElement; flap: HTMLElement; wrap: HTMLElement; ul: HTMLElement } | null = null; const tip: [number, number] = [0, 0];
  const paint = () => { if (!st) return; const g = foldGeom(st.W, st.H, tip); st.sheet.style.clipPath = g.front; st.flap.style.clipPath = g.flap; st.flap.style.background = g.bg; st.wrap.style.filter = g.shadow; };
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const sheet = host.querySelector<HTMLElement>('.film'); if (!sheet) return;
    const b = host.getBoundingClientRect(); const H = Math.min(b.height, innerHeight - Math.max(0, b.top));
    const ul = document.createElement('div'); ul.className = 'peel-under'; ul.innerHTML = under(); host.prepend(ul);
    const wrap = document.createElement('div'); wrap.className = 'peel-wrap'; const flap = document.createElement('div'); flap.className = 'peel-flap'; wrap.appendChild(flap); host.appendChild(wrap);
    st = { W: b.width, H, sheet, flap, wrap, ul }; tip[0] = b.width; tip[1] = H; grip.setPointerCapture(e.pointerId); host.classList.add('peeling');
  });
  grip.addEventListener('pointermove', (e) => { if (!st) return; const b = host.getBoundingClientRect(); tip[0] = Math.min(st.W, e.clientX - b.left); tip[1] = Math.min(st.H, e.clientY - b.top); paint(); });
  const up = () => {
    if (!st) return; const s = st; const far = Math.hypot(s.W - tip[0], s.H - tip[1]) / Math.hypot(s.W, s.H);
    const done = () => { s.wrap.remove(); s.ul.remove(); s.sheet.style.clipPath = ''; host.classList.remove('peeling'); st = null; };
    if (far > 0.38) gsap.to(tip, { 0: -s.W * 0.4, 1: -s.H * 0.4, duration: 0.55, ease: 'power2.in', onUpdate: paint, onComplete: () => { done(); commit(); } });
    else gsap.to(tip, { 0: s.W, 1: s.H, duration: 0.7, ease: 'elastic.out(1, 0.45)', onUpdate: paint, onComplete: done });
  };
  grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
}
/** automatic version for the arrow buttons: the old day is pulled off from the corner */
export function peelAway(host: HTMLElement, oldHTML: string) {
  if (RM()) return;
  const b = host.getBoundingClientRect(); const W = b.width, H = Math.min(b.height, innerHeight * 1.2);
  const sheet = document.createElement('div'); sheet.className = 'peel-front'; sheet.innerHTML = oldHTML; host.appendChild(sheet);
  const wrap = document.createElement('div'); wrap.className = 'peel-wrap'; const flap = document.createElement('div'); flap.className = 'peel-flap'; wrap.appendChild(flap); host.appendChild(wrap);
  const tip: [number, number] = [W, H];
  gsap.to(tip, { 0: -W * 0.45, 1: -H * 0.3, duration: 1.05, ease: 'power2.inOut', onUpdate: () => { const g = foldGeom(W, H, [tip[0], tip[1] - Math.sin(Math.max(0, Math.min(1, 1 - tip[0] / W)) * Math.PI) * H * 0.12]); sheet.style.clipPath = g.front; flap.style.clipPath = g.flap; flap.style.background = g.bg; wrap.style.filter = g.shadow; }, onComplete: () => { sheet.remove(); wrap.remove(); } });
}

/* VII · typewriter chevron: the question is typed into twelve rows that form a ">", tokens flash in colour, then it is wiped from the left */
export function tokenCascade(host: HTMLElement, text: string, done: () => void) {
  if (RM()) { done(); return; }
  const PAL = ['#ff2a1c', '#21d45a', '#2f5bff', '#ff5ec8', '#f5e100', '#19e0d6', '#e6ded1'];
  const rows = 11; const words = text.split(/\s+/).filter(Boolean); if (!words.length) { done(); return; }
  const line = words.join(' ★ ').toUpperCase(); const box = document.createElement('div'); box.className = 'cascade'; host.appendChild(box);
  const t0 = performance.now(); const T = 2300; let lastFlick = 0; let hi: number[][] = [];
  const e = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
  const frame = (t: number) => {
    const el = t - t0; if (el > T || !alive(box)) { box.remove(); done(); return; }
    if (t - lastFlick > 110) { lastFlick = t; hi = Array.from({ length: rows }, () => words.map(() => (Math.random() < 0.38 ? Math.floor(Math.random() * PAL.length) : -1))); }
    const typed = el / 900 * line.length * 1.25, wipe = el > 1500 ? (el - 1500) / 650 * line.length : 0;
    let html = '';
    for (let r = 0; r < rows; r++) {
      const off = (1 - Math.abs(r - (rows - 1) / 2) / ((rows - 1) / 2)) * 26;
      const n = Math.max(0, Math.min(line.length, Math.floor(typed - r * 2.5))); const w0 = Math.min(n, Math.floor(wipe + (rows - r) * 0.8));
      let out = '', pos = 0; words.forEach((wd, k) => { const tok = (k ? ' ★ ' : '') + wd.toUpperCase(); const a = pos, bnd = pos + tok.length; pos = bnd; const vis = tok.slice(Math.max(0, w0 - a), Math.max(0, n - a)); if (!vis) return; const c = hi[r]?.[k] ?? -1; out += c >= 0 ? `<b style="background:${PAL[c]}">${e(vis)}</b>` : e(vis); });
      const cur = n < line.length || wipe > 0 ? `<i style="background:${PAL[(r * 3 + Math.floor(el / 140)) % PAL.length]}"></i>` : '';
      html += `<p style="padding-left:${off}%">${out}${cur}</p>`;
    }
    box.innerHTML = html; requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
