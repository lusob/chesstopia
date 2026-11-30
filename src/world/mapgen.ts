// Generación del mundo reproducible por semilla: isla, terreno, capitales, pueblos, ruinas y torres.
import { TECHS, MAX_TIER, type ThemeId } from '../progression/techTree';
import { TRIBES } from '../progression/rivals';
import { makeCityName, type Lang } from './names';

export type Terrain = 'water' | 'grass' | 'forest' | 'mountain';
export type Owner = 'player' | number | null; // número = id de tribu rival

export interface City {
  id: number;
  x: number;
  y: number;
  owner: Owner;
  level: number;
  theme: ThemeId;
  capital: boolean;
  tribe: number | null; // tribu original (capitales)
  upgradedTurn: number;
  /** Los pueblos libres no tienen nombre hasta que alguien los conquista. */
  name: string | null;
  /** Turno del último intento (conquista o ataque): uno por turno. */
  attemptTurn?: number;
  /** Edificios construidos (puerto, murallas…). */
  buildings?: import('../progression/economy').BuildingId[];
}

export interface Site {
  id: number;
  x: number;
  y: number;
  kind: 'ruin' | 'tower';
  used: boolean;
  attemptTurn?: number;
}

export interface WorldData {
  seed: number;
  size: number;
  terrain: Terrain[]; // size*size
  cities: City[];
  sites: Site[];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido de valor suave en [0,1]. */
function valueNoise(size: number, cell: number, rand: () => number): (x: number, y: number) => number {
  const n = Math.ceil(size / cell) + 2;
  const grid = Array.from({ length: n * n }, rand);
  const at = (i: number, j: number) => grid[j * n + i];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell;
    const fy = y / cell;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = smooth(fx - i);
    const ty = smooth(fy - j);
    const a = at(i, j) * (1 - tx) + at(i + 1, j) * tx;
    const b = at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx;
    return a * (1 - ty) + b * ty;
  };
}

export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function generateWorld(seed: number, size = 18): WorldData {
  const rand = mulberry32(seed);
  const n1 = valueNoise(size, 5, rand);
  const n2 = valueNoise(size, 2.5, rand);
  const n3 = valueNoise(size, 3, rand);
  const c = (size - 1) / 2;
  const terrain: Terrain[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c) / (size / 2); // 0 centro, 1 borde
      const h = n1(x, y) * 0.65 + n2(x, y) * 0.35 - d * d * 0.9 + 0.32;
      let t: Terrain;
      if (h < 0.18 || x === 0 || y === 0 || x === size - 1 || y === size - 1) t = 'water';
      else if (h > 0.62) t = 'mountain';
      else t = n3(x, y) > 0.58 ? 'forest' : 'grass';
      terrain.push(t);
    }
  }
  const idx = (x: number, y: number) => y * size + x;
  const land = (x: number, y: number) => terrain[idx(x, y)] !== 'water';

  // Nos quedamos con la isla más grande (relleno por inundación) para que todo sea alcanzable.
  const comp = new Int32Array(size * size).fill(-1);
  let best = -1;
  let bestSize = 0;
  let k = 0;
  for (let i = 0; i < size * size; i++) {
    if (terrain[i] === 'water' || comp[i] >= 0) continue;
    const stack = [i];
    comp[i] = k;
    let count = 0;
    while (stack.length) {
      const p = stack.pop()!;
      count++;
      const px = p % size;
      const py = (p - px) / size;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const qx = px + dx;
        const qy = py + dy;
        if (qx < 0 || qy < 0 || qx >= size || qy >= size) continue;
        const q = idx(qx, qy);
        if (terrain[q] !== 'water' && comp[q] < 0) {
          comp[q] = k;
          stack.push(q);
        }
      }
    }
    if (count > bestSize) {
      bestSize = count;
      best = k;
    }
    k++;
  }
  for (let i = 0; i < size * size; i++) if (terrain[i] !== 'water' && comp[i] !== best) terrain[i] = 'water';

  const free = new Set<number>();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (land(x, y)) free.add(idx(x, y));
  const freeList = () => [...free].map((i) => ({ x: i % size, y: Math.floor(i / size) }));
  const take = (p: { x: number; y: number }) => {
    free.delete(idx(p.x, p.y));
    if (terrain[idx(p.x, p.y)] === 'mountain') terrain[idx(p.x, p.y)] = 'grass';
  };
  const placed: { x: number; y: number }[] = [];
  const farthestPick = (minD: number, prefer?: (p: { x: number; y: number }) => number) => {
    const cands = freeList().filter((p) => placed.every((q) => dist(p, q) >= minD));
    if (!cands.length) return null;
    if (prefer) cands.sort((a, b) => prefer(b) - prefer(a));
    const top = prefer ? cands.slice(0, Math.max(1, Math.ceil(cands.length * 0.1))) : cands;
    return top[Math.floor(rand() * top.length)];
  };

  const cities: City[] = [];
  let cid = 0;
  // Capital del jugador: lo más al "sur" (abajo en pantalla) posible
  const playerCap = farthestPick(0, (p) => p.x + p.y)!;
  take(playerCap);
  placed.push(playerCap);
  cities.push({ id: cid++, ...playerCap, owner: 'player', level: 1, theme: 'mateIn1', capital: true, tribe: null, upgradedTurn: -1, name: null });

  // Capitales rivales: más lejos cuanto más fuerte es la tribu
  for (const tribe of TRIBES) {
    let p = null;
    for (let minD = 6; minD >= 3 && !p; minD--) p = farthestPick(minD, (q) => dist(q, playerCap) * (tribe.id + 1) + rand() * 6);
    if (!p) break;
    take(p);
    placed.push(p);
    cities.push({ id: cid++, ...p, owner: tribe.id, level: 2, theme: 'mateIn1', capital: true, tribe: tribe.id, upgradedTurn: -1, name: null });
  }

  // Pueblos
  const villages: { x: number; y: number }[] = [];
  for (let i = 0; i < 26; i++) {
    // El primer pueblo, siempre a 2 casillas de la capital (para empezar a jugar enseguida)
    const p = i === 0 ? (freeList().filter((q) => dist(q, playerCap) === 2)[0] ?? farthestPick(2)) : farthestPick(2);
    if (!p) break;
    take(p);
    placed.push(p);
    villages.push(p);
  }
  // Tema según la distancia a la capital: los temas básicos quedan cerca.
  villages.sort((a, b) => dist(a, playerCap) - dist(b, playerCap));
  const byTier: ThemeId[][] = Array.from({ length: MAX_TIER + 1 }, (_, t) => TECHS.filter((x) => x.tier === t).map((x) => x.id));
  villages.forEach((v, i) => {
    const tier = Math.min(MAX_TIER, Math.floor((i / villages.length) * (MAX_TIER + 1)));
    const pool = byTier[tier];
    cities.push({ id: cid++, ...v, owner: null, level: 1, theme: pool[Math.floor(rand() * pool.length)], capital: false, tribe: null, upgradedTurn: -1, name: null });
  });
  // Cada tribu empieza con el pueblo libre más cercano a su capital
  for (const cap of cities.filter((x) => x.capital && x.owner !== 'player')) {
    const v = cities
      .filter((x) => !x.capital && x.owner === null)
      .sort((a, b) => dist(a, cap) - dist(b, cap))[0];
    if (v && dist(v, cap) <= 4) v.owner = cap.owner;
  }

  // Nombres: cada tribu bautiza sus ciudades en su idioma
  const used = new Set<string>();
  for (const c of cities)
    if (c.owner !== null) {
      c.name = makeCityName(c.owner === 'player' ? 'player' : (c.owner as Lang), seed, c.id, used);
      used.add(c.name);
    }

  // Ruinas y torres de maestro
  const sites: Site[] = [];
  let sid = 0;
  for (let i = 0; i < 9; i++) {
    const p = farthestPick(2);
    if (!p) break;
    take(p);
    placed.push(p);
    sites.push({ id: sid++, ...p, kind: i < 6 ? 'ruin' : 'tower', used: false });
  }

  return { seed, size, terrain, cities, sites };
}
