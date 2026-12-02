export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const GLYPHS = '✝✠✦☩†‡¥§¤ΞΨЖЯЊЋ01#%&';
/** Text scramble: letters settle one by one from occult glyph noise. */
export function scramble(el: HTMLElement, text = el.dataset.text || el.textContent || '', dur = 700) {
  el.dataset.text = text;
  if (reduced()) { el.textContent = text; return; }
  const start = performance.now(); const n = text.length;
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / dur);
    let out = '';
    for (let i = 0; i < n; i++) {
      const ch = text[i];
      if (ch === ' ' || i < p * n * 1.05) out += ch;
      else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(tick); else el.textContent = text;
  };
  requestAnimationFrame(tick);
}

/** Count-up for numbers; format fn receives the in-between value. */
/** Shrink font-size until the element fits its container (accounts for .tall horizontal scale). */
export function fitText(el: HTMLElement, minPx = 18) {
  const box = (el.closest('.fitbox') as HTMLElement) || (el.parentElement?.classList.contains('tall-wrap') ? el.parentElement.parentElement : el.parentElement) as HTMLElement | null;
  if (!box) return;
  const target = el.closest('.tall-wrap') as HTMLElement || el;
  target.style.fontSize = '';
  const cs = getComputedStyle(box); const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2; if (avail <= 0) return;
  const k = el.classList.contains('tall') ? 0.84 : 1;
  let fs = parseFloat(getComputedStyle(target).fontSize); let guard = 40;
  while (el.scrollWidth * k > avail && fs > minPx && guard--) { fs *= 0.92; target.style.fontSize = fs + 'px'; }
}
export function countUp(el: HTMLElement, to: number, fmt: (v: number) => string, dur = 1400) {
  el.textContent = fmt(to); fitText(el);
  if (reduced() || !isFinite(to)) { el.textContent = fmt(to); return; }
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / dur); const e = 1 - Math.pow(1 - p, 4);
    el.textContent = fmt(p < 1 ? to * e : to);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

let io: IntersectionObserver | null = null;
/** Activate reveal + scramble + count-up for elements inside root as they scroll into view. */
export function activate(root: ParentNode) {
  if (!io) io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement; io!.unobserve(el);
    el.classList.add('in');
    if (el.hasAttribute('data-scramble')) scramble(el);
    if (el.dataset.count) { const v = +el.dataset.count; const f = (window as any).__fmt?.[el.dataset.fmt || 'int'] || ((x: number) => Math.round(x).toLocaleString('en-US')); countUp(el, v, f); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  $$('.rv,[data-scramble]', root).forEach((el) => io!.observe(el));
  // numbers count immediately (an observer can miss elements that are scrolled past quickly)
  $$<HTMLElement>('[data-count]', root).forEach((el) => { const f = (window as any).__fmt?.[el.dataset.fmt || 'int'] || ((x: number) => Math.round(x).toLocaleString('en-US')); countUp(el, +el.dataset.count!, f); el.removeAttribute('data-count'); });
}

/** Glitch swap of a container's content. */
/** Section transition styles: [out class, in class, out duration ms, flash overlay?] */
export const TRANS: Record<string, [string, string, number, string?]> = {
  glitch: ['v-out', 'v-in', 230, 'flash'], gold: ['t-sink', 't-rise', 260], violet: ['t-dissolve', 't-bloom', 300], acid: ['t-scanout', 't-scanin', 260, 'flash-acid'],
  vhs: ['t-chanout', 't-chanin', 200, 'static'], tarot: ['t-flipout', 't-flipin', 380], smoke: ['t-smokeout', 't-smokein', 320], film: ['t-burnout', 't-burnin', 300, 'flash-film'],
  glass: ['t-shatter', 't-assemble', 320], arcade: ['t-zoomout', 't-zoomin', 220], cube: ['t-cubeout', 't-cubein', 420],
};
export async function swap(host: HTMLElement, render: () => void, kind = 'glitch') {
  const [oc, ic, ms, ov] = TRANS[kind] || TRANS.glitch;
  const old = host.firstElementChild as HTMLElement | null;
  if (old && !reduced()) {
    host.classList.add('swapping');
    old.classList.add(oc);
    if (ov) { const fl = document.createElement('div'); fl.className = 'flash ' + ov; document.body.appendChild(fl); setTimeout(() => fl.remove(), 420); }
    await new Promise((r) => setTimeout(r, ms));
  }
  render();
  const nu = host.firstElementChild as HTMLElement | null;
  if (nu && !reduced()) { nu.classList.add(ic); nu.addEventListener('animationend', (e) => { if (e.target === nu) { nu.classList.remove(ic); host.classList.remove('swapping'); } }, { once: false }); setTimeout(() => { nu.classList.remove(ic); host.classList.remove('swapping'); }, 1200); }
  else host.classList.remove('swapping');
}

/** Subtle 3D tilt that follows the pointer (desktop only). */
export function tilt(root: ParentNode, sel: string, max = 7) {
  if (reduced() || matchMedia('(pointer: coarse)').matches) return;
  root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
    el.classList.add('tilt');
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg'); el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%'); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/** Blood drips hanging from a heading. */
export function bleed(el: HTMLElement, n = 0) {
  if (el.querySelector('.drips')) return;
  const h = hash(el.textContent || 'x'); const count = n || 3 + (h % 4);
  const d = document.createElement('span'); d.className = 'drips'; d.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) { const r = (hash(String(h + i * 97)) % 1000) / 1000; const s = document.createElement('i'); s.style.left = (6 + r * 88).toFixed(1) + '%'; s.style.setProperty('--len', (0.25 + ((h >> i) % 7) / 10).toFixed(2) + 'em'); s.style.setProperty('--d', (i * 0.45 + r).toFixed(2) + 's'); s.style.setProperty('--w', (0.05 + r * 0.05).toFixed(3) + 'em'); d.appendChild(s); }
  el.classList.add('bloody'); el.appendChild(d);
}
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Non-blocking toast (replaces alert) */
export function toast(msg: string, kind: '' | 'bad' | 'good' = '', ms = 4200) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, ms);
}
/** In-page confirm (replaces window.confirm) */
export function ask(msg: string, yes: string, no: string): Promise<boolean> {
  return new Promise((res) => {
    const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'alertdialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="mback"></div><div class="mcard frame hot small confirm"><p class="lux" style="font-size:20px">${esc(msg)}</p><div class="bact"><button class="rite red" data-y>${esc(yes)}</button><button class="ghost" data-n>${esc(no)}</button></div></div>`;
    document.body.appendChild(m);
    const done = (v: boolean) => { m.remove(); res(v); };
    (m.querySelector('[data-y]') as HTMLElement).onclick = () => done(true);
    (m.querySelector('[data-n]') as HTMLElement).onclick = () => done(false);
    (m.querySelector('.mback') as HTMLElement).onclick = () => done(false);
    (m.querySelector('[data-n]') as HTMLElement).focus();
  });
}
