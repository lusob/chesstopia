import { describe, expect, it } from 'vitest';
import { es } from '../src/i18n/es';
import { en } from '../src/i18n/en';
import { detectLang } from '../src/i18n';

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('i18n', () => {
  it('es y en tienen las mismas claves y variables', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
    for (const k of Object.keys(es)) expect(vars(en[k]), k).toEqual(vars(es[k]));
  });
  it('detecta el idioma del navegador', () => {
    expect(detectLang(['es-ES', 'en'])).toBe('es');
    expect(detectLang(['es-419'])).toBe('es');
    expect(detectLang(['fr-FR', 'es'])).toBe('es');
    expect(detectLang(['en-US'])).toBe('en');
    expect(detectLang(['de'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });
});
