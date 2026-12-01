import { describe, expect, it } from 'vitest';
import { generateWorld } from '../src/world/mapgen';
import { TRIBES } from '../src/progression/rivals';
import { newGameState } from '../src/state/store';
import { bossElo, clampElo, DEFAULT_SETTINGS, eloShift, initialPuzzleRating, MAP_SIZES, normalize } from '../src/state/settings';
import { eloBonus, eloShiftFor, rivalTurn } from '../src/world/rivals';
import { INITIAL_RATING } from '../src/chess/rating';
import { GUIDE } from '../src/ui/guide';

describe('ajustes', () => {
  it('con el nivel por defecto los jefes tienen su ELO de siempre', () => {
    expect(eloShift(DEFAULT_SETTINGS)).toBe(0);
    expect(TRIBES.map((t) => bossElo(t.elo, DEFAULT_SETTINGS))).toEqual(TRIBES.map((t) => t.elo));
    expect(initialPuzzleRating(DEFAULT_SETTINGS, INITIAL_RATING.r)).toBe(INITIAL_RATING.r);
  });
  it('tu ELO desplaza a todos los jefes (con suelo)', () => {
    const s = { ...DEFAULT_SETTINGS, elo: 1800 };
    expect(TRIBES.map((t) => bossElo(t.elo, s))).toEqual([1400, 1600, 1800, 2000, 2200]);
    expect(bossElo(800, { elo: 600 })).toBe(200);
    expect(clampElo(99999)).toBe(2400);
    expect(clampElo(1234)).toBe(1250);
  });
  it('normaliza ajustes viejos o rotos', () => {
    expect(normalize(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalize({ elo: 'x' as unknown as number, clock: 'zzz' as never, mapSize: 'huge' as never })).toEqual(DEFAULT_SETTINGS);
  });
  it('la partida nueva guarda los ajustes y ajusta el rating inicial de puzzles', () => {
    const st = newGameState(generateWorld(5), { ...DEFAULT_SETTINGS, elo: 1600 });
    expect(st.settings.elo).toBe(1600);
    expect(st.rating.r).toBe(INITIAL_RATING.r + 400);
    expect(eloShiftFor(st, 0)).toBe(400);
  });
  it('sin crecimiento ni ataques', () => {
    const st = newGameState(generateWorld(42), { ...DEFAULT_SETTINGS, growth: false, raids: false });
    st.rivalPower = [5, 5, 5, 5, 5];
    expect(eloBonus(st, 0)).toBe(0);
    for (let i = 0; i < 40; i++) {
      st.turn++;
      expect(rivalTurn(st).some((e) => e.kind === 'raid')).toBe(false);
    }
    expect(st.threat).toBeNull();
  });
  for (const k of ['small', 'large'] as const)
    for (const seed of [1, 42, 2024, 31337])
      it(`mapa ${k} (semilla ${seed}) jugable`, () => {
        const m = MAP_SIZES[k];
        const w = generateWorld(seed, m.size, m.island);
        expect(w.size).toBe(m.size);
        const caps = w.cities.filter((c) => c.capital);
        expect(caps).toHaveLength(TRIBES.length + 1);
        expect(w.cities.filter((c) => !c.capital).length).toBeGreaterThanOrEqual(10);
        for (const c of w.cities) expect(w.terrain[c.y * w.size + c.x]).not.toBe('water');
      });
});

describe('guía', () => {
  it('mismas secciones en español e inglés', () => {
    expect(GUIDE.en.map((s) => s.id)).toEqual(GUIDE.es.map((s) => s.id));
    for (const lang of ['es', 'en'] as const) for (const s of GUIDE[lang]) expect(s.body.length).toBeGreaterThan(0);
  });
});
