// Nombres de ciudad con "idioma" propio de cada tribu (como en Polytopia).
// Los pueblos libres no tienen nombre: lo reciben al ser conquistados, en el idioma del conquistador.
import { mulberry32 } from './mapgen';

export type Lang = 'player' | 0 | 1 | 2 | 3 | 4;

interface Phonology {
  start: string[];
  mid: string[];
  end: string[];
}

const LANGS: Record<string, Phonology> = {
  // Tu tribu: suena a castellano
  player: {
    start: ['Al', 'Bel', 'Cas', 'Dor', 'Es', 'Fon', 'Gal', 'Lin', 'Mar', 'Nor', 'Or', 'Pal', 'Ros', 'Sol', 'Val', 'Ver', 'Mon', 'Ar', 'Cam', 'Tor'],
    mid: ['a', 'e', 'i', 'o', '', 'el', 'an'],
    end: ['ria', 'dor', 'mar', 'vista', 'lago', 'sol', 'monte', 'nia', 'ena', 'ada', 'illo', 'era', 'blanca', 'fuente', 'alba'],
  },
  // Los Peones Pícaros (desierto)
  0: {
    start: ['Al', 'Sa', 'Ka', 'Za', 'Ha', 'Qa', 'Ra', 'Ma', 'Ja', 'Ta'],
    mid: ['ha', 'ra', 'zi', 'mi', 'na', '', 'ba'],
    end: ['bad', 'ra', 'kesh', 'zir', 'dun', 'har', 'sar', 'ira', 'qan'],
  },
  // Los Lobos del Bosque (nórdico)
  1: {
    start: ['Bjor', 'Ulf', 'Skog', 'Var', 'Grim', 'Hal', 'Tor', 'Ey', 'Sig', 'Ask'],
    mid: ['', 'a', 'i', 'er'],
    end: ['heim', 'vik', 'dal', 'berg', 'gard', 'lund', 'stad', 'fjord'],
  },
  // El Clan de la Montaña
  2: {
    start: ['Kra', 'Dro', 'Gro', 'Brak', 'Mor', 'Kal', 'Zar', 'Thu', 'Dur'],
    mid: ['', 'o', 'u', 'an'],
    end: ['gor', 'dun', 'mak', 'grad', 'rok', 'stein', 'hold', 'kar'],
  },
  // El Reino del Río (isleño)
  3: {
    start: ['Lu', 'Ni', 'Ma', 'Ta', 'Ko', 'Ri', 'Wa', 'Pe', 'Ha', 'Mo'],
    mid: ['a', 'e', 'o', 'ri'],
    end: ['lua', 'nui', 'kai', 'moa', 'tepe', 'hiva', 'lani', 'pua'],
  },
  // El Imperio de Hielo
  4: {
    start: ['Frost', 'Ys', 'Kryo', 'Nev', 'Hel', 'Glaci', 'Bor', 'Sil', 'Vin'],
    mid: ['', 'e', 'a', 'in'],
    end: ['holm', 'fjell', 'ra', 'vind', 'dal', 'ia', 'mark', 'kold'],
  },
};

/** Nombre determinista para (semilla, ciudad) en un idioma, evitando los ya usados. */
export function makeCityName(lang: Lang, seed: number, id: number, used: ReadonlySet<string> = new Set()): string {
  const ph = LANGS[String(lang)];
  const r = mulberry32((seed ^ 0x9e3779b9) + id * 104729 + (lang === 'player' ? 7 : (lang as number) * 131));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  for (let tries = 0; tries < 60; tries++) {
    const raw = pick(ph.start) + pick(ph.mid) + pick(ph.end);
    const name = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    if (name.length >= 4 && name.length <= 12 && !used.has(name)) return name;
  }
  return `${pick(ph.start)}${id}`;
}
