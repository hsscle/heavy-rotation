import { L, lang } from '../i18n';
import { esc, $, $$, activate } from '../fx';
import { S, fmtDay, fmtTime, nameOf, subOf, dayToDate, dateToDay, dowShort } from '../data';
import { num, dur, pct, hydrateCovers, playsLabel } from '../fmt';
import { head, art, empty } from '../ui';
import { chart, C, grid, disposeAll, echarts } from '../charts';
import { detect } from '../devices';
import { tokenCascade } from '../devices2';
import { parse, run, defaultQ, metricOf, type Q, type Group } from '../query';

let lastText = '';
let builder: Q | null = null;
let askTok = 0;

function examples() {
  const d = S.d; const y = dayToDate(S.lastDay).getUTCFullYear();
  const a = d.artists.length ? d.artists[Math.min(d.artists.length - 1, 0)] : '';
  // pick a well-known artist from the data
  let best = 0; let bi = 0; const cnt = new Uint32Array(d.artists.length); for (let i = 0; i < d.n; i++) if (d.ar[i] >= 0) cnt[d.ar[i]]++; cnt.forEach((v, k) => { if (v > best) { best = v; bi = k; } });
  const A = d.artists[bi] || a;
  return (lang !== 'en' ? [`топ 10 треків вночі`, `скільки я слухав ${A} у ${y - 1}`, `коли я вперше слухав ${A}`, `що я слухав 14 лютого ${y - 1}`, `топ артистів по суботах`, `о котрій годині я слухаю ${A}`, `топ треків у грудні ${y - 1}`, `найбільше скіпів`] : [`top 10 tracks at night`, `how much did I listen to ${A} in ${y - 1}`, `when did I first listen to ${A}`, `what did I play 14 february ${y - 1}`, `top artists on saturdays`, `what time do I listen to ${A}`, `top tracks december ${y - 1}`, `most skips`]);
}

export const askView = {
  html() {
    const ex = examples();
    return `${head('VII', L('Спитай', 'Ask'), L('постав запитання своїй історії. Вона відповість.', 'ask your history a question. It will answer.'))}
    <div class="seance rv">
      <form id="askf" autocomplete="off"><input id="askq" class="askq" placeholder="${L('напр. «топ треків вночі у 2024»', 'e.g. “top tracks at night in 2024”')}" value="${esc(lastText)}" aria-label="${L('Запитання', 'Question')}"><button class="rite red" type="submit">${L('Спитати', 'Ask')}</button></form>
      <div class="exs">${ex.map((e) => `<button class="ex" data-ex="${esc(e)}">${esc(e)}</button>`).join('')}</div>
    </div>
    <div id="ans"></div>
    <details class="builder frame rv" ${builder ? 'open' : ''}><summary class="fhead"><div class="mono"><span class="idx">⚙</span>${L('Конструктор запитів: будь-яка комбінація фільтрів', 'Query builder: any combination of filters')}</div><span class="mono ash">▾</span></summary><div class="fbody" id="bld"></div></details>`;
  },
  mount(root: HTMLElement) {
    const f = $('#askf', root) as HTMLFormElement, inp = $('#askq', root) as HTMLInputElement;
    f.onsubmit = (e) => { e.preventDefault(); ask(root, inp.value); };
    $$('[data-ex]', root).forEach((b) => b.onclick = () => { inp.value = b.dataset.ex!; ask(root, inp.value); });
    if (lastText) ask(root, lastText);
    renderBuilder(root);
    ($('details.builder', root) as HTMLDetailsElement).addEventListener('toggle', () => { if (!builder) builder = defaultQ(); });
  },
};

function ask(root: HTMLElement, text: string) {
  lastText = text.trim(); if (!lastText) return;
  const p = parse(lastText); const host = $('#ans', root);
  if (!p.ok) { host.innerHTML = `<div class="answer rv"><p class="lux">${L('Дух мовчить. Спробуй інакше: назви артиста, рік, місяць, «вночі», «топ треків», «скільки», «коли вперше».', 'The spirit is silent. Try naming an artist, a year, a month, “at night”, “top tracks”, “how much”, “first time”.')}</p></div>`; activate(host); return; }
  const txt = lastText; host.innerHTML = ''; host.classList.add('typing'); const my = ++askTok;
  tokenCascade(host, txt, () => {
    if (my !== askTok) { host.classList.remove('typing'); return; }
    host.classList.remove('typing'); render(host, p.q, p.understood);
    const det = detect(txt, S.d.artists, L);
    host.insertAdjacentHTML('afterbegin', `<div class="scanq" aria-label="${L('Розпізнано', 'Recognised')}"><p class="qline">${det.html}</p></div>`);
  });
}

function render(host: HTMLElement, q: Q, understood: string[]) {
  disposeAll();
  const r = run(q); const d = S.d;
  const tag = understood.length ? `<div class="understood mono">${L('Зрозумів', 'Understood')}: ${understood.map((u) => `<span>${esc(u)}</span>`).join('')}</div>` : '';
  let body = '';
  if (!r.idx.length) body = empty(L('За цими умовами нічого не грало.', 'Nothing played under these conditions.'));
  else if (q.mode === 'first' || q.mode === 'last') {
    const i = q.mode === 'first' ? r.idx[0] : r.idx[r.idx.length - 1];
    const t = d.tr[i];
    body = `<p class="lux big">${q.mode === 'first' ? L('Вперше', 'First time') : L('Востаннє', 'Last time')}: <b>${fmtDay(d.day[i])}</b>, ${fmtTime(d.ts[i])}.</p>${t >= 0 ? `<button class="pair big" data-ent="track" data-id="${t}">${art('track', t, 56)}<span><b>${esc(nameOf('track', t))}</b><i>${esc(subOf('track', t))}</i></span></button>` : ''}
    <p class="ash">${L(`Відтоді: ${num(r.total.plays)} ${playsLabel(r.total.plays)}, ${dur(r.total.ms)}.`, `Overall: ${num(r.total.plays)} plays, ${dur(r.total.ms)}.`)}</p>`;
  } else if (q.mode === 'total') {
    body = `<div class="tall-wrap"><span class="tall" data-count="${Math.round(r.total.ms / 60000)}">0</span></div><p class="lux big">${L('хвилин', 'minutes')} · <b>${num(r.total.plays)}</b> ${playsLabel(r.total.plays)}${d.extended ? ` · ${pct(r.total.skips / Math.max(1, r.idx.length))} ${L('скіпів', 'skipped')}` : ''}</p>
      <p class="ash">${fmtDay(d.day[r.idx[0]])} — ${fmtDay(d.day[r.idx[r.idx.length - 1]])} · ${num(r.total.uniq)} ${L('різних треків', 'unique tracks')}</p>`;
  } else if (q.mode === 'day') {
    body = `<p class="lux big">${fmtDay(q.from)}: <b>${dur(r.total.ms)}</b>, ${num(r.idx.length)} ${L('записів', 'streams')}.</p><ol class="timeline">${r.idx.slice(0, 300).map((i) => { const t = d.tr[i]; return `<li><span class="mono ash">${fmtTime(d.ts[i])}</span>${t >= 0 ? `<button data-ent="track" data-id="${t}"><b>${esc(nameOf('track', t))}</b> <i>${esc(subOf('track', t))}</i></button>` : `<span>${esc(d.ep[i] >= 0 ? d.episodes[d.ep[i]].n : '—')}</span>`}${d.fl[i] & 1 ? `<em class="mono">skip</em>` : ''}</li>`; }).join('')}</ol>`;
  } else body = table(q, r.rows);
  host.innerHTML = `<div class="answer rv">${tag}${body}</div>`;
  activate(host); hydrateCovers(host);
  if (q.mode === 'top' && ['hour', 'dow', 'month', 'year'].includes(q.group)) drawChart(host, q, r.rows);
}

function table(q: Q, rows: ReturnType<typeof run>['rows']) {
  if (['hour', 'dow', 'month', 'year', 'day'].includes(q.group)) return `<div class="ch" id="qch" style="height:260px"></div>`;
  const mx = rows.length ? metricOf(rows[0], q.metric) || 1 : 1;
  return `<ol class="rank">${rows.map((r, i) => `<li class="rv" style="--i:${Math.min(i, 14)}"><button class="rrow" ${r.ent ? `data-ent="${r.ent}" data-id="${r.key}"` : ''}><span class="rn">${String(i + 1).padStart(2, '0')}</span>${r.ent ? art(r.ent as any, r.key, 40) : '<span></span>'}<span class="rname"><b>${esc(r.label)}</b>${r.sub ? `<i>${esc(r.sub)}</i>` : ''}<span class="rbar"><span style="width:${(metricOf(r, q.metric) / mx * 100).toFixed(1)}%"></span></span></span><span class="rv1">${q.metric === 'ms' ? dur(r.ms, true) : num(metricOf(r, q.metric))}<small>${q.metric === 'ms' ? num(r.plays) + ' ×' : dur(r.ms, true)}</small></span></button></li>`).join('')}</ol>`;
}
function drawChart(host: HTMLElement, q: Q, rows: ReturnType<typeof run>['rows']) {
  const el = $('#qch', host); if (!el) return;
  let data = rows;
  if (q.group === 'hour') { const m = new Map(rows.map((r) => [r.key, r])); data = [...Array(24).keys()].map((h) => m.get(h) || { key: h, label: String(h).padStart(2, '0') + ':00', sub: '', ms: 0, plays: 0, skips: 0, uniq: 0 }); }
  if (q.group === 'dow') { const m = new Map(rows.map((r) => [r.key, r])); data = [...Array(7).keys()].map((k) => m.get(k) || { key: k, label: dowShort(k), sub: '', ms: 0, plays: 0, skips: 0, uniq: 0 }); }
  chart(el, { grid: grid(), tooltip: { trigger: 'axis' }, xAxis: { type: 'category', data: data.map((r) => (q.group === 'dow' ? dowShort(r.key) : r.label)) }, yAxis: { type: 'value' },
    series: [{ type: 'bar', data: data.map((r) => (q.metric === 'ms' ? Math.round(r.ms / 60000) : metricOf(r, q.metric))), itemStyle: { color: C.bone2 }, emphasis: { itemStyle: { color: C.ember } }, barMaxWidth: 22 }] });
}

// ---------------- builder ----------------
function renderBuilder(root: HTMLElement) {
  const b = builder || defaultQ(); builder = b;
  const iso = (day: number) => dayToDate(day).toISOString().slice(0, 10);
  const groups: [Group, string][] = [['artist', L('Артист', 'Artist')], ['track', L('Трек', 'Track')], ['album', L('Альбом', 'Album')], ['show', L('Подкаст', 'Show')], ['hour', L('Година', 'Hour')], ['dow', L('День тижня', 'Weekday')], ['month', L('Місяць', 'Month')], ['year', L('Рік', 'Year')], ['platform', L('Пристрій', 'Device')], ['country', L('Країна', 'Country')], ['day', L('День', 'Day')]];
  const host = $('#bld', root);
  host.innerHTML = `<div class="bgrid">
    <label><span class="mono ash">${L('Групувати за', 'Group by')}</span><select id="qgrp">${groups.map(([g, l]) => `<option value="${g}" ${b.group === g ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label><span class="mono ash">${L('Міряти', 'Measure')}</span><select id="bm"><option value="ms" ${b.metric === 'ms' ? 'selected' : ''}>${L('хвилини', 'minutes')}</option><option value="plays" ${b.metric === 'plays' ? 'selected' : ''}>${L('прослуховування', 'plays')}</option><option value="skips" ${b.metric === 'skips' ? 'selected' : ''}>${L('скіпи', 'skips')}</option><option value="unique" ${b.metric === 'unique' ? 'selected' : ''}>${L('унікальні треки', 'unique tracks')}</option></select></label>
    <label><span class="mono ash">${L('Що', 'Content')}</span><select id="bk"><option value="music" ${b.kind === 'music' ? 'selected' : ''}>${L('музика', 'music')}</option><option value="podcast" ${b.kind === 'podcast' ? 'selected' : ''}>${L('подкасти', 'podcasts')}</option><option value="all" ${b.kind === 'all' ? 'selected' : ''}>${L('все', 'all')}</option></select></label>
    <label><span class="mono ash">${L('Ліміт', 'Limit')}</span><select id="bl">${[10, 15, 25, 50, 100, 200].map((n) => `<option ${b.limit === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label><span class="mono ash">${L('З', 'From')}</span><input type="date" id="bf" value="${iso(b.from)}" min="${iso(S.firstDay)}" max="${iso(S.lastDay)}"></label>
    <label><span class="mono ash">${L('По', 'To')}</span><input type="date" id="bt" value="${iso(b.to)}" min="${iso(S.firstDay)}" max="${iso(S.lastDay)}"></label>
    <label><span class="mono ash">${L('Години з', 'Hours from')}</span><input type="number" id="bh1" min="0" max="23" value="${b.hours ? b.hours[0] : 0}"></label>
    <label><span class="mono ash">${L('до', 'to')}</span><input type="number" id="bh2" min="0" max="23" value="${b.hours ? b.hours[1] : 23}"></label>
    <label class="wide"><span class="mono ash">${L('Артист містить', 'Artist contains')}</span><input id="ba" value="${esc(b.artistText)}" placeholder="…"></label>
    <label class="wide"><span class="mono ash">${L('Трек містить', 'Track contains')}</span><input id="btt" value="${esc(b.trackText)}" placeholder="…"></label>
    <label><span class="mono ash">${L('Скіпи', 'Skips')}</span><select id="bs"><option value="any">${L('всі', 'any')}</option><option value="only" ${b.skips === 'only' ? 'selected' : ''}>${L('тільки скіпнуті', 'skipped only')}</option><option value="none" ${b.skips === 'none' ? 'selected' : ''}>${L('без скіпів', 'no skips')}</option></select></label>
    <label><span class="mono ash">Shuffle</span><select id="bsh"><option value="any">${L('всі', 'any')}</option><option value="only" ${b.shuffle === 'only' ? 'selected' : ''}>${L('тільки shuffle', 'shuffle only')}</option><option value="none" ${b.shuffle === 'none' ? 'selected' : ''}>${L('без shuffle', 'no shuffle')}</option></select></label>
    <div class="wide dows"><span class="mono ash">${L('Дні тижня', 'Weekdays')}</span>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<label class="dchk"><input type="checkbox" value="${k}" ${!b.dows || b.dows.includes(k) ? 'checked' : ''}><span>${dowShort(k)}</span></label>`).join('')}</div>
  </div>
  <div class="bact"><button class="rite" id="brun">${L('Виконати', 'Run')}</button><button class="ghost" id="bcsv"><span class="x">⤓</span>CSV</button><button class="link" id="breset">${L('Скинути', 'Reset')}</button></div>
  <div id="bres"></div>`;
  const read = (): Q => {
    const v = (id: string) => ($('#' + id, host) as HTMLInputElement).value;
    const pd = (s: string, fb: number) => { const p = s.split('-').map(Number); return p.length === 3 && p.every((x) => !isNaN(x)) ? dateToDay(p[0], p[1] - 1, p[2]) : fb; };
    const h1 = Math.max(0, Math.min(23, +v('bh1') || 0)), h2 = Math.max(0, Math.min(23, isNaN(+v('bh2')) ? 23 : +v('bh2')));
    const dows = $$<HTMLInputElement>('.dchk input', host).filter((c) => c.checked).map((c) => +c.value);
    const from = pd(v('bf'), S.firstDay), to = pd(v('bt'), S.lastDay);
    return { ...b, group: v('qgrp') as Group, metric: v('bm') as any, kind: v('bk') as any, limit: +v('bl'), from: Math.min(from, to), to: Math.max(from, to), hours: h1 === 0 && h2 === 23 ? null : [h1, h2], dows: dows.length === 7 ? null : dows, artistText: v('ba'), trackText: v('btt'), skips: v('bs') as any, shuffle: v('bsh') as any, mode: 'top', artist: null, track: null };
  };
  $('#brun', host).onclick = () => { askTok++; builder = read(); render($('#bres', host), builder, []); };
  $('#breset', host).onclick = () => { builder = defaultQ(); renderBuilder(root); };
  $('#bcsv', host).onclick = () => {
    const q = read(); const r = run({ ...q, limit: 100000 });
    const rows = [['label', 'sub', 'minutes', 'plays', 'skips', 'unique_tracks'], ...r.rows.map((x) => [x.label, x.sub, (x.ms / 60000).toFixed(1), x.plays, x.skips, x.uniq])];
    const csv = '﻿' + rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `heavy-rotation-${q.group}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
}
export { echarts };
