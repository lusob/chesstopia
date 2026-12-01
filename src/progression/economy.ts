// Reglas de la economía de ★: ingresos, costes y recompensas.
import { techById, type ThemeId } from './techTree';

export const STARTING_STARS = 5;
export const MAX_CITY_LEVEL = 5;

/** Edificios que se construyen con ★ en una ciudad. */
export type BuildingId = 'lookout' | 'port' | 'walls' | 'market';
export const CITY_BUILDINGS: Record<BuildingId, { cost: number; icon: string }> = {
  lookout: { cost: 3, icon: '🔭' }, // torre vigía: ve más lejos
  port: { cost: 5, icon: '⚓' }, // solo en la costa: las unidades embarcan
  walls: { cost: 6, icon: '🧱' }, // la ciudad se defiende sola de los ataques
  market: { cost: 8, icon: '🏪' }, // +2 ★ por turno
};
export const MARKET_BONUS = 2;
/** Alcance de una unidad embarcada. */
export const BOAT_MOVE = 3;
/** Ruta comercial: cada ciudad con puerto conectada por mar con otro puerto tuyo gana esto por turno. */
export const TRADE_BONUS = 2;
/** Premios del mar: faro (al llegar) y pecio (al resolver su puzzle). */
export const LIGHTHOUSE_GEMS = 1;
export const WRECK_GEMS = 1;

/** ★ por turno de una ciudad según su nivel (y su mercado). */
export function cityIncome(level: number, capital: boolean, buildings: readonly string[] = []): number {
  const byLevel = [0, 1, 2, 4, 5, 7];
  const l = Math.max(1, Math.min(MAX_CITY_LEVEL, level));
  return byLevel[l] + (capital ? 2 : 0) + (buildings.includes('market') ? MARKET_BONUS : 0);
}

export interface IncomeCity {
  level: number;
  capital?: boolean;
  buildings?: readonly string[];
}
export function turnIncome(cities: readonly IncomeCity[]): number {
  return cities.reduce((s, c) => s + cityIncome(c.level, !!c.capital, c.buildings), 0);
}

/** Coste de una tecnología: crece con el nivel y con el tamaño del imperio (como en Polytopia). */
export function techCost(id: ThemeId, ownedCities: number): number {
  const tier = techById(id).tier;
  if (tier === 0) return 0;
  return tier * 3 + Math.max(0, ownedCities - 1);
}

/** Desplazamiento de dificultad (ELO) para un puzzle según lo que se está jugando. */
export function difficultyOffset(kind: 'village' | 'upgrade' | 'ruin' | 'tower' | 'daily' | 'lesson' | 'free', level = 1): number {
  switch (kind) {
    case 'village':
      return -50;
    case 'upgrade':
      return level * 75; // subir al nivel `level`+1
    case 'ruin':
      return 50;
    case 'tower':
      return 150;
    case 'lesson':
      return -400;
    default:
      return 0;
  }
}

/** ★ inmediatas por resolver un puzzle. Fallar no castiga: con ayuda se gana menos. */
export function puzzleReward(clean: boolean, level = 1): number {
  return clean ? 2 + level : 1;
}

export type UnitType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen';

export interface Helps {
  hint: number; // el motor enseña la mejor jugada (solo escaramuzas)
  threats: number; // marca tus piezas en peligro (enseña sin resolver)
  time: number; // minutos extra de reloj
  undo: number; // deshacer tu última jugada (y la respuesta del jefe): lo da el tamaño del ejército
}

export interface UnitDef {
  type: UnitType;
  cost: number;
  move: number;
  reveal: number;
  helps: Omit<Helps, 'undo'>;
  piece: 'p' | 'n' | 'b' | 'r' | 'q';
}

export const UNITS: Record<UnitType, UnitDef> = {
  pawn: { type: 'pawn', cost: 2, move: 1, reveal: 2, helps: { hint: 0, threats: 0, time: 0 }, piece: 'p' },
  knight: { type: 'knight', cost: 4, move: 3, reveal: 1, helps: { hint: 1, threats: 0, time: 0 }, piece: 'n' },
  bishop: { type: 'bishop', cost: 5, move: 2, reveal: 1, helps: { hint: 0, threats: 1, time: 0 }, piece: 'b' },
  rook: { type: 'rook', cost: 6, move: 1, reveal: 1, helps: { hint: 0, threats: 0, time: 1 }, piece: 'r' },
  queen: { type: 'queen', cost: 10, move: 3, reveal: 2, helps: { hint: 0, threats: 1, time: 1 }, piece: 'q' },
};

/** Deshacer: 1 con un ejército de 3 unidades, 2 con 5 o más. */
export const UNDO_ARMY = [3, 5] as const;
export const undoFor = (armySize: number) => UNDO_ARMY.filter((n) => armySize >= n).length;

export const maxUnits = (ownedCities: number) => 2 + ownedCities;

/**
 * Dos tipos de partida:
 * - escaramuza (pueblos rivales): rápida, el jefe juega algo más flojo y se permite como mucho 1 pista;
 * - batalla final (capital): más larga, a fuerza completa del jefe y sin pistas que digan la jugada.
 */
export type BattleKind = 'skirmish' | 'final';
export const BATTLE_RULES: Record<BattleKind, { minutes: number; incSec: number; maxHints: number; maxThreats: number; maxTime: number; eloOffset: number }> = {
  skirmish: { minutes: 5, incSec: 3, maxHints: 1, maxThreats: 1, maxTime: 2, eloOffset: -150 },
  final: { minutes: 10, incSec: 5, maxHints: 0, maxThreats: 2, maxTime: 3, eloOffset: 0 },
};

/** Ayudas para una batalla: las aportan las unidades que rodean la ciudad, con un tope según el tipo. */
export function battleHelps(units: readonly { type: UnitType }[], kind: BattleKind = 'final'): Helps {
  const r = BATTLE_RULES[kind];
  const sum = units.reduce(
    (h, u) => ({
      hint: h.hint + UNITS[u.type].helps.hint,
      threats: h.threats + UNITS[u.type].helps.threats,
      time: h.time + UNITS[u.type].helps.time,
    }),
    { hint: 0, threats: 0, time: 0 },
  );
  return { hint: Math.min(sum.hint, r.maxHints), threats: Math.min(sum.threats, r.maxThreats), time: Math.min(sum.time, r.maxTime), undo: undoFor(units.length) };
}

/** Recompensa de una victoria: crece con el ELO del rival (y más en las batallas finales). */
export function battleReward(kind: BattleKind, elo: number): { stars: number; gems: number } {
  const above = (base: number) => Math.max(0, elo - base);
  if (kind === 'final') return { stars: 10 + Math.round(above(800) / 50), gems: 1 + Math.floor(above(800) / 200) };
  return { stars: 4 + Math.round(above(600) / 100), gems: elo >= 1200 ? 1 : 0 };
}

/** Nivel de celebración (1–4): cuanto más fuerte el rival, más espectacular. */
export function celebrationTier(kind: BattleKind, elo: number): 1 | 2 | 3 | 4 {
  const e = elo + (kind === 'final' ? 150 : 0);
  return e < 900 ? 1 : e < 1200 ? 2 : e < 1450 ? 3 : 4;
}
