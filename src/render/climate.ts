// Clima visual de cada casilla: alrededor de cada capital rival, el paisaje de su tribu
// (desierto, jungla, roca, islas, nieve). Solo afecta al dibujo, no a las reglas.
import type { WorldData } from '../world/mapgen';

export type Climate = 'meadow' | 'desert' | 'jungle' | 'stone' | 'isles' | 'snow';
/** Clima de cada tribu rival (por id). Tu tribu vive en el prado. */
export const TRIBE_CLIMATE: Climate[] = ['desert', 'jungle', 'stone', 'isles', 'snow'];

export interface Palette {
  grass: number;
  forest: number;
  mountain: number;
  side: [number, number];
  shallow: number;
  deep: number;
}

export const PALETTES: Record<Climate, Palette> = {
  meadow: { grass: 0x95dc5e, forest: 0x7cc64e, mountain: 0xa7d36c, side: [0xb7834f, 0x8f6237], shallow: 0x6fd6f5, deep: 0x2f92d6 },
  desert: { grass: 0xf2d58e, forest: 0xe9c87c, mountain: 0xe8c27e, side: [0xd9a86a, 0xb98548], shallow: 0x7fdcef, deep: 0x2f92d6 },
  jungle: { grass: 0x6bcb4b, forest: 0x55b53d, mountain: 0x7fbf55, side: [0xa0703f, 0x7d522b], shallow: 0x62d3d8, deep: 0x2a8ccf },
  stone: { grass: 0xb4cc86, forest: 0x9fbb70, mountain: 0xbdc6a2, side: [0x9c8f80, 0x7b6f62], shallow: 0x74cfe8, deep: 0x2d88c9 },
  isles: { grass: 0x8fe39a, forest: 0x77d488, mountain: 0xa6da8a, side: [0xead8a8, 0xcfb780], shallow: 0x5fe0e6, deep: 0x2697d8 },
  snow: { grass: 0xeef5fa, forest: 0xe1ecf4, mountain: 0xe8f0f6, side: [0xb9cfe0, 0x93b2cb], shallow: 0xa9e3f5, deep: 0x3a8fcc },
};

const hash = (x: number, y: number, seed: number) => {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Clima de cada casilla (índice y*size+x). */
export function climateMap(w: WorldData): Climate[] {
  const caps = w.cities.filter((c) => c.capital);
  const out: Climate[] = [];
  for (let y = 0; y < w.size; y++)
    for (let x = 0; x < w.size; x++) {
      let best: Climate = 'meadow';
      let bd = Infinity;
      for (const c of caps) {
        // Distancia con un poco de ruido para que las fronteras no sean rectas
        const d = Math.hypot(c.x - x, c.y - y) + (hash(x, y, w.seed) - 0.5) * 1.6;
        if (d < bd) {
          bd = d;
          best = c.tribe === null ? 'meadow' : TRIBE_CLIMATE[c.tribe];
        }
      }
      out.push(bd <= 5.2 ? best : 'meadow');
    }
  return out;
}

export const climateHash = hash;
