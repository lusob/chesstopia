import { describe, expect, it } from 'vitest';
import { dist, generateWorld } from '../src/world/mapgen';
import { TRIBES } from '../src/progression/rivals';
import { THEMES } from '../src/progression/techTree';
import { makeCityName } from '../src/world/names';
import { newGameState } from '../src/state/store';
import * as W from '../src/world/world';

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
      // Todo sobre tierra (salvo pecios y faros, en el mar) y sin solapes
      const spots = new Set<string>();
      for (const c of [...w.cities, ...w.sites]) {
        const sea = 'kind' in c && (c.kind === 'wreck' || c.kind === 'lighthouse');
        expect(at(c.x, c.y) === 'water').toBe(sea);
        const k = `${c.x},${c.y}`;
        expect(spots.has(k)).toBe(false);
        spots.add(k);
      }
      for (const c of w.cities) expect(THEMES).toContain(c.theme);
      // Nombres: las ciudades con dueño tienen nombre único; los pueblos libres, ninguno
      const names = w.cities.filter((c) => c.owner !== null).map((c) => c.name);
      expect(names.every((n) => typeof n === 'string' && n.length >= 3)).toBe(true);
      expect(new Set(names).size).toBe(names.length);
      expect(w.cities.filter((c) => c.owner === null).every((c) => c.name === null)).toBe(true);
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
      // La tierra que no se alcanza andando son islotes: cada casilla junto a un pueblo de islote
      // y separada de la isla grande por mar (solo se llega en barco)
      const islets: number[] = [];
      w.terrain.forEach((t, i) => t !== 'water' && !seen.has(i) && islets.push(i));
      const isletVillages = w.cities.filter((c) => islets.includes(c.y * w.size + c.x));
      expect(isletVillages.length).toBeGreaterThanOrEqual(2);
      for (const i of islets) {
        const x = i % w.size;
        const y = (i - x) / w.size;
        expect(isletVillages.some((c) => dist(c, { x, y }) <= 1)).toBe(true);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) expect(seen.has((y + dy) * w.size + x + dx)).toBe(false);
      }
      expect(w.sites.filter((x) => x.kind === 'lighthouse')).toHaveLength(4);
      expect(w.sites.filter((x) => x.kind === 'wreck').length).toBeGreaterThanOrEqual(2);
    });
  }

  it('al conquistar un pueblo recibe un nombre nuevo de tu tribu', () => {
    const s = newGameState(generateWorld(77));
    W.initialReveal(s);
    const before = new Set(s.world.cities.map((c) => c.name));
    const v = s.world.cities.find((c) => c.owner === null)!;
    W.captureVillage(s, v.id);
    expect(v.name).toBeTruthy();
    expect(before.has(v.name)).toBe(false);
  });

  it('cada tribu tiene su propio estilo de nombres', () => {
    const sample = (lang: Parameters<typeof makeCityName>[0]) => Array.from({ length: 20 }, (_, i) => makeCityName(lang, 5, i));
    for (const lang of ['player', 0, 1, 2, 3, 4] as const) expect(new Set(sample(lang)).size).toBeGreaterThan(12);
    const nordic = sample(1);
    const island = sample(3);
    expect(nordic.filter((n) => island.includes(n))).toEqual([]);
  });
});
