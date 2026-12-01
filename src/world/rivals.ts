// Turno de las tribus rivales: crecen (pueblos y niveles, lo que sube el ELO de sus jefes)
// y, de vez en cuando, atacan una ciudad tuya poco protegida.
import type { GameState } from '../state/store';
import { dist, mulberry32, type City } from './mapgen';
import { nameCity, playerCities } from './world';
import { MAX_CITY_LEVEL } from '../progression/economy';
import { TRIBES } from '../progression/rivals';
import { bossElo } from '../state/settings';
import type { Lang } from './names';

export const RIVAL_RULES = {
  growFrom: 4, // primer turno en que las tribus crecen
  growChance: 0.2, // por tribu y turno
  eloPerPower: 15,
  maxEloBonus: 150,
  expandRange: 3, // distancia máxima desde sus ciudades para quedarse un pueblo libre
  raidFrom: 8, // primer turno con ataques
  raidGap: 5, // turnos mínimos entre ataques
  raidChance: 0.35,
  raidRange: 4, // distancia máxima desde una ciudad rival a la tuya atacada
};

export type RivalEvent =
  | { kind: 'expand'; tribe: number; cityId: number }
  | { kind: 'grow'; tribe: number; cityId: number }
  | { kind: 'raid'; tribe: number; cityId: number }
  | { kind: 'repelled'; tribe: number; cityId: number };

export const tribeAlive = (s: GameState, tribe: number) => !s.battlesWon.includes(tribe);
export const tribeCities = (s: GameState, tribe: number) => s.world.cities.filter((c) => c.owner === tribe);

/** ELO extra de los jefes y guerreros de una tribu por lo que ha crecido. */
export function eloBonus(s: GameState, tribe: number): number {
  if (s.settings?.growth === false) return 0;
  return Math.min(RIVAL_RULES.maxEloBonus, (s.rivalPower[tribe] ?? 0) * RIVAL_RULES.eloPerPower);
}

/** Desplazamiento del ELO de un jefe por tu nivel (ajustes). */
export const eloShiftFor = (s: GameState, tribe: number) => bossElo(TRIBES[tribe].elo, s.settings) - TRIBES[tribe].elo;

/** ¿Murallas, o una unidad tuya dentro o al lado de la ciudad? Entonces se defiende sola. */
export const guarded = (s: GameState, c: City) => !!c.buildings?.includes('walls') || s.units.some((u) => dist(u, c) <= 1);

function grow(s: GameState, tribe: number, rand: () => number): RivalEvent | null {
  const own = tribeCities(s, tribe);
  if (!own.length) return null;
  const mine = playerCities(s);
  // 1) Quedarse un pueblo libre cercano (que no esté pegado a una ciudad tuya ni ocupado)
  const free = s.world.cities
    .filter((c) => c.owner === null && own.some((o) => dist(o, c) <= RIVAL_RULES.expandRange))
    .filter((c) => !mine.some((m) => dist(m, c) <= 1) && !s.units.some((u) => u.x === c.x && u.y === c.y));
  if (free.length) {
    const c = free[Math.floor(rand() * free.length)];
    c.owner = tribe;
    c.level = 1;
    c.upgradedTurn = s.turn;
    nameCity(s, c, tribe as Lang);
    s.rivalPower[tribe]++;
    return { kind: 'expand', tribe, cityId: c.id };
  }
  // 2) Si no, mejorar su ciudad más pequeña
  const small = own.filter((c) => c.level < MAX_CITY_LEVEL).sort((a, b) => a.level - b.level)[0];
  if (!small) return null;
  small.level++;
  s.rivalPower[tribe]++;
  return { kind: 'grow', tribe, cityId: small.id };
}

function raid(s: GameState, rand: () => number): RivalEvent | null {
  if (s.settings?.raids === false || s.turn < RIVAL_RULES.raidFrom || s.threat || s.turn - s.lastRaidTurn < RIVAL_RULES.raidGap) return null;
  const targets: { city: City; tribe: number }[] = [];
  for (const c of playerCities(s)) {
    if (c.capital) continue; // las capitales no se pierden
    let best: { tribe: number; d: number } | null = null;
    for (const r of s.world.cities)
      if (typeof r.owner === 'number' && tribeAlive(s, r.owner)) {
        const d = dist(r, c);
        if (d <= RIVAL_RULES.raidRange && (!best || d < best.d)) best = { tribe: r.owner, d };
      }
    if (best) targets.push({ city: c, tribe: best.tribe });
  }
  if (!targets.length || rand() >= RIVAL_RULES.raidChance) return null;
  const { city, tribe } = targets[Math.floor(rand() * targets.length)];
  s.lastRaidTurn = s.turn;
  if (guarded(s, city)) return { kind: 'repelled', tribe, cityId: city.id };
  s.threat = { cityId: city.id, tribe };
  return { kind: 'raid', tribe, cityId: city.id };
}

/** Turno de los rivales (determinista por semilla y turno). Se llama tras `endTurn`. */
export function rivalTurn(s: GameState): RivalEvent[] {
  const rand = mulberry32((s.world.seed ^ Math.imul(s.turn, 0x9e3779b1)) >>> 0);
  const out: RivalEvent[] = [];
  if (s.turn >= RIVAL_RULES.growFrom)
    for (const tr of TRIBES) {
      if (!tribeAlive(s, tr.id) || rand() >= RIVAL_RULES.growChance) continue;
      const e = grow(s, tr.id, rand);
      if (e) out.push(e);
    }
  const r = raid(s, rand);
  if (r) out.push(r);
  return out;
}

/** Defensa fallida: la ciudad pasa a la tribu atacante (se puede recuperar con una escaramuza). */
export function loseCity(s: GameState): City | null {
  const th = s.threat;
  s.threat = null;
  if (!th) return null;
  const c = s.world.cities.find((x) => x.id === th.cityId);
  if (!c || c.owner !== 'player') return null;
  c.owner = th.tribe;
  c.level = Math.max(1, c.level - 1);
  s.rivalPower[th.tribe]++;
  return c;
}

/** Defensa superada. */
export function repelThreat(s: GameState) {
  s.threat = null;
}
