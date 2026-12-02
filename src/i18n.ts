export type Lang = 'uk' | 'en';
export let lang: Lang = (localStorage.getItem('ss.lang') as Lang) || (navigator.language?.startsWith('uk') || navigator.language?.startsWith('ru') ? 'uk' : 'uk');
export const setLang = (l: Lang) => { lang = l; localStorage.setItem('ss.lang', l); document.documentElement.lang = l; };
/** Inline bilingual string */
export const L = (uk: string, en: string) => (lang === 'en' ? en : uk);

/** Ukrainian plural: n, [one, few, many] */
export function plural(n: number, uk: [string, string, string], en: [string, string]) {
  if (lang === 'en') return Math.abs(n) === 1 ? en[0] : en[1];
  const a = Math.abs(Math.round(n)) % 100, b = a % 10;
  if (a > 10 && a < 20) return uk[2];
  if (b === 1) return uk[0];
  if (b >= 2 && b <= 4) return uk[1];
  return uk[2];
}
