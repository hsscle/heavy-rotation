import { L } from './i18n';
import { hash } from './fx';

// Hand-curated: artists who are unambiguously Russian (citizenship/career based in Russia).
// Deliberately NOT based on Spotify genre tags, which often mislabel Ukrainian artists.
// Ambiguous cases (Belarusian, Kazakh, long-emigrated, etc.) are left out on purpose.
const RU = [
  'morgenshtern', 'моргенштерн', 'big baby tape', 'kizaru', 'og buda', 'mayot', 'soda luv', 'instasamka', 'инстасамка',
  'егор крид', 'egor kreed', 'тимати', 'timati', 'баста', 'basta', 'face', 'pharaoh', 'boulevard depo', 'платина', 'platina',
  'feduk', 'элджей', 'eldzhey', 'thomas mraz', 'хаски', 'husky', 'miyagi', 'miyagi & andy panda', 'miyagi & эндшпиль', 'andy panda', 'эндшпиль',
  'zivert', 'клава кока', 'klava koka', 'shaman', 'шаман', 'король и шут', 'кино', 'ленинград', 'leningrad', 'сплин', 'ддт',
  'мот', 'mot', 'jah khalib', 'gone.fludd', 'gone fludd', 'lil krystalll', 'slava marlow', 'cupsize', 'heronwater', 'aarne', 'toxi$', 'toxis',
  'markul', 'скриптонит', 'scriptonite', 'oxxxymiron', 'макс барских', // see AMBIGUOUS below — removed at load
  'тима белорусских', 'дима билан', 'dima bilan', 'полина гагарина', 'николай басков', 'филипп киркоров', 'григорий лепс', 'стас михайлов',
  'ваня дмитриенко', 'nkeeei', 'kai angel', '9mice', 'boulevard depo', 'yanix', 'obladaet', 'lovv66', 'mellsher', 'friendly thug 52 ngg', 'ogbuda',
  'бузова', 'ольга бузова', 'артур пирожков', 'ramil\'', 'ramil', 'дора', 'dora', 'хабиб', 'tanir & tyomcha', 'мияги',
];
// People on the list above who are NOT Russian or are disputed — never flagged.
const AMBIGUOUS = new Set(['markul', 'скриптонит', 'scriptonite', 'jah khalib', 'тима белорусских', 'макс барских', 'face', 'кино', 'oxxxymiron', 'mot', 'дора', 'dora', 'хабиб']);
// "face", "mot", "dora" are too generic as strings, others are disputed. Kept out to avoid false alarms.
const SET = new Set(RU.filter((x) => !AMBIGUOUS.has(x)));

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[«»"]/g, '').trim();
const cache = new Map<string, boolean>();
export function isRu(name: string): boolean {
  const n = norm(name);
  if (cache.has(n)) return cache.get(n)!;
  let r = SET.has(n);
  // collabs like "Miyagi & Andy Panda", "MORGENSHTERN, Тимати"
  if (!r && /[,&]| feat\.? | x /i.test(n)) r = n.split(/\s*(?:,|&| feat\.? | x )\s*/i).some((p) => SET.has(p.trim()));
  cache.set(n, r); return r;
}

const LINES_UK = [
  'Стоп. {a}? Вася, тобі ще триколор на аватарку, і буде повний комплект.',
  '{a} у твоїй історії. Ми не питаємо, ми просто фіксуємо. Протокол складено.',
  'Ого, {a}. Ще трохи, і почнеш казати «на Украине».',
  '{a}? Братік, болото кличе, а ти чомусь відповідаєш.',
  '{a} знайдено. Пакуй валізи на Мордор, автобус о 6:00.',
  'Скільки хвилин {a} — стільки копійок полетіло туди, куди не треба. Ну шо ти робиш.',
  '{a}. Серйозно? Ми тобі тут вітражі малюємо, а ти…',
  'Тривога! В зоні видимості {a}. Усім залишатися в укриттях і не підспівувати.',
];
const LINES_EN = [
  'Hold on. {a}? Of all the artists in the world, this one.',
  '{a} detected. We are not asking. We are just writing it down.',
  '{a} in your history. Every stream sends money where it really shouldn’t.',
  'Alert! {a} in range. Everyone take cover and do not sing along.',
];
export function roast(artist: string, salt = 0) {
  const arr = L('uk', 'en') === 'en' ? LINES_EN : LINES_UK;
  return arr[(hash(artist) + salt) % arr.length].replace('{a}', `«${artist}»`);
}
