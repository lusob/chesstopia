// i18n mínimo: diccionarios por idioma y `t(clave, vars)`.
import { es } from './es';

type Dict = Record<string, string>;
const dicts: Record<string, Dict> = { es };
let lang = 'es';

export function setLang(l: string) {
  if (dicts[l]) lang = l;
  document.documentElement.lang = lang;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = dicts[lang][key] ?? dicts.es[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Texto con las ayudas de una batalla (solo las que hay). */
export function helpsText(h: { hint: number; threats: number; time: number }): string {
  const list = (['hint', 'threats', 'time'] as const).filter((k) => h[k] > 0).map((k) => t(`help.${k}`, { n: h[k] }));
  return list.length ? t('battle.helps', { list: list.join(' · ') }) : t('battle.noHelps');
}
