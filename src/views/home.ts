// Home: the period at a glance, built around real covers.
import { L } from '../i18n';
import { esc, $$ } from '../fx';
import { S, tot, agg, top, nameOf, subOf, byDay, sel, rangeIdx, aggregate, fmtDay, dayToDate, dateToDay } from '../data';
import { num, dur, pct } from '../fmt';
import { art, empty } from '../ui';
import { gsap } from '../motion';
import { kinBanner } from '../friends';

export const homeView = {
  html() {
    const t = tot(); if (!t.streams) return `<div class="v2">${empty()}</div>`;
    const A = top(agg('artist'), 'ms', 6), T = top(agg('track'), 'plays', 10), one = A[0];
    const d = S.d; const firstDay = one && S.artistFirst[one.id] >= 0 ? d.day[S.artistFirst[one.id]] : -1;
    // activity: last up to 53 weeks of the period, Monday-aligned
    const bd = byDay(sel()); const end = S.period.to; let start = Math.max(S.period.from, end - 364); const dow = (dayToDate(start).getUTCDay() + 6) % 7; start -= dow;
    const mx = Math.max(1, ...[...bd.values()]); const cells: string[] = [];
    for (let day = start; day <= end; day++) { const v = bd.get(day) || 0; cells.push(`<i title="${fmtDay(day)} · ${dur(v)}" style="--v:${(v / mx).toFixed(3)}" class="${day < S.period.from ? 'out' : ''}"></i>`); }
    // on this day, a year earlier than the last record
    const L0 = dayToDate(S.lastDay); const ago = dateToDay(L0.getUTCFullYear() - 1, L0.getUTCMonth(), L0.getUTCDate());
    const agoT = ago >= S.firstDay ? top(aggregate(rangeIdx(ago, ago, 'music'), 'track'), 'plays', 4) : [];
    const kb = kinBanner();
    return `<div class="v2 home">
    ${kb ? `<button class="kbanner" onclick="window.__go('kin')"><span>✠</span><span>${kb}</span><em>${L('ще від друзів', 'more from friends')} →</em></button>` : ''}
    ${one ? `<section class="hh v2-bleed" data-open="artist" data-id="${one.id}"><div class="hh-bg">${art('artist', one.id, 400)}</div><div class="hh-in">
      <div class="hh-cover">${art('artist', one.id, 420)}</div>
      <div class="hh-txt"><span class="v2-kick">${L('№1 за період', '#1 this period')} · ${esc(S.period.label)}</span><h1>${esc(nameOf('artist', one.id))}</h1>
      <p class="hh-line">${dur(one.ms)} ${L('разом', 'together')} · ${pct(one.ms / t.ms, 1)} ${L('усього, що ти слухав', 'of everything you played')}${firstDay >= 0 ? ` · ${L('знайомі з', 'since')} ${fmtDay(firstDay)}` : ''}</p>
      <span class="v2-play">${L('Відкрити сторінку', 'Open page')} →</span></div></div></section>` : ''}
    <section class="hn">
      ${[[num(Math.round(t.ms / 60000)), L('хвилин', 'minutes')], [num(t.plays), L('прослуховувань', 'plays')], [num(t.artists), L('артистів', 'artists')], [`${num(t.activeDays)}<small>/${num(t.days)}</small>`, L('днів з музикою', 'days with music')]].map(([v, l], k) => `<div style="--k:${k}"><b>${v}</b><span>${l}</span></div>`).join('')}
    </section>
    <section class="hs"><div class="hs-h"><h2>${L('Артисти', 'Artists')}</h2><a href="#library" data-go="library">${L('Уся бібліотека', 'Whole library')} →</a></div>
      <div class="hrow">${A.slice(1, 6).map((r, k) => `<button class="hc" data-open="artist" data-id="${r.id}"><span class="hc-img">${art('artist', r.id, 260)}<em>${k + 2}</em></span><b>${esc(nameOf('artist', r.id))}</b><i>${dur(r.ms, true)}</i></button>`).join('')}</div></section>
    <section class="hs"><div class="hs-h"><h2>${L('Треки', 'Tracks')}</h2></div>
      <ol class="tl two">${T.map((r, n) => `<li><button data-open="track" data-id="${r.id}"><span class="tl-n">${n + 1}</span>${art('track', r.id, 56)}<span class="tl-t"><b>${esc(nameOf('track', r.id))}</b><i>${esc(subOf('track', r.id))}</i></span><span class="tl-v">${num(r.plays)} ×<i>${dur(r.ms, true)}</i></span></button></li>`).join('')}</ol></section>
    <section class="hs"><div class="hs-h"><h2>${L('Активність', 'Activity')}</h2><span class="hs-note">${L('кожна клітинка — день; що яскравіше, то більше музики', 'each cell is a day; brighter means more music')}</span></div>
      <div class="hact"><div class="hact-g">${cells.join('')}</div></div></section>
    ${agoT.length ? `<section class="hs"><div class="hs-h"><h2>${L('Рік тому в цей день', 'A year ago today')}</h2><span class="hs-note">${fmtDay(ago)}</span></div><div class="hrow sm">${agoT.map((r) => `<button class="hc" data-open="track" data-id="${r.id}"><span class="hc-img">${art('track', r.id, 200)}</span><b>${esc(nameOf('track', r.id))}</b><i>${esc(subOf('track', r.id))}</i></button>`).join('')}</div></section>` : ''}
    </div>`;
  },
  mount(root: HTMLElement) {
    $$('[data-open]', root).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); (window as any).__open(b.dataset.open, +b.dataset.id!); }));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // hero: the cover opens like a shutter, the name rises, numbers count in
    gsap.fromTo(root.querySelector('.hh-cover'), { clipPath: 'inset(50% 0 50% 0)', scale: 1.2 }, { clipPath: 'inset(0% 0 0% 0)', scale: 1, duration: 1.1, ease: 'expo.out' });
    gsap.fromTo(root.querySelectorAll('.hh-txt > *'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.09, duration: 0.8, ease: 'expo.out', delay: 0.25 });
    gsap.fromTo(root.querySelectorAll('.hc'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.7, ease: 'expo.out', delay: 0.4 });
    gsap.fromTo(root.querySelectorAll('.hact-g i'), { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: { each: 0.002, from: 'start' }, delay: 0.5 });
  },
};
