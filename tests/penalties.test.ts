import { describe, expect, it } from 'vitest';
import { generateWorld } from '../src/world/mapgen';
import { newGameState } from '../src/state/store';
import * as W from '../src/world/world';
import { PuzzleSession, type Puzzle } from '../src/chess/puzzles';

const fresh = () => {
  const s = newGameState(generateWorld(42));
  W.initialReveal(s);
  return s;
};

const puzzle: Puzzle = {
  id: 't',
  fen: 'r6k/pp2r2p/4Rp1Q/3p4/8/1N1P2R1/PqP2bPP/7K b - - 0 24',
  moves: ['f2g3', 'e6e7', 'b2b1', 'b3c1', 'b1c1', 'h6c1'],
  rating: 1800,
  theme: 'fork',
};

describe('consecuencias', () => {
  it('pedir pista cuenta como fallo para el rating; un error, medio punto', () => {
    const a = new PuzzleSession(puzzle);
    expect(a.score()).toBe(1);
    a.hints = 1;
    expect(a.score()).toBe(0);
    const b = new PuzzleSession(puzzle);
    b.mistakes = 1;
    expect(b.score()).toBe(0.5);
    b.mistakes = 2;
    expect(b.score()).toBe(0);
  });

  it('un intento de conquista por turno', () => {
    const s = fresh();
    const v = s.world.cities.find((c) => c.owner === null && W.villageStatus(s, c) === 'ok')!;
    v.attemptTurn = s.turn;
    expect(W.villageStatus(s, v)).toBe('rest');
    W.endTurn(s);
    expect(W.villageStatus(s, v)).toBe('ok');
  });

  it('perder una batalla cuesta la unidad atacante más valiosa y gasta el ataque del turno', () => {
    const s = fresh();
    const cap = s.world.cities.find((c) => c.capital && c.tribe === 0)!;
    s.units.push({ id: 1, type: 'pawn', x: cap.x + 1, y: cap.y, moved: false }, { id: 2, type: 'queen', x: cap.x, y: cap.y + 1, moved: false });
    expect(W.attackStatus(s, cap)).toBe('ok');
    W.startBattle(s, cap.id);
    expect(s.pending).toEqual({ kind: 'battle', cityId: cap.id });
    expect(W.attackStatus(s, cap)).toBe('battleDone');
    expect(W.loseBattle(s, cap.id)).toBe('queen');
    expect(s.units.map((u) => u.type)).toEqual(['pawn']);
    expect(s.pending).toBeNull();
  });

  it('abandonar un puzzle o una batalla (recarga) cuenta como derrota', () => {
    const s = fresh();
    s.pending = { kind: 'puzzle', rating: 1000, theme: 'fork' };
    const r0 = s.rating.r;
    expect(W.resolvePending(s)?.key).toBe('pending.puzzle');
    expect(s.rating.r).toBeLessThan(r0);
    expect(s.stats.fork?.failed).toBe(1);
    expect(s.pending).toBeNull();

    const cap = s.world.cities.find((c) => c.capital && c.tribe === 1)!;
    s.units.push({ id: 3, type: 'knight', x: cap.x + 1, y: cap.y, moved: false });
    W.startBattle(s, cap.id);
    expect(W.resolvePending(s)).toEqual({ key: 'pending.battle', unit: 'knight' });
    expect(s.units).toHaveLength(0);
  });
});
