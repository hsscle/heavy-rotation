// Fun: the playful sections in one place.
import { L } from '../i18n';
import { esc, $$ } from '../fx';
import { archetype } from './relics';

export const funView = {
  html() {
    let a = { t: '' } as { t: string }; try { a = archetype(); } catch { /* */ }
    const best = +(localStorage.getItem('ss.best.hl') || 0);
    const cards: [string, string, string, string, string][] = [
      ['forecast', L('Оракул', 'Oracle'), L('Скільки ти наслухаєш до кінця року, хто зараз росте, хто згасає, і три карти: минуле, теперішнє, майбутнє.', 'How much you will play by year end, who is rising, who is fading, and three cards: past, present, future.'), L('прогноз', 'forecast'), '#b6ff2e'],
      ['ask', L('Спитай', 'Ask'), L('Пиши звичайними словами: «топ треків вночі у 2025», «коли я вперше слухав …». Сайт розбере запит і відповість.', 'Ask in plain words: “top tracks at night in 2025”, “when did I first play …”. The site parses it and answers.'), L('питання', 'questions'), '#2f5bff'],
      ['game', L('Гра', 'Game'), L('Кого ти слухав більше? Вгадай рік за топом. Перевір, чи знаєш себе.', 'Whom did you play more? Guess the year from a top list. Test how well you know yourself.'), best ? L(`рекорд ${best}`, `best ${best}`) : L('зіграй', 'play'), '#ffd36b'],
      ['relics', L('Реліквії', 'Relics'), L('Ачівки за весь час і твоя сутність у музиці.', 'All-time achievements and your musical true form.'), esc(a.t), '#ff5ec8'],
    ];
    return `<div class="v2 fun"><header class="v2-head"><span class="v2-kick">${L('Розваги', 'Fun')}</span><h1>${L('Розваги', 'Fun')}</h1><p>${L('Те, що не про цифри, а про гру з ними.', 'Not about the numbers, but about playing with them.')}</p></header>
    <div class="fn">${cards.map(([id, t, d, m, c], k) => `<a class="fn-c" href="#${id}" data-go="${id}" style="--c:${c};--k:${k}"><span class="fn-n">0${k + 1}</span><b>${t}</b><p>${d}</p><em>${m} →</em></a>`).join('')}</div></div>`;
  },
  mount(root: HTMLElement) { $$('[data-go]', root).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); (window as any).__go(a.dataset.go); })); },
};
