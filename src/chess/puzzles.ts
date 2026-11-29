// Carga de puzzles bajo demanda, selección por rating/tema y lógica de una sesión de puzzle.
import { Chess, type Move } from 'chess.js';
import type { ThemeId } from '../progression/techTree';

export interface Puzzle {
  id: string;
  fen: string;
  moves: string[]; // UCI; moves[0] la juega el rival
  rating: number;
  theme: ThemeId;
}

type Raw = [string, string, string, number];
interface PuzzleIndex {
  band: number;
  themes: Record<string, Record<string, number>>;
}

const base = () => (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
let indexP: Promise<PuzzleIndex> | null = null;
const bandCache = new Map<string, Promise<Puzzle[]>>();

export function loadIndex(): Promise<PuzzleIndex> {
  indexP ??= fetch(`${base()}puzzles/index.json`).then((r) => r.json());
  return indexP;
}

export const parseRaw = (theme: ThemeId, raw: Raw[]): Puzzle[] =>
  raw.map(([id, fen, moves, rating]) => ({ id, fen, moves: moves.split(' '), rating, theme }));

export function loadBand(theme: ThemeId, band: number): Promise<Puzzle[]> {
  const key = `${theme}/${band}`;
  let p = bandCache.get(key);
  if (!p) {
    p = fetch(`${base()}puzzles/${key}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((raw: Raw[]) => parseRaw(theme, raw))
      .catch(() => []);
    bandCache.set(key, p);
  }
  return p;
}

/** Elige un puzzle dentro de ±150 del objetivo, sin repetir si es posible. */
export function selectFromPool(pool: Puzzle[], target: number, seen: readonly string[], rand: () => number): Puzzle | null {
  if (!pool.length) return null;
  const seenSet = new Set(seen);
  for (const win of [150, 300, 600]) {
    const c = pool.filter((p) => Math.abs(p.rating - target) <= win && !seenSet.has(p.id));
    if (c.length) return c[Math.floor(rand() * c.length)];
  }
  // Todo visto: el más cercano al objetivo
  return [...pool].sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target))[Math.floor(rand() * Math.min(5, pool.length))];
}

export async function pickPuzzle(theme: ThemeId, target: number, seen: readonly string[], rand = Math.random): Promise<Puzzle> {
  const idx = await loadIndex();
  const bands = Object.keys(idx.themes[theme] ?? {}).map(Number);
  if (!bands.length) throw new Error(`Sin puzzles para ${theme}`);
  const lo = Math.min(...bands);
  const hi = Math.max(...bands);
  const t = Math.max(lo, Math.min(hi + idx.band - 1, target));
  const wanted = bands.filter((b) => b + idx.band > t - 300 && b <= t + 300);
  const pool = (await Promise.all((wanted.length ? wanted : bands).map((b) => loadBand(theme, b)))).flat();
  const p = selectFromPool(pool, t, seen, rand);
  if (!p) throw new Error(`Sin puzzles para ${theme}`);
  return p;
}

export const uciOf = (m: Pick<Move, 'from' | 'to' | 'promotion'>) => m.from + m.to + (m.promotion ?? '');
export const uciToMove = (u: string) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.length > 4 ? u[4] : undefined });

export type MoveResult = { kind: 'wrong' } | { kind: 'correct'; reply: string | null } | { kind: 'solved' };

/** Una sesión de puzzle: el rival hace moves[0] y el jugador debe encontrar el resto. */
export class PuzzleSession {
  readonly chess: Chess;
  step = 1; // índice del siguiente movimiento esperado del jugador
  mistakes = 0;
  hints = 0;

  constructor(readonly puzzle: Puzzle) {
    this.chess = new Chess(puzzle.fen);
  }

  /** Aplica la jugada inicial del rival. */
  start(): Move {
    return this.chess.move(uciToMove(this.puzzle.moves[0]));
  }

  get playerColor(): 'w' | 'b' {
    // Tras moves[0], le toca al jugador
    return new Chess(this.puzzle.fen).turn() === 'w' ? 'b' : 'w';
  }

  get expected(): string {
    return this.puzzle.moves[this.step];
  }

  get done(): boolean {
    return this.step >= this.puzzle.moves.length;
  }

  /** Comprueba la jugada del jugador. Si es correcta la aplica (y la respuesta del rival se aplica con `applyReply`). */
  tryMove(uci: string): MoveResult {
    const exp = this.expected;
    const probe = new Chess(this.chess.fen());
    let mv: Move;
    try {
      mv = probe.move(uciToMove(uci));
    } catch {
      return { kind: 'wrong' };
    }
    const ok = uciOf(mv) === exp || probe.isCheckmate();
    if (!ok) {
      this.mistakes++;
      return { kind: 'wrong' };
    }
    this.chess.move(uciToMove(uciOf(mv)));
    this.step++;
    if (this.done || this.chess.isCheckmate()) {
      this.step = this.puzzle.moves.length;
      return { kind: 'solved' };
    }
    return { kind: 'correct', reply: this.puzzle.moves[this.step] };
  }

  applyReply(): Move {
    const m = this.chess.move(uciToMove(this.puzzle.moves[this.step]));
    this.step++;
    return m;
  }

  /**
   * Puntuación para el rating: 1 limpio, 0.5 con un error,
   * 0 con pista, con 2+ errores o si se rinde.
   */
  score(gaveUp = false): number {
    if (gaveUp || this.hints > 0 || this.mistakes > 1) return 0;
    return this.mistakes === 0 ? 1 : 0.5;
  }
}

/** Valida que un puzzle tenga una solución legal completa. */
export function validatePuzzle(p: Puzzle): boolean {
  try {
    const c = new Chess(p.fen);
    for (const m of p.moves) c.move(uciToMove(m));
    return true;
  } catch {
    return false;
  }
}

/** Hash del día para el desafío diario. */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
