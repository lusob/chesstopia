import { describe, expect, it } from 'vitest';
import { dist, generateWorld } from '../src/world/mapgen';
import { TRIBES } from '../src/progression/rivals';
import { THEMES } from '../src/progression/techTree';

describe('generación de mapa', () => {
  it('es reproducible por semilla', () => {
    expect(generateWorld(1234)).toEqual(generateWorld(1234));
    expect(generateWorld(1234)).not.toEqual(generateWorld(4321));
  });

  for (const seed of [1, 7, 42, 99, 2024, 31337, 123456, 987654321]) {
    it(`semilla ${seed}: mundo jugable`, () => {
      const w = generateWorld(seed);
      const at = (x: number, y: number) => w.terrain[y * w.size + x];
      const caps = w.cities.filter((c) => c.capital);
      expect(caps.filter((c) => c.owner === 'player')).toHaveLength(1);
      expect(caps.filter((c) => c.owner !== 'player')).toHaveLength(TRIBES.length);
      expect(w.cities.filter((c) => !c.capital).length).toBeGreaterThanOrEqual(12);
      // Todo sobre tierra y sin solapes
      const spots = new Set<string>();
      for (const c of [...w.cities, ...w.sites]) {
        expect(at(c.x, c.y)).not.toBe('water');
        const k = `${c.x},${c.y}`;
        expect(spots.has(k)).toBe(false);
        spots.add(k);
      }
      for (const c of w.cities) expect(THEMES).toContain(c.theme);
      // Pueblo básico cerca de la capital
      const cap = caps.find((c) => c.owner === 'player')!;
      const near = w.cities.filter((c) => !c.capital && c.owner === null && dist(c, cap) <= 2);
      expect(near.length).toBeGreaterThan(0);
      // Isla conexa: todas las casillas de tierra alcanzables desde la capital
      const seen = new Set([cap.y * w.size + cap.x]);
      const q = [[cap.x, cap.y]];
      while (q.length) {
        const [x, y] = q.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w.size || ny >= w.size) continue;
          const i = ny * w.size + nx;
          if (seen.has(i) || at(nx, ny) === 'water') continue;
          seen.add(i);
          q.push([nx, ny]);
        }
      }
      expect(seen.size).toBe(w.terrain.filter((t) => t !== 'water').length);
    });
  }
});
