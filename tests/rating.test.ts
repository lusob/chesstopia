import { describe, expect, it } from 'vitest';
import { expectedScore, INITIAL_RATING, updateRating } from '../src/chess/rating';

describe('rating Glicko-2', () => {
  it('sube al resolver y baja al fallar', () => {
    const win = updateRating(INITIAL_RATING, 1000, 1);
    const loss = updateRating(INITIAL_RATING, 1000, 0);
    expect(win.r).toBeGreaterThan(1000);
    expect(loss.r).toBeLessThan(1000);
    expect(win.r - 1000).toBeCloseTo(1000 - loss.r, -1);
  });

  it('resolver con ayuda cuenta como medio punto', () => {
    const half = updateRating(INITIAL_RATING, 1000, 0.5);
    expect(Math.abs(half.r - 1000)).toBeLessThan(3);
  });

  it('un puzzle más difícil da más puntos', () => {
    const easy = updateRating(INITIAL_RATING, 800, 1);
    const hard = updateRating(INITIAL_RATING, 1300, 1);
    expect(hard.r).toBeGreaterThan(easy.r);
  });

  it('la desviación baja con las partidas pero no del mínimo', () => {
    let r = INITIAL_RATING;
    for (let i = 0; i < 200; i++) r = updateRating(r, r.r, i % 2);
    expect(r.rd).toBeLessThan(INITIAL_RATING.rd);
    expect(r.rd).toBeGreaterThanOrEqual(45);
    expect(Number.isFinite(r.r)).toBe(true);
  });

  it('converge hacia el nivel real del jugador', () => {
    let r = INITIAL_RATING;
    const trueLevel = 1400;
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400; i++) {
      const pr = r.r + (rand() - 0.5) * 300;
      const p = expectedScore({ r: trueLevel, rd: 45, vol: 0.06 }, pr);
      r = updateRating(r, pr, rand() < p ? 1 : 0);
    }
    expect(Math.abs(r.r - trueLevel)).toBeLessThan(150);
  });
});
