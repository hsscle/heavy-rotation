// Choreography layer (GSAP + ScrollTrigger). Content is always readable without it.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(pointer: fine)').matches;

/** Split a heading into masked words so it can rise line by line. */
function splitWords(el: HTMLElement) {
  if (el.dataset.split) return [...el.querySelectorAll<HTMLElement>('.w > i')];
  el.dataset.split = '1';
  const walk = (node: Node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const parts = (n.textContent || '').split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p)); else { const w = document.createElement('span'); w.className = 'w'; const i = document.createElement('i'); i.textContent = p; w.appendChild(i); frag.appendChild(w); } });
        n.parentNode!.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !(n as HTMLElement).matches('svg, .drips')) walk(n);
    });
  };
  walk(el);
  return [...el.querySelectorAll<HTMLElement>('.w > i')];
}

export function choreograph(root: HTMLElement) {
  if (reduce()) return;
  // headings rise out of a mask, word by word
  root.querySelectorAll<HTMLElement>('[data-m="words"]').forEach((el) => {
    const ws = splitWords(el);
    gsap.fromTo(ws, { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  // whole lines rise from a mask (wordmarks and short display lines)
  const rises = [...root.querySelectorAll<HTMLElement>('[data-m="rise"] > *')];
  if (rises.length) gsap.fromTo(rises, { yPercent: 105 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.15 });
  // images uncover from below, slightly overscaled, then settle
  root.querySelectorAll<HTMLElement>('[data-m="mask"]').forEach((el) => {
    const img = el.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' });
    if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0.1);
  });
  // slow parallax on photography
  root.querySelectorAll<HTMLElement>('[data-m="parallax"]').forEach((el) => {
    gsap.fromTo(el, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // oversized type drifts sideways as you pass it
  root.querySelectorAll<HTMLElement>('[data-m="drift"]').forEach((el) => {
    const dir = el.dataset.dir === 'r' ? 1 : -1;
    gsap.fromTo(el, { xPercent: -8 * dir }, { xPercent: 8 * dir, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });
  // lists deal in like cards on a table
  root.querySelectorAll<HTMLElement>('[data-m="deal"]').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.04, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  ScrollTrigger.refresh();
}
export function killMotion() { ScrollTrigger.getAll().forEach((t) => t.kill()); }

/** A small ink cursor: it inverts what it passes and opens up over things you can press. */
let cursorOn = false;
export function cursor() {
  if (cursorOn || reduce() || !fine()) return; cursorOn = true;
  const c = document.createElement('div'); c.className = 'cur'; c.innerHTML = '<i></i>'; document.body.appendChild(c);
  document.documentElement.classList.add('has-cur');
  const xs = gsap.quickTo(c, 'x', { duration: 0.25, ease: 'power3' }), ys = gsap.quickTo(c, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', (e) => { xs(e.clientX); ys(e.clientY); c.classList.toggle('hot', !!(e.target as HTMLElement).closest('a,button,label,input,select,summary,[data-ent]')); }, { passive: true });
  addEventListener('pointerdown', () => c.classList.add('down')); addEventListener('pointerup', () => c.classList.remove('down'));
  document.addEventListener('mouseleave', () => c.classList.add('gone')); document.addEventListener('mouseenter', () => c.classList.remove('gone'));
}
(window as any).__ST = ScrollTrigger;
export { gsap, ScrollTrigger };
