// i18n mínimo: diccionarios por idioma y `t(clave, vars)`. El idioma sale del navegador
// (o de la elección guardada en la portada); si no es español, inglés.
import { es } from './es';
import { en } from './en';

type Dict = Record<string, string>;
export type Lang = 'es' | 'en';
export const LANGS: Lang[] = ['es', 'en'];
const dicts: Record<Lang, Dict> = { es, en };
const KEY = 'chesstopia.lang';
let lang: Lang = 'en';

/** Primer idioma soportado de la lista del navegador; inglés si ninguno. */
export function detectLang(prefs: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []): Lang {
  for (const p of prefs) {
    const base = p?.toLowerCase().split('-')[0];
    if (base && (LANGS as string[]).includes(base)) return base as Lang;
  }
  return 'en';
}

export function savedLang(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return v && (LANGS as string[]).includes(v) ? (v as Lang) : null;
  } catch {
    return null;
  }
}

export function setLang(l: Lang, persist = false) {
  lang = l;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  if (persist)
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* sin almacenamiento */
    }
}

export const getLang = () => lang;

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = dicts[lang][key] ?? dicts.en[key] ?? dicts.es[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Texto con las ayudas de una batalla (solo las que hay). */
export function helpsText(h: { hint: number; threats: number; time: number; undo?: number }): string {
  const list = (['hint', 'threats', 'time', 'undo'] as const).filter((k) => (h[k] ?? 0) > 0).map((k) => t(`help.${k}`, { n: h[k] ?? 0 }));
  return list.length ? t('battle.helps', { list: list.join(' · ') }) : t('battle.noHelps');
}
