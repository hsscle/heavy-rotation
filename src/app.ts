import { L, lang, setLang, plural } from './i18n';
import { num } from './fmt';
import { icon } from './icons';
import { $, $$, esc, activate, swap, scramble, tilt, ask, toast } from './fx';
import { S, emit, periodOf, fmtDay, dayToDate, dateToDay, type Kind, tot, top, agg, nameOf, subOf, byHour, sel, aggregate, rangeIdx } from './data';
import { sigil, coverSearchOn } from './fmt';
import { facts } from './views/overview';
import { archetype } from './views/relics';
import { disposeAll } from './charts';
import { setTint } from './bg';
import { hydrateCovers } from './fmt';
import { bindRows, closeDetail } from './ui';
import { asciiFish } from './devices2';
import { VIEWS, type View } from './views';
import { kinUnlocked, kinActive, setMode, openSecret } from './friends';
import { choreograph, killMotion, cursor } from './motion';

export interface Section { id: string; n: string; uk: string; en: string; acc: string; tint: string; tr?: string; hidden?: () => boolean }
const NAV_ICON: Record<string, string> = { overview: 'cross', top: 'crown', artist: 'sparkle', time: 'moon', discover: 'compass', habits: 'eye', forecast: 'sparkle', ask: 'ghost', machine: 'hourglass', relics: 'candle', game: 'dice', wrapped: 'bat', live: 'wave', kin: 'key' };
export const SECTIONS: Section[] = [
  { id: 'home', n: 'I', uk: 'Головна', en: 'Home', acc: '#ff2a1c', tint: '#8c0610' },
  { id: 'chrono', n: 'III', uk: 'Час', en: 'Time', acc: '#ffae2b', tint: '#5a3400' },
  { id: 'fun', n: 'V', uk: 'Розваги', en: 'Fun', acc: '#b6ff2e', tint: '#2f5a06' },
  { id: 'library', n: 'II', uk: 'Бібліотека', en: 'Library', acc: '#e6ded1', tint: '#3a3a40' },
  { id: 'overview', n: 'I', uk: 'Огляд', en: 'Overview', acc: '#ff3a2c', tint: '#8c0610' },
  { id: 'top', tr: 'gold', n: 'II', uk: 'Топи', en: 'Charts', acc: '#d8d8de', tint: '#3a3a40' },
  { id: 'artist', tr: 'glitch', n: '✦', uk: 'Артист', en: 'Artist', acc: '#2f4bff', tint: '#0a1460' },
  { id: 'time', tr: 'violet', n: 'III', uk: 'Час', en: 'Time', acc: '#ffae2b', tint: '#5a3400' },
  { id: 'discover', tr: 'acid', n: 'IV', uk: 'Відкриття', en: 'Discovery', acc: '#c6ff4a', tint: '#2f5a06' },
  { id: 'habits', tr: 'vhs', n: 'V', uk: 'Звички', en: 'Habits', acc: '#46e8ff', tint: '#06485a' },
  { id: 'forecast', tr: 'tarot', n: 'VI', uk: 'Оракул', en: 'Oracle', acc: '#ecc36a', tint: '#3d1660' },
  { id: 'ask', tr: 'smoke', n: 'VII', uk: 'Спитай', en: 'Ask', acc: '#ece4d8', tint: '#4a3c36' },
  { id: 'machine', tr: 'film', n: 'VIII', uk: 'Машина часу', en: 'Time machine', acc: '#e0a46a', tint: '#5a2c0a' },
  { id: 'relics', tr: 'glass', n: 'IX', uk: 'Реліквії', en: 'Relics', acc: '#ff63ad', tint: '#5a0a3a' },
  { id: 'game', tr: 'arcade', n: 'X', uk: 'Гра', en: 'Game', acc: '#ff2d55', tint: '#7a0420' },
  { id: 'wrapped', tr: 'cube', n: 'XI', uk: 'Wrapped', en: 'Wrapped', acc: '#ff3a2c', tint: '#8c0610' },
  { id: 'live', tr: 'acid', n: 'XII', uk: 'Наживо', en: 'Live', acc: '#8dff7a', tint: '#0f4a1a' },
  { id: 'kin', n: '✠', uk: 'Для своїх', en: 'Inner circle', acc: '#ff3a2c', tint: '#a00010', hidden: () => !kinActive() },
];
const sec = (id: string) => SECTIONS.find((s) => s.id === id) || SECTIONS[0];
let current = 'overview';
let host: HTMLElement; let onResetCb: (wipe?: boolean) => void;

export function mountApp(h: HTMLElement, o: { onReset: (wipe?: boolean) => void }) {
  host = h; onResetCb = o.onReset;
  document.body.classList.add('in-app');
  current = (location.hash.slice(1) || 'home'); if (current === 'overview' || current === 'top' || current === 'artist') current = 'home'; if (!VIEWS[current] || sec(current).hidden?.()) current = 'home';
  renderShell();
  if (!S.d.tracks.some((t) => t.uri) && !coverSearchOn() && !sessionStorage.getItem('ss.nocov')) { sessionStorage.setItem('ss.nocov', '1'); setTimeout(() => toast(L('У цьому архіві немає ID треків, тому обкладинки не підтягуються. Увійди через Spotify у вкладці «Наживо», і сайт знайде обкладинки й фото артистів за назвами.', 'This archive has no track IDs, so covers cannot load. Log in with Spotify in the Live tab and covers and artist photos are found by name.'), '', 9000), 1500); }
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== current && VIEWS[id]) go(id, false); });
}

const GROUPS: { uk: string; en: string; ids: string[] }[] = [
  { uk: 'Твоя музика', en: 'Your music', ids: ['home', 'library'] },
  { uk: 'Коли і як', en: 'When and how', ids: ['chrono'] },
  { uk: 'Кіно', en: 'Film', ids: ['wrapped'] },
  { uk: 'Грати', en: 'Play', ids: ['fun'] },
  { uk: 'Поза архівом', en: 'Beyond the archive', ids: ['live', 'kin'] },
];
const HINT: Record<string, [string, string]> = {
  home: ['головне за період', 'the period at a glance'], chrono: ['години, календар, звички, відкриття', 'hours, calendar, habits, discoveries'], fun: ['оракул, питання, гра, ачівки', 'oracle, questions, game, achievements'], library: ['обкладинки, сторінки артистів', 'covers, artist pages'],
  overview: ['головне за період', 'the period at a glance'], top: ['артисти, треки, альбоми', 'artists, tracks, albums'], artist: ['будь-хто, за весь час', 'anyone, all time'],
  time: ['години, дні, календар', 'hours, days, calendar'], habits: ['скіпи, пристрої, країни', 'skips, devices, countries'], discover: ['нові імена й забуті хіти', 'new names, forgotten hits'],
  wrapped: ['фільм-сторіс з музикою', 'a story film with music'], forecast: ['прогнози й постери', 'forecasts and posters'], machine: ['будь-який день', 'any single day'], ask: ['спитай своєю мовою', 'ask in plain words'],
  relics: ['ачівки й твоя сутність', 'achievements, your true form'], game: ['наскільки знаєш себе', 'how well you know yourself'], live: ['що грає зараз', 'playing right now'], kin: ['секретне', 'secret'],
};
function navMeta(): Record<string, string> {
  const m: Record<string, string> = {};
  try {
    const t = tot(); if (!t.streams) return m;
    m.home = num(Math.round(t.ms / 3600000)) + L(' год', ' h');
    const ta = top(agg('artist'), 'ms', 1)[0]; if (ta) m.library = nameOf('artist', ta.id);
    const h = byHour(sel()); let pk = 0; h.forEach((v, k) => { if (v > h[pk]) pk = k; }); m.chrono = L('пік ', 'peak ') + String(pk).padStart(2, '0') + ':00';
    const f = facts(); if (S.d.extended) m.habits = Math.round(f.skipRate * 100) + '% ' + L('скіпів', 'skips');
    let nw = 0; for (const i of sel()) { const a = S.d.ar[i]; if (a >= 0 && S.artistFirst[a] === i) nw++; } m.discover = '+' + num(nw);
    const best = +(localStorage.getItem('ss.best.hl') || 0); if (best) m.game = L('рекорд ', 'best ') + best;
    m.relics = archetype().t;
  } catch { /* meta is decoration; never block the menu */ }
  return m;
}
function navItems() {
  const meta = navMeta();
  return GROUPS.map((g) => { const items = g.ids.map((id) => SECTIONS.find((x) => x.id === id)).filter((x): x is Section => !!x && !x.hidden?.());
    if (!items.length) return '';
    return `<div class="ngroup"><div class="nghead">${lang === 'en' ? g.en : g.uk}</div>${items.map((s) => `<a href="#${s.id}" class="nitem ${s.id === current ? 'on' : ''}" data-go="${s.id}" style="--acc:${s.acc}"><span class="ndot"></span><span class="nl">${lang === 'en' ? s.en : s.uk}</span><span class="nmeta">${esc(meta[s.id] || '')}</span><span class="nhint">${HINT[s.id] ? L(HINT[s.id][0], HINT[s.id][1]) : ''}</span></a>`).join('')}</div>`; }).join('');
}
function profileCard() {
  const t = tot(); let a = { t: '', g: '✦' } as { t: string; g: string }; try { a = archetype(); } catch { /* */ }
  const yrs = S.years.length ? `${S.years[0]}–${S.years[S.years.length - 1]}` : '';
  return `<button class="pcard" data-go="relics" aria-label="${L('Твій профіль', 'Your profile')}"><span class="pav">${sigil(S.d.source + S.firstDay, 44)}</span><span class="pinfo"><b>${L('Ти', 'You')}</b><i>${esc(a.t)}</i><em>${num(Math.round((t.ms || 0) / 3600000))} ${L('год', 'h')} · ${yrs}</em></span></button>
  <button class="psearch" id="openpal"><span>${L('Пошук: артист, трек, розділ', 'Search: artist, track, section')}</span><kbd>Ctrl K</kbd></button>`;
}
function tabbar() {
  const t = (id: string, label: string, ic: string) => `<a href="#${id}" data-go="${id}" class="tab ${id === current ? 'on' : ''}">${icon(ic, 18)}<span>${label}</span></a>`;
  return `<nav class="tabbar" aria-label="${L('Швидке меню', 'Quick menu')}">${t('home', L('Головна', 'Home'), 'cross')}${t('library', L('Бібліотека', 'Library'), 'crown')}<button class="tab tsearch" id="openpal2">${icon('eye', 18)}<span>${L('Пошук', 'Search')}</span></button>${t('wrapped', 'Wrapped', 'bat')}<button class="tab" id="burger2">${icon('sparkle', 18)}<span>${L('Ще', 'More')}</span></button></nav>`;
}

/* command palette: one search over sections, artists and tracks */
function openPalette() {
  if ($('.pal')) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="pal" role="dialog" aria-modal="true" aria-label="${L('Пошук', 'Search')}"><div class="palbox"><input id="palq" autocomplete="off" placeholder="${L('Шукай артиста, трек або розділ…', 'Find an artist, track or section…')}"><ol id="palr"></ol><p class="palhint">${L('↑↓ вибрати · Enter відкрити · Esc закрити', '↑↓ select · Enter open · Esc close')}</p></div></div>`);
  const pal = $('.pal'), q = $('#palq') as HTMLInputElement, list = $('#palr');
  const all = top(aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), 'artist'), 'ms', 1e6); const allT = top(aggregate(rangeIdx(S.firstDay, S.lastDay, 'music'), 'track'), 'ms', 1e6);
  let sel_ = 0; let rows: { k: string; label: string; sub: string; run: () => void }[] = [];
  const close = () => pal.remove();
  const render = () => {
    const s = q.value.trim().toLowerCase();
    const secs = SECTIONS.filter((x) => !x.hidden?.() && (!s || (x.uk + ' ' + x.en + ' ' + (HINT[x.id] || []).join(' ')).toLowerCase().includes(s))).slice(0, s ? 5 : 14).map((x) => ({ k: L('Розділ', 'Section'), label: lang === 'en' ? x.en : x.uk, sub: HINT[x.id] ? L(HINT[x.id][0], HINT[x.id][1]) : '', run: () => go(x.id) }));
    const ar = s ? all.filter((r) => nameOf('artist', r.id).toLowerCase().includes(s)).slice(0, 6).map((r) => ({ k: L('Артист', 'Artist'), label: nameOf('artist', r.id), sub: num(Math.round(r.ms / 60000)) + L(' хв за весь час', ' min all time'), run: () => (window as any).__open('artist', r.id) })) : [];
    const tr = s ? allT.filter((r) => nameOf('track', r.id).toLowerCase().includes(s)).slice(0, 6).map((r) => ({ k: L('Трек', 'Track'), label: nameOf('track', r.id), sub: subOf('track', r.id), run: () => (window as any).__open('track', r.id) })) : [];
    rows = [...ar, ...tr, ...secs]; sel_ = Math.min(sel_, Math.max(0, rows.length - 1));
    list.innerHTML = rows.length ? rows.map((r, i) => `<li><button data-i="${i}" class="${i === sel_ ? 'on' : ''}"><em>${r.k}</em><b>${esc(r.label)}</b><span>${esc(r.sub)}</span></button></li>`).join('') : `<li class="none">${L('Нічого. Спробуй інакше.', 'Nothing. Try another spelling.')}</li>`;
    list.querySelectorAll<HTMLElement>('[data-i]').forEach((b) => b.onclick = () => { const r = rows[+b.dataset.i!]; close(); r.run(); });
  };
  q.addEventListener('input', () => { sel_ = 0; render(); });
  q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { sel_ = Math.min(rows.length - 1, sel_ + 1); render(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel_ = Math.max(0, sel_ - 1); render(); e.preventDefault(); } else if (e.key === 'Enter' && rows[sel_]) { const r = rows[sel_]; close(); r.run(); } else if (e.key === 'Escape') close(); });
  pal.addEventListener('click', (e) => { if (e.target === pal) close(); });
  render(); q.focus();
}
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.body.classList.contains('in-app')) { e.preventDefault(); openPalette(); } });

function periodBar() {
  const p = S.period;
  const ys = S.years.slice(-6);
  const chip = (id: string, label: string) => `<button class="chip ${p.id === id ? 'on' : ''}" data-p="${id}">${label}</button>`;
  const iso = (day: number) => dayToDate(day).toISOString().slice(0, 10);
  return `<div class="pbar">
    <div class="chips" role="group" aria-label="${L('Період', 'Period')}">${chip('all', L('Весь час', 'All time'))}${ys.map((y) => chip('y' + y, String(y))).join('')}${chip('6m', L('6 міс', '6 mo'))}${chip('30d', L('Місяць', 'Month'))}${chip('7d', L('Тиждень', 'Week'))}<button class="chip ${p.id === 'custom' ? 'on' : ''}" data-p="custom">${L('Свій', 'Custom')}</button></div>
    <div class="pright">
      <div class="seg" role="group" aria-label="${L('Що рахувати', 'Content')}">${(['music', 'podcast', 'all'] as Kind[]).map((k) => `<button class="${S.kind === k ? 'on' : ''}" data-k="${k}">${{ music: L('Музика', 'Music'), podcast: L('Подкасти', 'Podcasts'), all: L('Все', 'All') }[k]}</button>`).join('')}</div>
    </div>
    <div class="custom ${p.id === 'custom' ? 'open' : ''}"><label class="mono ash">${L('з', 'from')} <input type="date" id="pf" min="${iso(S.firstDay)}" max="${iso(S.lastDay)}" value="${iso(p.from)}"></label><label class="mono ash">${L('по', 'to')} <input type="date" id="pt" min="${iso(S.firstDay)}" max="${iso(S.lastDay)}" value="${iso(p.to)}"></label></div>
    <div class="prange mono ash">${fmtDay(p.from)} — ${fmtDay(p.to)}${p.id === '6m' || p.id === '30d' || p.id === '7d' ? `, ${L('рахуємо від останнього запису в архіві', 'counted back from your last record')}` : ''}</div>
  </div>`;
}

function renderShell() {
  const s = sec(current);
  document.documentElement.style.setProperty('--acc', s.acc); setTint(s.tint);
  document.body.dataset.mood = current;
  host.innerHTML = `
  <div class="shell">
    <aside class="rail">
      <a class="mark big" href="#home" data-go="home">Heavy<b>ротація</b></a>
      ${profileCard()}
      <nav class="nav" aria-label="${L('Розділи', 'Sections')}">${navItems()}</nav>
      <div class="mode" role="group" aria-label="${L('Режим', 'Mode')}"><span>${L('Режим', 'Mode')}</span><button data-mode="serious" class="${kinActive() ? '' : 'on'}">${L('Серйозно', 'Serious')}</button><button data-mode="kin" class="${kinActive() ? 'on' : ''}">✠ ${L('Для своїх', 'Inner circle')}</button></div>
      <div class="rfoot">
        <div class="lang" role="group" aria-label="Language"><button data-l="uk" class="${lang === 'uk' ? 'on' : ''}">UA</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div>
        <button class="link" id="settings">${L('Налаштування', 'Settings')}</button>
      </div>
    </aside>
    <header class="mtop"><a class="mark" href="#home" data-go="home">H<b>R</b></a><span class="mcur mono">${lang === 'en' ? s.en : s.uk}</span><button class="burger" id="burger" aria-label="${L('Меню', 'Menu')}" aria-expanded="false"><i></i><i></i></button></header>
    <div class="main">
      <div class="sticky">${periodBar()}</div>
      <div id="view"></div>
      <div class="tank" aria-hidden="true"><canvas class="fishcv"></canvas></div>
      <footer class="afoot mono ash"><span>${esc(S.d.source)}, ${num(S.d.n)} ${plural(S.d.n, ['запис', 'записи', 'записів'], ['record', 'records'])}, ${fmtDay(S.firstDay)} — ${fmtDay(S.lastDay)}</span><span>${L('Дані живуть тільки в цьому браузері', 'Data lives only in this browser')}</span></footer>
    </div>
  </div>
  ${tabbar()}
  <div class="overnav" id="overnav" hidden>${profileCard()}<nav>${navItems()}</nav><div class="mode" role="group" aria-label="${L('Режим', 'Mode')}"><span>${L('Режим', 'Mode')}</span><button data-mode="serious" class="${kinActive() ? '' : 'on'}">${L('Серйозно', 'Serious')}</button><button data-mode="kin" class="${kinActive() ? 'on' : ''}">✠ ${L('Для своїх', 'Inner circle')}</button></div><div class="ofoot"><div class="lang"><button data-l="uk" class="${lang === 'uk' ? 'on' : ''}">UA</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div><button class="link" id="settings2">${L('Налаштування', 'Settings')}</button></div></div>`;
  wireShell();
  renderView(false);
}

function wireShell() {
  host.querySelectorAll<HTMLElement>('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go!); }));
  $$('.lang button', host).forEach((b) => b.onclick = () => { setLang(b.dataset.l as any); S.period = periodOf(S.period.id, S.period.from, S.period.to); emit(); renderShell(); });
  const burger = $('#burger'), over = $('#overnav');
  burger.onclick = () => { const open: boolean = over.hidden as boolean; over.hidden = !open; burger.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('nav-open', open); if (open) $$('.nitem', over).forEach((n, i) => { n.style.setProperty('--i', String(i)); }); };
  [$('#settings'), $('#settings2')].forEach((b) => b && (b.onclick = openSettings));
  $$('[data-mode]', host).forEach((b) => b.onclick = () => {
    if (b.dataset.mode === 'kin') { if (!kinUnlocked()) { openSecret(); return; } setMode('kin'); }
    else { setMode('serious'); if (current === 'kin') { current = 'home'; history.replaceState(null, '', '#home'); } }
    document.body.classList.remove('nav-open'); renderShell();
  });
  $$('#openpal, #openpal2', host).forEach((b) => b.onclick = () => { const over2 = $('#overnav'); if (over2 && !over2.hidden) burger.click(); openPalette(); });
  const b2 = $('#burger2'); if (b2) b2.onclick = () => burger.click();
  $$('.overnav .psearch', host).forEach((b) => b.onclick = () => { burger.click(); openPalette(); });
  wirePeriod();
}
function wirePeriod() {
  const bar = $('.sticky', host);
  $$('[data-p]', bar).forEach((b) => b.onclick = () => {
    const id = b.dataset.p!;
    if (id === 'custom') { const c = $('.custom', bar); c.classList.toggle('open'); return; }
    S.period = periodOf(id); refresh();
  });
  $$('[data-k]', bar).forEach((b) => b.onclick = () => { S.kind = b.dataset.k as Kind; refresh(); });
  const pf = $('#pf') as HTMLInputElement, pt = $('#pt') as HTMLInputElement;
  const apply = () => { if (!pf.value || !pt.value) return; const a = pf.value.split('-').map(Number), b = pt.value.split('-').map(Number); S.period = periodOf('custom', dateToDay(a[0], a[1] - 1, a[2]), dateToDay(b[0], b[1] - 1, b[2])); refresh(); };
  pf.onchange = apply; pt.onchange = apply;
}
function refresh() {
  emit();
  $$('.nav', host).forEach((n) => { n.innerHTML = navItems(); n.querySelectorAll<HTMLElement>('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go!); })); });
  $('.sticky', host).innerHTML = periodBar(); wirePeriod();
  renderView(true);
}

function go(id: string, push = true) {
  if (!VIEWS[id]) return;
  if (id === 'library') (window as any).__libNav?.();
  closeDetail(true);
  const over = $('#overnav'); if (over && !over.hidden) { over.hidden = true; document.body.classList.remove('nav-open'); $('#burger')?.setAttribute('aria-expanded', 'false'); }
  current = id; if (push) history.pushState(null, '', '#' + id);
  const s = sec(id);
  document.documentElement.style.setProperty('--acc', s.acc); setTint(s.tint);
  document.body.dataset.mood = id;
  $$('.nitem, .tab[data-go]', host).forEach((n) => n.classList.toggle('on', n.dataset.go === (['forecast', 'ask', 'game', 'relics'].includes(id) ? 'fun' : id)));
  const mc = $('.mcur'); if (mc) mc.textContent = lang === 'en' ? s.en : s.uk;
  renderView(true);
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}
(window as any).__go = go;

let viewToken = 0;
function renderView(animated: boolean) {
  const vh = $('#view', host); const v: View = VIEWS[current];
  const token = ++viewToken;
  const doRender = () => {
    if (token !== viewToken) return;
    disposeAll(); killMotion();
    vh.innerHTML = `<div class="vwrap mood-${current}${['forecast', 'ask', 'game', 'relics', 'wrapped', 'live'].includes(current) ? ' v2 v2l' : ''}">${v.html()}</div>`;
    const root = vh.firstElementChild as HTMLElement;
    try { v.mount?.(root); } catch (e) { console.error(e); }
    activate(root); hydrateCovers(root); bindRows(root);
    tilt(root, '.champ, .gcard, .specimen, .relic, .tarot, .omen, .wgroup, .pod, .fact, .season, .gauge');
    $$('[data-scramble]', root).forEach((el) => scramble(el));
    choreograph(root); cursor();
    const fc = document.querySelector<HTMLCanvasElement>('.fishcv'); if (fc && !fc.dataset.on) { fc.dataset.on = '1'; asciiFish(fc); }
  };
  if (animated) swap(vh, doRender, sec(current).tr || 'glitch'); else doRender();
}
export const rerender = () => renderView(false);
(window as any).__rerender = rerender;

function openSettings() {
  closeDetail(true);
  const html = `<div class="modal" role="dialog" aria-modal="true"><div class="mback"></div><div class="mcard frame hot small">
  <button class="mclose" aria-label="${L('Закрити', 'Close')}">✕</button>
  <h3 class="slav">${L('Налаштування', 'Settings')}</h3>
  <label class="set"><span><b>${L('Що вважати прослуховуванням', 'What counts as a play')}</b><i>${L('Spotify рахує від 30 секунд. Хвилини рахуються завжди.', 'Spotify counts from 30 s. Minutes always count.')}</i></span>
    <select id="minplay">${[0, 10000, 30000, 60000].map((v) => `<option value="${v}" ${S.minPlay === v ? 'selected' : ''}>${v ? '≥ ' + v / 1000 + ' ' + L('с', 's') : L('будь-яке', 'any')}</option>`).join('')}</select></label>
  <label class="set"><span><b>${L('Обкладинки зі Spotify', 'Covers from Spotify')}</b><i>${L('Підвантажує обкладинки треків з open.spotify.com. Вимкни, і замість них будуть згенеровані знаки.', 'Loads track covers from open.spotify.com. Off = generated sigils.')}</i></span><input type="checkbox" id="covers" ${S.covers ? 'checked' : ''}></label>
  <div class="setrow"><button class="ghost" id="newfile"><span class="x">✝</span>${L('Завантажити інший архів', 'Load another archive')}</button><button class="ghost" id="wipe"><span class="x">✕</span>${L('Стерти дані з браузера', 'Wipe data from browser')}</button></div>
  </div></div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  const m = $('.modal');
  const close = () => closeDetail();
  $('.mclose', m).onclick = close; $('.mback', m).onclick = close;
  ($('#minplay', m) as HTMLSelectElement).onchange = (e) => { S.minPlay = +(e.target as HTMLSelectElement).value; localStorage.setItem('ss.minPlay', String(S.minPlay)); emit(); renderView(false); };
  ($('#covers', m) as HTMLInputElement).onchange = (e) => { S.covers = (e.target as HTMLInputElement).checked; localStorage.setItem('ss.covers', S.covers ? '1' : '0'); renderView(false); };
  $('#wipe', m).onclick = async () => { closeDetail(true); if (await ask(L('Стерти завантажену історію з цього браузера?', 'Wipe the loaded history from this browser?'), L('Стерти', 'Wipe'), L('Ні', 'No'))) onResetCb(); };
  $('#newfile', m).onclick = () => { closeDetail(true); onResetCb(false); };
}
