// Estado global del juego + suscripción simple.
import { INITIAL_RATING, type Rating } from '../chess/rating';
import { STARTING_TECHS, type ThemeId } from '../progression/techTree';
import { STARTING_STARS, type UnitType } from '../progression/economy';
import type { WorldData } from '../world/mapgen';
import { DEFAULT_SETTINGS, initialPuzzleRating, type Settings } from './settings';

export interface Unit {
  id: number;
  type: UnitType;
  x: number;
  y: number;
  moved: boolean;
}

export interface ThemeStats {
  solved: number;
  failed: number;
  hinted: number;
}

export type Pending = { kind: 'puzzle'; rating: number; theme: ThemeId } | { kind: 'battle'; cityId: number };

/** Ataque rival a una de tus ciudades: hay que defenderla con un puzzle al empezar el turno. */
export interface Threat {
  cityId: number;
  tribe: number;
  /** El puzzle de defensa ya empezó: si se abandona, la ciudad se pierde. */
  started?: boolean;
}

export interface GameState {
  version: 1;
  createdAt: number;
  turn: number;
  stars: number;
  gems: number;
  rating: Rating;
  ratingHistory: number[];
  techs: ThemeId[];
  world: WorldData;
  revealed: number[]; // índices de casilla visibles (sin niebla)
  units: Unit[];
  nextUnitId: number;
  stats: Partial<Record<ThemeId, ThemeStats>>;
  seen: string[]; // puzzles ya servidos (recientes)
  daily: { last: string; streak: number; best: number; tried?: string };
  /** Puzzle o batalla en curso: si se abandona (recarga, cierre), cuenta como derrota. */
  pending: Pending | null;
  /** Crecimiento de cada tribu rival (sube el ELO de sus jefes). */
  rivalPower: number[];
  threat: Threat | null;
  lastRaidTurn: number;
  achievements: string[];
  lessonsSeen: ThemeId[];
  tutorialStep: number;
  battlesWon: number[];
  campaignWon: boolean;
  boardTheme: string;
  ownedBoardThemes: string[];
  pieceSet: string;
  ownedPieceSets: string[];
  victoryFx: string;
  ownedFx: string[];
  captureFx: string;
  ownedCaptureFx: string[];
  sound: boolean;
  /** Ajustes de esta partida (nivel de los jefes, reloj, ataques…). */
  settings: Settings;
}

export function newGameState(world: WorldData, settings: Settings = DEFAULT_SETTINGS): GameState {
  const r0 = initialPuzzleRating(settings, INITIAL_RATING.r);
  return {
    version: 1,
    createdAt: Date.now(),
    turn: 1,
    stars: STARTING_STARS,
    gems: 0,
    rating: { ...INITIAL_RATING, r: r0 },
    ratingHistory: [r0],
    techs: [...STARTING_TECHS],
    world,
    revealed: [],
    units: [],
    nextUnitId: 1,
    stats: {},
    seen: [],
    daily: { last: '', streak: 0, best: 0 },
    pending: null,
    rivalPower: [0, 0, 0, 0, 0],
    threat: null,
    lastRaidTurn: 0,
    achievements: [],
    lessonsSeen: [],
    tutorialStep: 0,
    battlesWon: [],
    campaignWon: false,
    boardTheme: 'meadow',
    ownedBoardThemes: ['meadow'],
    pieceSet: 'classic',
    ownedPieceSets: ['classic'],
    victoryFx: 'classic',
    ownedFx: ['classic'],
    captureFx: 'launch',
    ownedCaptureFx: ['fade', 'launch'],
    sound: true,
    settings: { ...settings },
  };
}

type Listener = (s: GameState) => void;

class Store {
  state: GameState | null = null;
  private listeners = new Set<Listener>();
  private saver: ((s: GameState) => void) | null = null;

  setSaver(fn: (s: GameState) => void) {
    this.saver = fn;
  }
  get s(): GameState {
    if (!this.state) throw new Error('No hay partida cargada');
    return this.state;
  }
  set(state: GameState) {
    this.state = state;
    this.emit();
  }
  update(fn: (s: GameState) => void) {
    fn(this.s);
    this.emit();
  }
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit() {
    if (!this.state) return;
    this.saver?.(this.state);
    for (const l of this.listeners) l(this.state);
  }
}

export const store = new Store();
