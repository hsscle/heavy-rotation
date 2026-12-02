import './style.css';
import './app.css';
import './v2.css';
import { startBackground, traceryLayer, bg } from './bg';
import { L, lang, setLang } from './i18n';
import { $, $$, esc, activate, scramble } from './fx';
import { idbGet, idbSet, idbDel } from './idb';
import type { Dataset, WorkerOut } from './types';
import { init } from './data';
import { mountApp } from './app';
import { openSecret, restoreKin } from './friends';
import { handleRedirect, liveHTML, liveMount } from './live';
import ParseWorker from './worker?worker&inline';
import { choreograph, cursor, killMotion, gsap } from './motion';
import { rotationLog, drawEye, scanEye, scribble, SCRIBBLE, REGS, EYE } from './protocol';
import { icon } from './icons';

document.documentElement.lang = lang;
document.body.insertAdjacentHTML('afterbegin', `<canvas id="bg" aria-hidden="true"></canvas>${traceryLayer()}<div class="scan" aria-hidden="true"></div>`);
startBackground($('#bg') as HTMLCanvasElement);
const app = $('#app');

let worker: Worker | null = null;
function getWorker() {
  if (!worker) worker = new ParseWorker();
  return worker;
}

export function showLoader(pct: number, msg: string) {
  let el = $('.loader');
  if (!el) {
    document.body.insertAdjacentHTML('beforeend', `<div class="loader" role="status" aria-live="polite"><div class="log" id="llog" aria-hidden="true"></div><div class="box ko"><div class="ld-n"><span class="tall pct">0</span>${SCRIBBLE}</div><div class="bar"><i style="width:0"></i></div><div class="msg"></div></div>${REGS}</div>`);
    el = $('.loader');
    rotationLog($('#llog'), L('розпаковую|читаю json|ts|ms_played|track|artist|album|skip|shuffle|offline|platform|country|reason_end|рахую години|петлі|ночі', 'unzipping|reading json|ts|ms_played|track|artist|album|skip|shuffle|offline|platform|country|reason_end|counting hours|loops|nights').split('|'), 20);
    scribble($('.ld-n path') as any, 0.3);
  }
  $('.pct', el).textContent = Math.round(pct) + '%';
  ($('.bar i', el) as HTMLElement).style.width = pct + '%';
  $('.msg', el).textContent = msg;
  bg.heat = pct / 100;
}
const hideLoader = () => { $('.loader')?.remove(); bg.heat = 0; };

function run(msg: any, transfer: Transferable[] = []) {
  return new Promise<Dataset>((res, rej) => {
    const w = getWorker();
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data;
      if (m.type === 'progress') showLoader(m.pct, m.msg);
      else if (m.type === 'done') res(m.data);
      else rej(new Error(m.msg));
    };
    w.onerror = (e) => rej(new Error(e.message || 'Worker error'));
    w.postMessage(msg, transfer);
  });
}

async function load(kind: 'files' | 'demo', files?: File[]) {
  $('.err')?.remove();
  try {
    showLoader(1, L('Відкриваю архів…', 'Opening the archive…'));
    let d: Dataset;
    if (kind === 'demo') d = await run({ type: 'demo' });
    else {
      const bufs = await Promise.all(files!.map(async (f) => ({ name: f.name, buf: await f.arrayBuffer() })));
      d = await run({ type: 'parse', files: bufs }, bufs.map((b) => b.buf));
    }
    await idbSet('dataset', d);
    hideLoader();
    start(d);
  } catch (e: any) {
    hideLoader();
    const host = $('.hero-actions');
    host?.insertAdjacentHTML('afterend', `<div class="err" role="alert"><b>${L('Не вийшло прочитати архів.', 'Could not read the archive.')}</b> ${esc(e.message || e)}</div>`);
  }
}

function start(d: Dataset) {
  init(d);
  mountApp(app, { onReset: async (wipe = true) => { if (wipe) await idbDel('dataset'); location.hash = ''; renderLanding(); } });
}

function ringText(text: string) {
  return `<svg class="ring" viewBox="0 0 400 400" aria-hidden="true"><defs><path id="rp" d="M200 200 m-188 0 a188 188 0 1 1 376 0 a188 188 0 1 1 -376 0"/></defs><text><textPath href="#rp">${esc(text)}</textPath></text></svg>`;
}

export function renderLanding() {
  killMotion();
  document.body.classList.remove('in-app');
  const ring = L('Перетягни сюди свій архів ✝ zip або json ✝ ', 'Drag your archive here ✝ zip or json ✝ ').repeat(3);
  app.innerHTML = `
  <main class="proto">
    <section class="p-hero">
      <div class="log" id="plog" aria-hidden="true"></div>
      <header class="p-top"><span class="mark">H<b>R</b></span><div class="lang" role="group" aria-label="Language"><button data-l="uk" class="${lang === 'uk' ? 'on' : ''}">UA</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div></header>
      <div class="p-left">
      <h1 class="p-title" aria-label="Heavy Rotation"><span class="en ko">Heavy</span><span class="ua ko">${L('ротація', 'rotation')}</span></h1>
      <div class="p-lede ko"><p>${L('Spotify пам’ятає кожен твій трек. Кинь архів в око, і ми прочитаємо цей протокол до останнього рядка: години, петлі, нічні звички, забуті хіти і фільм-підсумок за будь-який рік.', 'Spotify remembers every track. Drop your archive into the eye and we read the whole protocol: hours, loops, night habits, forgotten hits and a recap film for any year.')}</p></div>
      <div class="p-score ko"><div class="n"><span>${L('Нуль', 'Zero')}</span>${SCRIBBLE}</div><em>${L('байтів, що покидають твій браузер', 'bytes that leave your browser')}</em></div>
      </div>
      <button class="p-eye" id="drop" aria-label="${L('Вибрати файл архіву', 'Choose archive file')}">${EYE(L('Зіниця · ти', 'Pupil · you'), [L('Кинь zip в око', 'Drop the zip in the eye'), L('Обробка у браузері', 'Processed in your browser')])}</button>
      <input type="file" id="file" accept=".zip,.json,application/zip,application/json" multiple hidden>
      <div class="hero-actions p-acts"><button class="rite" id="pick">${L('Відкрити архів', 'Open archive')}</button><button class="ghost" id="demo">${L('Демо', 'Demo')}</button><button class="ghost" id="golive">Spotify</button></div>
      ${REGS}
    </section>
    <section class="p-steps">
      <h2 class="ko"><span class="en">${L('Як отримати', 'How to get')}</span> <span class="ua">${L('архів', 'the archive')}</span></h2>
      <ol>
        <li><b>1</b><p>${L('Відкрий <u>spotify.com/account/privacy</u> у браузері, не в застосунку.', 'Open <u>spotify.com/account/privacy</u> in a browser, not the app.')}</p></li>
        <li><b>2</b><p>${L('Постав галочку «Розширена історія прослуховувань» (Extended streaming history) і натисни «Запросити дані». Звичайні дані акаунта теж підійдуть, але там лише останній рік.', 'Tick Extended streaming history and press Request data. Basic account data works too, but only covers the last year.')}</p></li>
        <li><b>3</b><p>${L('Підтверди запит у листі. Архів прийде на пошту, часто за день, максимум за 30. Кидай zip сюди, розпаковувати не треба.', 'Confirm by email. The archive arrives by mail, often within a day, at most 30. Drop the zip here, no need to unzip.')}</p></li>
      </ol>
    </section>
    <footer class="foot"><span>${L('Не пов’язано зі Spotify AB.', 'Not affiliated with Spotify AB.')}</span><button class="sigil" id="sigil" aria-label="${L('Секрет', 'Secret')}" title="?">✠</button></footer>
  </main>`;
  rotationLog($('#plog'), L('The Plastic Echo|Lights Avenue|41×|03:12|Static Machines|вночі|350 год|скіп|повтор|02:47|shuffle|1 611×|офлайн|23:58|Neon Rivers|Sugar Glow', 'The Plastic Echo|Lights Avenue|41×|03:12|Static Machines|at night|350 h|skip|repeat|02:47|shuffle|1,611×|offline|23:58|Neon Rivers|Sugar Glow').split('|'), innerWidth < 760 ? 22 : 18);
  requestAnimationFrame(() => { const cv = $('.eyecv') as HTMLCanvasElement; if (cv) drawEye(cv); scanEye($('.p-eye'), ['HR', 'ZIP', '41×', '03:12', L('ВНОЧІ', 'NIGHT')]); scribble($('.p-score path') as any, 1.4); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.fromTo('.p-title .en', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.2 });
    gsap.fromTo('.p-title .ua', { opacity: 0, filter: 'blur(16px)' }, { opacity: 1, filter: 'blur(0px)', duration: 1.6, ease: 'expo.out', delay: 0.6 });
    gsap.fromTo('.p-eye .spec', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'expo.inOut', delay: 0.4 });
    gsap.fromTo('.p-lede, .p-score, .p-acts, .reg', { opacity: 0 }, { opacity: 1, duration: 0.9, delay: 0.9, stagger: 0.06 });
  }
  choreograph(app); cursor();
  activate(app);
  const file = $('#file') as HTMLInputElement;
  const pick = () => file.click();
  $('#pick').onclick = pick; $('#drop').onclick = pick;
  file.onchange = () => { if (file.files?.length) load('files', [...file.files]); file.value = ''; };
  $('#demo').onclick = () => load('demo');
  $('#golive').onclick = () => renderLiveOnly('');
  $('#sigil').onclick = () => openSecret();
  $$('.lang button').forEach((b) => b.onclick = () => { setLang(b.dataset.l as any); renderLanding(); });
  ['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => { e.preventDefault(); const pb = $('.pbox'); if (pb) { pb.dataset.hold = '1'; pb.textContent = 'ZIP'; } $('.p-eye')?.classList.add('drag'); }));
  document.addEventListener('dragleave', (e) => { if ((e as DragEvent).relatedTarget === null) { $('.p-eye')?.classList.remove('drag'); const pb = $('.pbox'); if (pb) delete pb.dataset.hold; } });
  document.addEventListener('drop', (e) => {
    e.preventDefault(); $('.p-eye')?.classList.remove('drag');
    const fs = [...((e as DragEvent).dataTransfer?.files || [])];
    if (fs.length && !document.body.classList.contains('in-app')) load('files', fs);
  });
  $$('[data-scramble]').forEach((el) => scramble(el));
}

(async () => {
  const back = await handleRedirect();
  await restoreKin();
  const cached = await idbGet<Dataset>('dataset');
  if (back && !cached) { renderLiveOnly(typeof back === 'string' ? back : ''); return; }
  if (cached && cached.n) start(cached); else renderLanding();
})();

function renderLiveOnly(err: string) {
  document.body.classList.remove('in-app');
  app.innerHTML = `<header class="topline"><button class="mark" id="lback" aria-label="${L('Назад', 'Back')}">← H<b>R</b></button></header><main class="liveonly"><div class="vhead"><div class="vnum">●</div><div class="vtitle"><h2 class="slav">${L('Spotify наживо', 'Spotify live')}</h2><p class="mono ash">${L('без архіву · для своїх (до 5 акаунтів)', 'no archive · inner circle (up to 5 accounts)')}</p></div></div>${err ? `<div class="err">${esc(err)}</div>` : ''}<div id="liveroot">${liveHTML()}</div></main>`;
  activate(app); liveMount($('#liveroot'));
  $('#lback').onclick = () => { location.hash = ''; renderLanding(); };
}
export { load };
