// Inner-circle mode: content is AES-GCM encrypted in the bundle and decrypted only with the passphrase.
import { L } from './i18n';
import { esc, $, $$, activate, scramble, toast } from './fx';
import { KIN } from './kin.enc';
import { S, rangeIdx, aggregate, top, nameOf, byHour, obsessions, fmtDay, totals, dayToDate } from './data';
import { num, pct, dur, hydrateCovers } from './fmt';
import { head, art, empty } from './ui';
import { bg } from './bg';

interface Profile { id: string; name: string; alias: string; tag: string; facts: string[]; roasts: Record<string, any>; loves?: string[]; hates?: string[]; say?: string; bday?: string; react?: Record<string, string> }
let kin: { profiles: Profile[]; lines: Record<string, string> } | null = null;
const PK = 'ss.kin.p', WHO = 'ss.kin.who';
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const TR: Record<string, string> = { a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'е', z: 'з', y: 'и', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', f: 'ф', h: 'х', c: 'ц' };
const translit = (s: string, i: string) => s.replace(/sh/g, 'ш').replace(/ch/g, 'ч').replace(/zh/g, 'ж').replace(/[a-z]/g, (c) => (c === 'i' ? i : TR[c] || c));
async function tryKey(p: string) {
  if (!KIN) return null;
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(KIN.s), iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(KIN.iv) }, key, b64(KIN.d));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch { return null; }
}
/** accepts the word in Cyrillic or typed in Latin letters (i may stand for и or і) */
async function decrypt(pass: string) {
  const raw = pass.normalize('NFC').toLowerCase().trim();
  for (const c of [...new Set([raw, translit(raw, 'и'), translit(raw, 'і')])]) { const r = await tryKey(c); if (r) return r; }
  return null;
}
export const kinUnlocked = () => !!kin;
const MODE = 'ss.mode';
/** friends mode is on only when unlocked AND the user hasn't switched to serious */
export const kinActive = () => !!kin && localStorage.getItem(MODE) !== 'serious';
export function setMode(m: 'serious' | 'kin') { localStorage.setItem(MODE, m); }
export async function restoreKin() { const p = localStorage.getItem(PK); if (p) kin = await decrypt(p); }

export function openSecret() {
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" role="dialog" aria-modal="true"><div class="mback"></div><div class="mcard frame hot small secret">
    <button class="mclose" aria-label="${L('Закрити', 'Close')}">✕</button>
    <div class="sealg frak">✠</div><h3 class="slav" data-scramble>${L('Тільки для своїх', 'Inner circle only')}</h3>
    <p class="ash">${L('Підказка: перше повідомлення вашого чату.', 'Hint: the first message of your chat.')}</p>
    <form id="secf"><input id="secp" type="password" autocomplete="off" placeholder="•••••" aria-label="${L('Пароль', 'Passphrase')}"><button class="rite red" type="submit">${L('Відкрити', 'Open')}</button></form><p class="mono red" id="secerr" hidden>${L('Ні. Чужим тут не раді.', 'No. Strangers not welcome.')}</p></div></div>`);
  const m = $('.modal:last-of-type'); activate(m); $$('[data-scramble]', m).forEach((e) => scramble(e));
  const close = () => m.remove();
  $('.mclose', m).onclick = close; $('.mback', m).onclick = close;
  const inp = $('#secp', m) as HTMLInputElement; inp.focus();
  ($('#secf', m) as HTMLFormElement).onsubmit = async (e) => {
    e.preventDefault(); const val = inp.value; const res = await decrypt(val);
    if (!res) { $('#secerr', m).hidden = false; m.querySelector('.mcard')!.classList.remove('shake'); void (m.querySelector('.mcard') as HTMLElement).offsetWidth; m.querySelector('.mcard')!.classList.add('shake'); return; }
    kin = res; localStorage.setItem(PK, val); localStorage.setItem(MODE, 'kin'); bg.pulse = 1.5; close();
    if (document.body.classList.contains('in-app')) { location.hash = 'kin'; location.reload(); }
    else toast(L('Режим «для своїх» відкрито. Завантаж архів, і в меню з’явиться ✠.', 'Inner circle unlocked. Load your archive and ✠ appears in the menu.'), 'good', 6000);
  };
}

function who(): Profile | null { if (!kin || !kinActive()) return null; const id = localStorage.getItem(WHO); return kin.profiles.find((p) => p.id === id) || null; }
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

function myStats() {
  const idx = rangeIdx(S.firstDay, S.lastDay, 'music'); const t = totals(idx);
  const h = byHour(idx); const night = (h[0] + h[1] + h[2] + h[3] + h[4]) / (t.ms || 1);
  const ta = top(aggregate(idx, 'artist'), 'ms', 1)[0]; const ob = obsessions(idx, 1)[0];
  let sk = 0; for (const i of idx) if (S.d.fl[i] & 1) sk++;
  return { t, night, ta, ob, skip: sk / (idx.length || 1) };
}
function roasts(p: Profile): string[] {
  const s = myStats(); const r = p.roasts || {}; const out: string[] = [];
  const v = { night: pct(s.night), artist: s.ta ? '«' + nameOf('artist', s.ta.id) + '»' : '', track: s.ob ? nameOf('track', s.ob.tr) : '', n: String(s.ob?.plays || 0), skip: pct(s.skip), minutes: num(s.t.ms / 60000) };
  if (r.top && s.ta) out.push(fill(r.top, v));
  if (r.night && s.night > 0.06) out.push(fill(r.night, v));
  if (r.loop && s.ob && s.ob.plays >= 5) out.push(fill(r.loop, v));
  if (r.skip && s.skip > 0.15) out.push(fill(r.skip, v));
  if (r.many) out.push(fill(r.many, v));
  const tops = top(aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), 'artist'), 'ms', 40).map((x) => S.d.artists[x.id]);
  const hit = (list?: string[]) => tops.find((n) => list?.includes(n.toLowerCase().replace(/\s+/g, ' ').trim()));
  const h = hit(p.hates); if (h && r.hate) out.unshift(fill(r.hate, { ...v, artist: '«' + h + '»' }));
  const l = hit(p.loves); if (l && r.love) out.push(fill(r.love, { ...v, artist: '«' + l + '»' }));
  (r.generic || []).forEach((g: string) => out.push(g));
  return out;
}
/** what each OTHER friend says about the viewer's stats, in their own voice */
function reactions(me: Profile) {
  if (!kin) return [];
  const s = myStats(); const v = { night: pct(s.night), artist: s.ta ? nameOf('artist', s.ta.id) : '', track: s.ob ? nameOf('track', s.ob.tr) : '', n: String(s.ob?.plays || 0), skip: pct(s.skip), minutes: num(s.t.ms / 60000) };
  const topN = s.ta ? S.d.artists[s.ta.id].toLowerCase() : '';
  return kin.profiles.filter((f) => f.id !== me.id && f.react).map((f, k) => {
    const r = f.react!; let line = '';
    if (topN && f.hates?.includes(topN) && r.hate) line = r.hate; else if (topN && f.loves?.includes(topN) && r.love) line = r.love;
    else { const opts = [r.top && s.ta ? r.top : '', s.night > 0.08 ? r.night || '' : '', s.ob && s.ob.plays >= 5 ? r.loop || '' : '', s.skip > 0.15 ? r.skip || '' : '', r.generic || ''].filter(Boolean); line = opts[(k + (s.ta?.id || 0)) % opts.length] || ''; }
    return { f, line: fill(line, v) };
  }).filter((x) => x.line);
}
function birthdays() {
  if (!kin) return [];
  const now = new Date(); const t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return kin.profiles.filter((p) => p.bday).map((p) => { const [m, d] = p.bday!.split('-').map(Number); let t = Date.UTC(now.getFullYear(), m - 1, d); if (t < t0) t = Date.UTC(now.getFullYear() + 1, m - 1, d); return { p, days: Math.round((t - t0) / 864e5), m, d }; }).sort((a, b) => a.days - b.days);
}
/** one line for other sections (overview banner) */
export function kinBanner(): string { const p = who(); if (!p) return ''; const r = reactions(p); if (!r.length) return ''; const x = r[Math.floor(Date.now() / 36e5) % r.length]; return `<b>${esc(x.f.name)}:</b> ${esc(x.line)}`; }
/** Used by Wrapped captions when the inner circle is unlocked */
export function kinComment(ent: 'artist' | 'track', id: number): string {
  const p = who(); if (!p) return '';
  if (ent === 'artist') { const n = S.d.artists[id].toLowerCase(); if (p.hates?.includes(n) && p.roasts?.hate) return fill(p.roasts.hate, { artist: '«' + S.d.artists[id] + '»' }) + ' '; if (p.loves?.includes(n) && p.roasts?.love) return fill(p.roasts.love, { artist: '«' + S.d.artists[id] + '»' }) + ' '; }
  const g: string[] = p.roasts?.generic || []; if (!g.length) return '';
  return g[(id + (ent === 'track' ? 7 : 0)) % g.length] + ' ';
}

// ---- taste fingerprint & compatibility ----
interface Print { v: 1; name: string; artists: [string, number][]; hours: number[]; total: number; span: [string, string] }
function fingerprint(name: string): Print {
  const idx = rangeIdx(S.firstDay, S.lastDay, 'music'); const a = aggregate(idx, 'artist'); const tt = top(a, 'ms', 300);
  const h = byHour(idx); const tot = h.reduce((x, y) => x + y, 0) || 1;
  return { v: 1, name, artists: tt.map((r) => [S.d.artists[r.id], Math.round(r.ms / 60000)]), hours: [...h].map((x) => +(x / tot).toFixed(4)), total: Math.round(tot / 60000), span: [dayToDate(S.firstDay).toISOString().slice(0, 10), dayToDate(S.lastDay).toISOString().slice(0, 10)] };
}
function compare(a: Print, b: Print) {
  const ma = new Map(a.artists.map(([n, m]) => [n.toLowerCase(), m])), mb = new Map(b.artists.map(([n, m]) => [n.toLowerCase(), m]));
  const sa = a.artists.reduce((x, [, m]) => x + m, 0) || 1, sb = b.artists.reduce((x, [, m]) => x + m, 0) || 1;
  let overlap = 0; const shared: [string, number, number][] = [];
  ma.forEach((m, n) => { const o = mb.get(n); if (o) { overlap += Math.min(m / sa, o / sb); shared.push([a.artists.find(([x]) => x.toLowerCase() === n)![0], m, o]); } });
  shared.sort((x, y) => Math.min(y[1] / sa, y[2] / sb) - Math.min(x[1] / sa, x[2] / sb));
  let hs = 0; for (let k = 0; k < 24; k++) hs += Math.min(a.hours[k] || 0, b.hours[k] || 0);
  const score = Math.round(Math.min(100, (Math.sqrt(overlap) * 0.75 + hs * 0.25) * 100));
  const nightA = a.hours.slice(0, 5).reduce((x, y) => x + y, 0), nightB = b.hours.slice(0, 5).reduce((x, y) => x + y, 0);
  return { score, shared: shared.slice(0, 10), hs, nightA, nightB };
}

export const kinView = {
  html() {
    if (!kin) return head('✠', L('Для своїх', 'Inner circle'), '') + empty(L('Закрито.', 'Locked.'));
    const p = who();
    const card = (x: Profile, k: number) => `<button class="kcard kc${k} ${p?.id === x.id ? 'on' : ''}" data-who="${x.id}"><span class="kc-i">${esc(x.name.slice(0, 1))}</span><b>${esc(x.name)}</b><i>${esc(x.tag)}</i>${x.say ? `<em>«${esc(x.say)}»</em>` : ''}</button>`;
    const picker = `<section class="whois2 rv"><h3>${L('Хто дивиться?', 'Who is watching?')}</h3><p>${esc(kin.lines.how || '')}</p><div class="kcards">${kin.profiles.map(card).join('')}</div></section>`;
    if (!p) return `${head('✠', L('Для своїх', 'Inner circle'), esc(kin.lines.welcome || ''))}${picker}`;
    const rs = roasts(p); const re = reactions(p); const bd = birthdays();
    const dossier = (x: Profile, k: number) => `<article class="kdos ${x.id === p.id ? 'me' : ''}" style="--k:${k}"><header><span class="kc-i">${esc(x.name.slice(0, 1))}</span><div><b>${esc(x.name)}</b>${x.alias && x.alias !== x.name ? `<i>a.k.a. «${esc(x.alias)}»</i>` : ''}<em>${esc(x.tag)}</em></div><span class="kstamp">${x.id === p.id ? L('це ти', 'that’s you') : L('цілком таємно', 'top secret')}</span></header><ul>${x.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></article>`;
    return `${head('✠', L('Для своїх', 'Inner circle'), esc(kin.lines.welcome || ''))}
    <section class="kchat rv"><h3>${L(`Що кажуть друзі про твій архів, ${p.name}`, `What your friends say about your archive, ${p.name}`)}</h3><div class="kbubbles">${re.map((x, i) => `<div class="kb kc${kin!.profiles.indexOf(x.f)}" style="--i:${i}"><span class="kc-i">${esc(x.f.name.slice(0, 1))}</span><div><b>${esc(x.f.name)}</b><p>${esc(x.line)}</p></div></div>`).join('')}</div></section>
    <section class="verdicts">${rs.slice(0, 6).map((r, i) => `<blockquote class="verdict rv" style="--i:${i}"><span>✠</span>${esc(r)}</blockquote>`).join('')}</section>
    ${bd.length ? `<section class="kbd rv"><h3>${L('Дні народження', 'Birthdays')}</h3><ol>${bd.map((x) => `<li><b>${esc(x.p.name)}</b><span>${String(x.d).padStart(2, '0')}.${String(x.m).padStart(2, '0')}</span><em>${x.days === 0 ? L('СЬОГОДНІ', 'TODAY') : L(`через ${x.days} дн.`, `in ${x.days} d`)}</em></li>`).join('')}</ol></section>` : ''}
    <section class="kdoss"><h3>${L('Досьє', 'Dossiers')}</h3><div class="kdgrid">${kin.profiles.map(dossier).join('')}</div></section>
    <details class="kswitch"><summary>${L('Не ти? Змінити, хто дивиться', 'Not you? Change who is watching')}</summary>${picker}</details>
    <section class="frame duel rv"><div class="fhead"><div class="mono"><span class="idx">⚔</span>${L('Дуель смаків', 'Taste duel')}</div></div><div class="fbody">
      <p>${esc(kin.lines.duel || '')}</p>
      <p class="ash">${L('1) Кожен у себе натискає «Мій відбиток» і скидає файл другу. 2) Друг натискає «Порівняти» і вибирає твій файл. Відбиток містить тільки топ артистів і години, без повної історії.', '1) Each of you exports a fingerprint and sends it. 2) The friend presses “Compare” and picks your file. Only top artists and hours are included.')}</p>
      <div class="bact"><button class="rite" id="fpexp">${L('Мій відбиток', 'My fingerprint')}</button><button class="ghost" id="fpimp"><span class="x">⚔</span>${L('Порівняти з другом', 'Compare with a friend')}</button><input type="file" id="fpfile" accept=".json,application/json" hidden></div>
      <div id="duelres"></div></div></section>`;
  },
  mount(root: HTMLElement) {
    $$('[data-who]', root).forEach((b) => b.onclick = () => { localStorage.setItem(WHO, b.dataset.who!); (window as any).__rerender?.(); });
    const p = who(); if (!p) return;
    const ex = $('#fpexp', root), im = $('#fpimp', root), ff = $('#fpfile', root) as HTMLInputElement;
    ex.onclick = () => { const fp = fingerprint(p.name); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fp)], { type: 'application/json' })); a.download = `vidbytok-${p.id}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    im.onclick = () => ff.click();
    ff.onchange = async () => {
      const f = ff.files?.[0]; ff.value = ''; if (!f) return;
      let other: Print; try { other = JSON.parse(await f.text()); if (other.v !== 1 || !Array.isArray(other.artists)) throw 0; } catch { $('#duelres', root).innerHTML = `<p class="mono red">${L('Це не відбиток.', 'Not a fingerprint.')}</p>`; return; }
      const mine = fingerprint(p.name); const c = compare(mine, other);
      const verdict = c.score >= 70 ? L('Одна людина в двох тілах. Підозріло.', 'One person in two bodies. Suspicious.') : c.score >= 45 ? L('Нормально. Можна їхати в одній машині.', 'Decent. You can share a car.') : c.score >= 20 ? L('Через раз сваритесь за aux.', 'You fight over the aux half the time.') : L('Різні планети. Aux не давати ніколи.', 'Different planets. Never share the aux.');
      $('#duelres', root).innerHTML = `<div class="duelr"><div class="tall-wrap"><span class="tall">${c.score}%</span></div><p class="slav">${verdict}</p>
        <p>${esc(mine.name)} ${L('вночі', 'at night')}: <b>${pct(c.nightA)}</b> · ${esc(other.name)}: <b>${pct(c.nightB)}</b>. ${c.nightA > c.nightB ? esc(mine.name) : esc(other.name)} ${L('— головна сова.', 'is the night owl.')}</p>
        <p>${L('Хвилин усього', 'Total minutes')}: ${esc(mine.name)} <b>${num(mine.total)}</b> · ${esc(other.name)} <b>${num(other.total)}</b></p>
        ${c.shared.length ? `<div class="mono ash">${L('Спільні артисти', 'Shared artists')}</div><ol class="shared">${c.shared.map(([n, x, y]) => `<li><b>${esc(n)}</b><span class="mono">${num(x)} / ${num(y)} ${L('хв', 'min')}</span></li>`).join('')}</ol>` : `<p>${L('Жодного спільного артиста в топ-300. Це талант.', 'Not one shared artist in the top 300. A talent.')}</p>`}</div>`;
      bg.pulse = 1.2;
    };
  },
};
export { hydrateCovers, art, fmtDay, dur };
