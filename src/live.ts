// "Live" — Spotify Web API via Authorization Code + PKCE (no server needed).
// Works for up to 5 allow-listed users of the owner's Development Mode app.
import { L } from './i18n';
import { esc, $, $$, activate, toast } from './fx';
import { setCoverSearch } from './fmt';

const SCOPES = 'user-read-currently-playing user-read-recently-played user-top-read user-read-playback-state';
const K = { cid: 'ss.sp.cid', tok: 'ss.sp.tok', ver: 'ss.sp.ver' };
const redirectUri = () => location.origin + location.pathname;
export const clientId = () => localStorage.getItem(K.cid) || (import.meta as any).env?.VITE_SPOTIFY_CLIENT_ID || '';
interface Tok { access: string; refresh: string; exp: number }
const getTok = (): Tok | null => { try { return JSON.parse(localStorage.getItem(K.tok) || 'null'); } catch { return null; } };
const setTok = (t: Tok | null) => (t ? localStorage.setItem(K.tok, JSON.stringify(t)) : localStorage.removeItem(K.tok));
export const loggedIn = () => !!getTok();

const b64url = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function login() {
  const cid = clientId(); if (!cid) throw new Error('no client id');
  const ver = b64url(crypto.getRandomValues(new Uint8Array(48)).buffer);
  sessionStorage.setItem(K.ver, ver);
  const chal = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ver)));
  const u = new URL('https://accounts.spotify.com/authorize');
  Object.entries({ response_type: 'code', client_id: cid, scope: SCOPES, redirect_uri: redirectUri(), code_challenge_method: 'S256', code_challenge: chal }).forEach(([k, v]) => u.searchParams.set(k, v));
  location.href = u.toString();
}
/** Call on startup. Returns true if we just came back from Spotify. */
export async function handleRedirect(): Promise<boolean | string> {
  const p = new URLSearchParams(location.search);
  if (p.get('error')) { history.replaceState(null, '', redirectUri() + '#live'); return p.get('error')!; }
  const code = p.get('code'); if (!code) return false;
  const ver = sessionStorage.getItem(K.ver) || '';
  history.replaceState(null, '', redirectUri() + '#live');
  try {
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), client_id: clientId(), code_verifier: ver }) });
    const j = await r.json(); if (!r.ok) return j.error_description || j.error || 'token error';
    setTok({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000 - 60000 }); enableCoverSearch();
    return true;
  } catch (e: any) { return e.message || 'network'; }
}
async function token(): Promise<string | null> {
  const t = getTok(); if (!t) return null;
  if (Date.now() < t.exp) return t.access;
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: clientId() }) });
  if (!r.ok) { setTok(null); return null; }
  const j = await r.json(); setTok({ access: j.access_token, refresh: j.refresh_token || t.refresh, exp: Date.now() + j.expires_in * 1000 - 60000 }); return j.access_token;
}
async function api(path: string) {
  const tk = await token(); if (!tk) throw new Error('auth');
  const r = await fetch('https://api.spotify.com/v1' + path, { headers: { Authorization: 'Bearer ' + tk } });
  if (r.status === 204) return null;
  if (r.status === 401) { setTok(null); throw new Error('auth'); }
  if (r.status === 403) throw new Error('forbidden');
  if (r.status === 429) throw new Error('rate');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}
export const logout = () => { setTok(null); setCoverSearch(null); };
/** covers and artist photos through the Web API, available once someone has logged in */
export function enableCoverSearch() {
  if (!getTok()) return;
  setCoverSearch(async (e, name, artist) => {
    try {
      const q = e === 'artist' ? `artist:${name}` : e === 'album' ? `album:${name}${artist ? ` artist:${artist}` : ''}` : `track:${name}${artist ? ` artist:${artist}` : ''}`;
      const j = await api(`/search?type=${e}&limit=1&q=${encodeURIComponent(q)}`);
      const it = j?.[e + 's']?.items?.[0]; if (!it) return null;
      const imgs = e === 'track' ? it.album?.images : it.images; return imgs?.[1]?.url || imgs?.[0]?.url || null;
    } catch (err) { if (String((err as Error).message) === 'rate') throw 'rate'; return null; }
  });
}
enableCoverSearch();

// ---------------------------------------------------------------- UI
let range: 'short_term' | 'medium_term' | 'long_term' = 'short_term';
let poll = 0;
const img = (arr: any[] | undefined, size = 64) => { const u = arr?.length ? (arr.find((i: any) => i.width && i.width <= 320) || arr[0]).url : ''; return u ? `<img src="${esc(u)}" alt="" width="${size}" height="${size}" loading="lazy">` : `<span class="noimg" style="width:${size}px;height:${size}px"></span>`; };
const ago = (iso: string) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? L('щойно', 'just now') : m < 60 ? `${m} ${L('хв тому', 'min ago')}` : m < 1440 ? `${Math.round(m / 60)} ${L('год тому', 'h ago')}` : `${Math.round(m / 1440)} ${L('дн тому', 'd ago')}`; };

export function liveHTML() {
  const cid = clientId();
  if (!cid) return `<div class="live-setup frame rv"><div class="fbody">
    <h3 class="slav">${L('Підключення Spotify', 'Connect Spotify')}</h3>
    <p>${L('Один раз власник сайту створює безкоштовний застосунок на <b>developer.spotify.com</b> (потрібен Premium) і вставляє сюди його Client ID. Далі до 5 людей, яких він додасть у налаштуваннях застосунку, зможуть заходити через Spotify.', 'The site owner creates a free app at <b>developer.spotify.com</b> (Premium required) once and pastes its Client ID here. Then up to 5 people added in the app settings can log in.')}</p>
    <ol class="steps2"><li>${L('Dashboard → Create app. Назва будь-яка.', 'Dashboard → Create app. Any name.')}</li><li>${L('Redirect URI (скопіюй точно):', 'Redirect URI (copy exactly):')} <code>${esc(redirectUri())}</code></li><li>${L('Галочка «Web API», зберегти.', 'Tick “Web API”, save.')}</li><li>${L('Settings → User Management: додай пошти друзів (до 5).', 'Settings → User Management: add friends’ emails (up to 5).')}</li><li>${L('Скопіюй Client ID сюди:', 'Paste the Client ID here:')}</li></ol>
    <form id="cidf" class="cidf"><input id="cid" placeholder="Client ID" autocomplete="off" spellcheck="false"><button class="rite" type="submit">${L('Зберегти', 'Save')}</button></form></div></div>`;
  if (!loggedIn()) return `<div class="live-login rv"><div class="eq" aria-hidden="true">${'<i></i>'.repeat(9)}</div><h3 class="slav">${L('Твоя музика наживо', 'Your music, live')}</h3><p>${L('Що грає зараз, що грало щойно, і твої топи за 4 тижні, пів року та рік просто зі Spotify. Без архіву.', 'What’s playing now, what just played, your tops for 4 weeks, 6 months and a year, straight from Spotify. No archive needed.')}</p><button class="rite red" id="splogin">${L('Увійти через Spotify', 'Log in with Spotify')}</button><p class="mono ash">${L('Працює тільки для акаунтів, доданих власником сайту (до 5).', 'Only for accounts the site owner added (up to 5).')}</p><button class="link" id="cidreset">${L('Змінити Client ID', 'Change Client ID')}</button></div>`;
  return `<div class="live">
    <div id="now" class="now frame hot rv"><div class="fbody"><span class="mono ash">${L('Підключаюсь…', 'Connecting…')}</span></div></div>
    <div class="tools rv"><div class="seg big">${(['short_term', 'medium_term', 'long_term'] as const).map((r) => `<button data-r="${r}" class="${range === r ? 'on' : ''}">${{ short_term: L('4 тижні', '4 weeks'), medium_term: L('6 місяців', '6 months'), long_term: L('Рік', 'Year') }[r]}</button>`).join('')}</div><button class="link" id="splogout">${L('Вийти', 'Log out')}</button></div>
    <div class="two"><section class="frame rv"><div class="fhead"><div class="mono"><span class="idx">♛</span>${L('Топ артистів', 'Top artists')}</div></div><div class="fbody" id="lta"></div></section><section class="frame rv"><div class="fhead"><div class="mono"><span class="idx">♪</span>${L('Топ треків', 'Top tracks')}</div></div><div class="fbody" id="ltt"></div></section></div>
    <section class="frame rv"><div class="fhead"><div class="mono"><span class="idx">⟲</span>${L('Нещодавно грало', 'Recently played')}</div></div><div class="fbody" id="lrp"></div></section>
  </div>`;
}

export function liveMount(root: HTMLElement) {
  clearInterval(poll);
  const f = $('#cidf', root) as HTMLFormElement | null;
  if (f) f.onsubmit = (e) => { e.preventDefault(); const v = ($('#cid', root) as HTMLInputElement).value.trim(); if (/^[a-f0-9]{32}$/i.test(v)) { localStorage.setItem(K.cid, v); rerender(root); } else ($('#cid', root) as HTMLInputElement).setCustomValidity(L('Client ID — це 32 символи 0-9 і a-f', 'Client ID is 32 hex characters')), ($('#cid', root) as HTMLInputElement).reportValidity(); };
  const lb = $('#splogin', root); if (lb) lb.onclick = () => login().catch(() => toast('Client ID?', 'bad'));
  const cr = $('#cidreset', root); if (cr) cr.onclick = () => { localStorage.removeItem(K.cid); rerender(root); };
  if (!loggedIn()) return;
  $('#splogout', root).onclick = () => { logout(); rerender(root); };
  $$('[data-r]', root).forEach((b) => b.onclick = () => { range = b.dataset.r as any; $$('[data-r]', root).forEach((x) => x.classList.toggle('on', x === b)); tops(root); });
  const fail = (e: any, el: HTMLElement) => { el.innerHTML = `<p class="mono ash">${e.message === 'forbidden' ? L('Spotify не пустив: цей акаунт не доданий у застосунок власника (User Management).', 'Spotify refused: this account is not on the owner’s allow-list.') : e.message === 'auth' ? L('Сесія закінчилась. Увійди ще раз.', 'Session expired. Log in again.') : e.message === 'rate' ? L('Забагато запитів. Спробуй за хвилину.', 'Too many requests. Try in a minute.') : L('Не вдалося отримати дані.', 'Could not load data.')}</p>`; if (e.message === 'auth') rerender(root); };
  const now = async () => {
    const el = $('#now', root); if (!el || !document.body.contains(el)) { clearInterval(poll); return; }
    try {
      const [me, cur] = await Promise.all([api('/me').catch(() => null), api('/me/player/currently-playing')]);
      const it = cur?.item; const fb = $('.fbody', el);
      fb.innerHTML = it ? `<div class="nowp">${img(it.album?.images, 120)}<div><span class="mono red">${cur.is_playing ? '● ' + L('Зараз грає', 'Now playing') : '❚❚ ' + L('На паузі', 'Paused')}${me?.display_name ? ' · ' + esc(me.display_name) : ''}</span><h3>${esc(it.name)}</h3><p>${esc((it.artists || []).map((a: any) => a.name).join(', '))}</p><div class="pbar2"><span style="width:${((cur.progress_ms || 0) / (it.duration_ms || 1) * 100).toFixed(1)}%"></span></div></div><div class="eq ${cur.is_playing ? '' : 'stop'}" aria-hidden="true">${'<i></i>'.repeat(7)}</div></div>` : `<span class="mono ash">${L('Зараз нічого не грає. Тиша теж музика.', 'Nothing playing. Silence is music too.')}${me?.display_name ? ' · ' + esc(me.display_name) : ''}</span>`;
    } catch (e) { fail(e, $('.fbody', el)); clearInterval(poll); }
  };
  now(); poll = window.setInterval(now, 15000);
  tops(root);
  api('/me/player/recently-played?limit=50').then((j) => { const el = $('#lrp', root); if (!el) return; el.innerHTML = `<ol class="reel">${(j?.items || []).map((x: any) => `<li><span class="mono">${ago(x.played_at)}</span><span class="lt">${img(x.track.album?.images, 34)}<span><b>${esc(x.track.name)}</b><i>${esc(x.track.artists.map((a: any) => a.name).join(', '))}</i></span></span></li>`).join('')}</ol>`; }).catch((e) => fail(e, $('#lrp', root)));
}
function tops(root: HTMLElement) {
  const ta = $('#lta', root), tt = $('#ltt', root);
  api(`/me/top/artists?time_range=${range}&limit=20`).then((j) => { ta.innerHTML = `<ol class="loops">${(j?.items || []).map((a: any, i: number) => `<li><span class="lrow"><span class="rn">${String(i + 1).padStart(2, '0')}</span>${img(a.images, 40)}<span><b>${esc(a.name)}</b></span></span></li>`).join('')}</ol>`; activate(ta); }).catch(() => { ta.innerHTML = `<p class="mono ash">—</p>`; });
  api(`/me/top/tracks?time_range=${range}&limit=20`).then((j) => { tt.innerHTML = `<ol class="loops">${(j?.items || []).map((t: any, i: number) => `<li><span class="lrow"><span class="rn">${String(i + 1).padStart(2, '0')}</span>${img(t.album?.images, 40)}<span><b>${esc(t.name)}</b><i>${esc(t.artists.map((a: any) => a.name).join(', '))}</i></span></span></li>`).join('')}</ol>`; activate(tt); }).catch(() => { tt.innerHTML = `<p class="mono ash">—</p>`; });
}
function rerender(root: HTMLElement) { root.innerHTML = liveHTML(); activate(root); liveMount(root); }
