// One authored icon set: 24px grid, 1.5px stroke, square caps. No unicode stand-ins.
const P: Record<string, string> = {
  cross: '<path d="M12 3v18M7 8h10"/>',
  moon: '<path d="M19 15.5A8 8 0 0 1 8.5 5a8 8 0 1 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  loop: '<path d="M6.5 15.5a5 5 0 1 1 0-7c1.8 1.4 3.7 4.6 5.5 6s3.7 1.4 5.5 0a5 5 0 1 0 0-7c-1.8 1.4-3.7 4.6-5.5 6s-3.7 1.4-5.5 0"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  skip: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
  crown: '<path d="M3 18h18M4 18l-1-10 5 4 4-7 4 7 5-4-1 10"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bat: '<path d="M12 7c-1-1.5-1-3 0-4 1 1 1 2.5 0 4zm0 0c2-1 5-1 8 1-1 0-2 1-2 2-1-1-3-1-3 1-1-1-2-1-3 0-1-1-2-1-3 0 0-2-2-2-3-1 0-1-1-2-2-2 3-2 6-2 8-1z"/>',
  candle: '<path d="M9 10h6v11H9zM12 10V7M12 7c-1.5-1.5-1.5-3 0-4 1.5 1 1.5 2.5 0 4z"/>',
  calendar: '<path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"/>',
  wave: '<path d="M3 12h2l2-6 3 12 3-9 2 6 2-3h4"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  stack: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sword: '<path d="M14.5 3H21v6.5L9 21.5 2.5 15zM5 13l6 6M3 21l3-3"/>',
  chain: '<path d="M10 14a4 4 0 0 1 0-5.6l2.6-2.6a4 4 0 1 1 5.6 5.6L16.8 13M14 10a4 4 0 0 1 0 5.6l-2.6 2.6a4 4 0 1 1-5.6-5.6L7.2 11"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 8 1L17 6a2 2 0 0 1 3 3l-4.5 4.5 1 8L15 23l-2.5-7.5-3 3V21l-1.5-1.5-1-3.5-3.5-1L3 13.5h2.5z"/>',
  device: '<path d="M7 2h10v20H7zM11 18h2"/>',
  ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2zM9.5 10h.01M14.5 10h.01"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0 0 14 0M9 10h6"/>',
  dice: '<path d="M4 4h16v16H4z"/><path d="M8.5 8.5h.01M15.5 15.5h.01M12 12h.01"/>',
  sparkle: '<path d="M12 2c.6 5 2.4 7.4 8 8-5.6.6-7.4 3-8 8-.6-5-2.4-7.4-8-8 5.6-.6 7.4-3 8-8z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
};
export function icon(name: string, size = 20, cls = '') {
  return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${P[name] || P.cross}</svg>`;
}
const G: Record<string, string> = { '☾': 'moon', '☼': 'sun', '☀': 'sun', '✦': 'sparkle', '◐': 'sparkle', '♥': 'heart', '∞': 'loop', '⏭': 'skip', '⌖': 'compass', '♛': 'crown', '⧗': 'hourglass', '▤': 'stack', '⚔': 'sword', '≡': 'chain', '✈': 'plane', '▣': 'device', '◌': 'ghost', '⚑': 'flag', '⚓': 'anchor', '✝': 'cross' };
/** Replace a legacy glyph with its drawn icon */
export const glyph = (g: string, size = 24) => icon(G[g] || 'cross', size);
