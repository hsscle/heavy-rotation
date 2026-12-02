import { L } from '../i18n';
import { esc, $, activate } from '../fx';
import { S, rangeIdx, fmtDay, fmtTime, nameOf, subOf, dayToDate, dateToDay, dowName } from '../data';
import { dur, hydrateCovers, num } from '../fmt';
import { head, art, empty } from '../ui';
import { peelDrag, peelAway } from '../devices2';

let pick = 0;

function dayBlock(day: number) {
  const d = S.d; const idx = rangeIdx(day, day, 'all');
  if (!idx.length) return `<div class="film-empty"><p class="lux">${fmtDay(day)}</p>${empty(L('Цього дня тиша. Може, ти жив повним життям.', 'Silence that day. Maybe you were living life.'))}</div>`;
  let ms = 0; const ac = new Map<number, number>(); for (const i of idx) { ms += d.ms[i]; if (d.ar[i] >= 0) ac.set(d.ar[i], (ac.get(d.ar[i]) || 0) + d.ms[i]); }
  const topA = [...ac.entries()].sort((a, b) => b[1] - a[1])[0];
  return `<div class="film">
    <div class="film-head"><span class="mono">${dowName(d.dow[idx[0]])}</span><h3 class="lux">${fmtDay(day)}</h3><p>${L(`${dur(ms)} музики, ${num(idx.length)} записів.`, `${dur(ms)} of music, ${num(idx.length)} streams.`)} ${topA ? L(`Головний голос дня: <button class="inl" data-ent="artist" data-id="${topA[0]}">${esc(nameOf('artist', topA[0]))}</button>.`, `Voice of the day: <button class="inl" data-ent="artist" data-id="${topA[0]}">${esc(nameOf('artist', topA[0]))}</button>.`) : ''}</p></div>
    <div class="tape" aria-hidden="true">${Array.from(idx).map((i) => { const t = new Date(d.ts[i]); const m = t.getHours() * 60 + t.getMinutes(); return `<i class="${d.fl[i] & 1 ? 'sk' : ''}" style="left:${(m / 1440 * 100).toFixed(2)}%;width:${Math.max(0.12, d.ms[i] / 864e3).toFixed(2)}%"></i>`; }).join('')}${[0, 6, 12, 18].map((h) => `<span style="left:${h / 24 * 100}%">${String(h).padStart(2, '0')}</span>`).join('')}</div>
    <ol class="reel">${Array.from(idx.slice(0, 400)).map((i, k) => { const t = d.tr[i]; return `<li class="rv" style="--i:${Math.min(k, 20)}"><span class="mono">${fmtTime(d.ts[i])}</span>${t >= 0 ? `<button data-ent="track" data-id="${t}">${art('track', t, 34)}<span><b>${esc(nameOf('track', t))}</b><i>${esc(subOf('track', t))} · ${dur(d.ms[i], true)}</i></span></button>` : `<span class="ep"><b>${esc(d.ep[i] >= 0 ? d.episodes[d.ep[i]].n : '—')}</b><i>${esc(d.sh[i] >= 0 ? d.shows[d.sh[i]] : '')}</i></span>`}${d.fl[i] & 1 ? '<em class="mono">skip</em>' : ''}</li>`; }).join('')}</ol>
  </div>`;
}

export const machineView = {
  html() {
    if (!pick || pick < S.firstDay || pick > S.lastDay) pick = S.lastDay;
    const iso = (day: number) => dayToDate(day).toISOString().slice(0, 10);
    const dt = dayToDate(S.lastDay);
    // this day in previous years
    const past: number[] = []; for (let y = dt.getUTCFullYear() - 1; y >= dayToDate(S.firstDay).getUTCFullYear(); y--) { const dd = dateToDay(y, dt.getUTCMonth(), dt.getUTCDate()); if (dd >= S.firstDay) past.push(dd); }
    return `${head('VIII', L('Машина часу', 'Time machine'), L('вибери будь-який день і подивись, що тоді грало', 'pick any day and see what was playing'))}
    <div class="tm-ctrl rv">
      <button class="ghost" id="tmprev" aria-label="${L('Попередній день', 'Previous day')}">←</button>
      <input type="date" id="tmd" value="${iso(pick)}" min="${iso(S.firstDay)}" max="${iso(S.lastDay)}">
      <button class="ghost" id="tmnext" aria-label="${L('Наступний день', 'Next day')}">→</button>
      <button class="rite" id="tmrand">${L('Випадковий день', 'Random day')}</button>
    </div>
    ${past.length ? `<div class="onthisday rv"><span class="mono ash">${L(`${fmtDay(S.lastDay, false)} у минулі роки`, `${fmtDay(S.lastDay, false)} in past years`)}:</span>${past.map((dd) => `<button class="chip" data-day="${dd}">${dayToDate(dd).getUTCFullYear()}</button>`).join('')}</div>` : ''}
    <div id="tmday">${dayBlock(pick)}</div>`;
  },
  mount(root: HTMLElement) {
    const inp = $('#tmd', root) as HTMLInputElement;
    const h = $('#tmday', root);
    const sky = () => { const d = S.d; const idx = rangeIdx(pick, pick, 'all'); const hr = new Float64Array(24); for (const i of idx) hr[d.hour[i]] += d.ms[i]; let pk = 12; hr.forEach((v, k) => { if (v > hr[pk]) pk = k; }); root.style.setProperty('--dusk', String(Math.abs(pk - 13) / 11)); root.dataset.hour = String(pk); };
    const show = (day: number, anim = true) => { const old = h.querySelector('.film')?.outerHTML || ''; pick = Math.max(S.firstDay, Math.min(S.lastDay, day)); inp.value = dayToDate(pick).toISOString().slice(0, 10);
      h.innerHTML = dayBlock(pick); activate(h); hydrateCovers(h); sky(); peelDrag(h, () => dayBlock(Math.min(S.lastDay, pick + 1)), () => show(pick + 1, false)); if (anim && old) peelAway(h, old); };
    sky(); peelDrag(h, () => dayBlock(Math.min(S.lastDay, pick + 1)), () => show(pick + 1, false));
    inp.onchange = () => { const p = inp.value.split('-').map(Number); if (p.length === 3) show(dateToDay(p[0], p[1] - 1, p[2])); };
    $('#tmprev', root).onclick = () => show(pick - 1); $('#tmnext', root).onclick = () => show(pick + 1);
    $('#tmrand', root).onclick = () => { const d = S.d; show(d.day[Math.floor(Math.random() * d.n)]); };
    root.querySelectorAll<HTMLElement>('[data-day]').forEach((b) => b.onclick = () => show(+b.dataset.day!));
  },
};
