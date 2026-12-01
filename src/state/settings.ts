// Ajustes de la partida: tu nivel (los jefes se colocan alrededor), el reloj, cómo de duros son
// los rivales y el tamaño del mapa. Se guardan con la partida y los últimos usados se recuerdan
// como punto de partida para la siguiente.

export type ClockMode = 'normal' | 'relaxed';
export type MapSize = 'small' | 'normal' | 'large';

export interface Settings {
  /** Tu ELO aproximado en partidas: los 5 jefes van de −400 a +400 alrededor. */
  elo: number;
  clock: ClockMode;
  /** Los jefes se hacen más fuertes cuando sus tribus crecen. */
  growth: boolean;
  /** Las tribus atacan tus ciudades (puzzle de defensa). */
  raids: boolean;
  mapSize: MapSize;
}

export const DEFAULT_SETTINGS: Settings = { elo: 1200, clock: 'normal', growth: true, raids: true, mapSize: 'normal' };
/** ELO de referencia: con él, los jefes tienen su ELO de siempre (800…1600). */
export const BASE_ELO = 1200;
export const ELO_MIN = 600;
export const ELO_MAX = 2400;
export const ELO_STEP = 50;
/** Ningún jefe baja de aquí. */
export const BOSS_ELO_FLOOR = 200;

export const MAP_SIZES: Record<MapSize, { size: number; island: number }> = {
  small: { size: 18, island: 16 },
  normal: { size: 22, island: 18 },
  large: { size: 26, island: 22 },
};

export const CLOCK_FACTOR: Record<ClockMode, number> = { normal: 1, relaxed: 2 };

export const clampElo = (n: number) => Math.round(Math.min(ELO_MAX, Math.max(ELO_MIN, n)) / ELO_STEP) * ELO_STEP;

/** Cuánto se desplazan los jefes respecto a su ELO de siempre. */
export const eloShift = (s: Pick<Settings, 'elo'> | undefined) => (s ? clampElo(s.elo) - BASE_ELO : 0);

/** ELO de un jefe con tus ajustes (sin contar el tipo de batalla ni el crecimiento). */
export const bossElo = (baseElo: number, s: Pick<Settings, 'elo'> | undefined) => Math.max(BOSS_ELO_FLOOR, baseElo + eloShift(s));

/** Rating inicial de los puzzles para una partida nueva: sube o baja con tu ELO. */
export const initialPuzzleRating = (s: Settings, base: number) => Math.max(400, Math.min(2400, base + eloShift(s)));

export function normalize(raw: Partial<Settings> | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  return {
    elo: clampElo(Number(s.elo) || DEFAULT_SETTINGS.elo),
    clock: s.clock in CLOCK_FACTOR ? s.clock : 'normal',
    growth: s.growth !== false,
    raids: s.raids !== false,
    mapSize: s.mapSize in MAP_SIZES ? s.mapSize : 'normal',
  };
}

const KEY = 'chesstopia.prefs';
/** Últimos ajustes usados (para proponerlos en la próxima partida). */
export function lastSettings(): Settings {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? undefined);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
export function rememberSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}
