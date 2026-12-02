// Hand-drawn SVG scenery for the Wrapped film. Everything is original vector art.
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export const BAT = `<svg viewBox="0 0 100 44" aria-hidden="true"><path d="M50 14c-2-5-1-9 0-12 1 3 2 7 0 12 3-4 7-5 9-3-2 0-3 2-3 4 5-3 12-6 20-6 6 0 11 2 14 6-4-2-8-1-10 2-3-2-7-1-8 2-3-2-7-1-8 3-4-3-8-2-9 1-2-2-4-4-5-4-1 0-3 2-5 4-1-3-5-4-9-1-1-4-5-5-8-3-1-3-5-4-8-2-2-3-6-4-10-2 3-4 8-6 14-6 8 0 15 3 20 6 0-2-1-4-3-4 2-2 6-1 9 3z"/></svg>`;

/** A swarm of flying bats */
export function bats(n = 7, seed = 7) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<span class="bat" style="--x:${(r() * 90).toFixed(1)}%;--y:${(r() * 60).toFixed(1)}%;--s:${(0.5 + r() * 0.9).toFixed(2)};--d:${(r() * 6).toFixed(2)}s;--t:${(7 + r() * 8).toFixed(1)}s;--dx:${(r() > .5 ? 1 : -1) * (40 + r() * 60)}vw">${BAT}</span>`;
  return `<div class="bats" aria-hidden="true">${s}</div>`;
}

/** Gothic cathedral skyline silhouette */
export function skyline(seed = 3) {
  const r = rnd(seed); let d = 'M0 400 V300 ';
  let x = 0;
  while (x < 1000) {
    const w = 40 + r() * 80, h = 120 + r() * 160, kind = r();
    if (kind < .35) { d += `L${x} ${400 - h * .6} L${x + w / 2} ${400 - h} L${x + w} ${400 - h * .6} `; }
    else if (kind < .6) { const sp = 400 - h * 1.25; d += `L${x} ${400 - h * .55} L${x + w * .3} ${400 - h * .55} L${x + w * .5} ${sp} L${x + w * .7} ${400 - h * .55} L${x + w} ${400 - h * .55} `; }
    else if (kind < .8) { d += `L${x} ${400 - h * .5} Q${x + w / 2} ${400 - h * .95} ${x + w} ${400 - h * .5} `; }
    else { d += `L${x} ${400 - h * .4} L${x + w} ${400 - h * .4} `; }
    x += w;
  }
  d += 'L1000 400 Z';
  // a cathedral in the middle with rose window and cross
  const cat = `<path d="M420 400 V210 L460 170 L460 90 L470 60 L480 90 L480 170 L500 150 L520 170 L520 90 L530 60 L540 90 L540 170 L580 210 V400 Z"/><circle cx="500" cy="235" r="26" class="rose"/><path d="M528 60 V40 M520 48 H536 M470 60 V40 M462 48 H478" class="crossl"/>`;
  return `<svg class="skyline" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="${d}"/>${cat}<g class="wins">${Array.from({ length: 14 }, () => `<rect x="${(r() * 980).toFixed(0)}" y="${(300 + r() * 80).toFixed(0)}" width="4" height="8"/>`).join('')}</g></svg>`;
}

export const MOON = `<div class="moon2" aria-hidden="true"><i></i></div>`;

export function candles(n = 5, seed = 11) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) { const h = 40 + r() * 70; s += `<span class="candle" style="--h:${h.toFixed(0)}px;--d:${(r() * 2).toFixed(2)}s"><b></b><i></i></span>`; }
  return `<div class="candles" aria-hidden="true">${s}</div>`;
}

export const GHOST = `<svg class="ghostsvg" viewBox="0 0 120 160" aria-hidden="true"><defs><radialGradient id="gg" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".7" stop-color="#cfd6ff" stop-opacity=".35"/><stop offset="1" stop-color="#9aa6ff" stop-opacity="0"/></radialGradient></defs><path d="M60 6C28 6 12 32 12 64v80c8-8 14-8 20 0s14 8 20 0 14-8 20 0 14 8 20 0 12-8 16 0V64C108 32 92 6 60 6z" fill="url(#gg)"/><ellipse cx="44" cy="62" rx="8" ry="12" fill="#050405"/><ellipse cx="76" cy="62" rx="8" ry="12" fill="#050405"/><ellipse cx="60" cy="92" rx="7" ry="10" fill="#050405" opacity=".8"/></svg>`;

export function crosses(n = 6, seed = 5) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = r() * 100, h = 30 + r() * 50, tilt = (r() - .5) * 16; s += `<span class="gcross" style="left:${x.toFixed(1)}%;--h:${h.toFixed(0)}px;--t:${tilt.toFixed(1)}deg"></span>`; }
  return `<div class="graves" aria-hidden="true">${s}</div>`;
}

export const EYE = `<svg class="eye" viewBox="0 0 200 100" aria-hidden="true"><path d="M5 50 Q100 -20 195 50 Q100 120 5 50Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="100" cy="50" r="26" fill="currentColor" class="iris"/><circle cx="100" cy="50" r="10" fill="#050405" class="pupil"/></svg>`;

export const THORNS = `<svg class="thorns" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 C60 5 120 35 200 20 S340 5 400 20" fill="none" stroke="currentColor" stroke-width="2"/>${Array.from({ length: 16 }, (_, i) => { const x = 12 + i * 25; return `<path d="M${x} 20 l6 -10 l2 9 Z M${x + 10} 21 l5 10 l2 -9 Z" fill="currentColor"/>`; }).join('')}</svg>`;

/** Lancet arch frame around a cover */
export function archFrame(inner: string) {
  return `<div class="archwin"><svg class="archsvg" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><path d="M2 130 V48 Q2 14 50 2 Q98 14 98 48 V130" /><path d="M8 130 V50 Q8 20 50 9 Q92 20 92 50 V130" opacity=".45"/></svg><div class="archin">${inner}</div><div class="rays" aria-hidden="true"></div></div>`;
}
