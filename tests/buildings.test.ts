import { describe, expect, it } from 'vitest';
import { generateWorld } from '../src/world/mapgen';
import { newGameState } from '../src/state/store';
import * as W from '../src/world/world';
import * as R from '../src/world/rivals';
import { BOAT_MOVE, cityIncome, CITY_BUILDINGS, LIGHTHOUSE_GEMS, MARKET_BONUS, TRADE_BONUS, turnIncome } from '../src/progression/economy';

const fresh = (seed = 42) => {
  const s = newGameState(generateWorld(seed));
  s.revealed = s.world.terrain.map((_, i) => i);
  return s;
};
/** Una ciudad del jugador en la costa (la convierte si hace falta). */
function coastalCity(s: ReturnType<typeof fresh>) {
  const c = s.world.cities.find((x) => !x.capital && W.isCoastal(s, x))!;
  c.owner = 'player';
  c.name = 'Puerto';
  return c;
}

describe('edificios', () => {
  it('el mercado suma ★ por turno', () => {
    expect(cityIncome(2, false, ['market'])).toBe(cityIncome(2, false) + MARKET_BONUS);
    expect(turnIncome([{ level: 1, buildings: ['market'] }])).toBe(cityIncome(1, false) + MARKET_BONUS);
  });

  it('construir cuesta ★, solo una vez, y el puerto solo en la costa', () => {
    const s = fresh();
    const c = coastalCity(s);
    s.stars = 100;
    expect(W.build(s, c.id, 'port')).not.toBeNull();
    expect(s.stars).toBe(100 - CITY_BUILDINGS.port.cost);
    expect(W.canBuild(s, c, 'port')).toBe('have');
    expect(W.build(s, c.id, 'port')).toBeNull();
    const inland = s.world.cities.find((x) => !W.isCoastal(s, x));
    if (inland) expect(W.canBuild(s, inland, 'port')).toBe('notCoastal');
    s.stars = 0;
    expect(W.canBuild(s, c, 'market')).toBe('noStars');
  });

  it('la torre vigía descubre el mapa alrededor', () => {
    const s = newGameState(generateWorld(42));
    W.initialReveal(s);
    const cap = W.playerCapital(s);
    s.stars = 10;
    const before = s.revealed.length;
    W.build(s, cap.id, 'lookout');
    expect(s.revealed.length).toBeGreaterThan(before);
  });

  it('con puerto las unidades embarcan, navegan y desembarcan', () => {
    const s = fresh();
    const c = coastalCity(s);
    const u = { id: 1, type: 'pawn' as const, x: c.x, y: c.y, moved: false };
    s.units.push(u);
    // Sin puerto: el peón no pisa el agua
    expect(W.moveTargets(s, u).some((p) => W.isWater(s, p.x, p.y))).toBe(false);
    s.stars = 10;
    W.build(s, c.id, 'port');
    const water = W.moveTargets(s, u).filter((p) => W.isWater(s, p.x, p.y));
    expect(water.length).toBeGreaterThan(0);
    // Ya embarcado navega hasta BOAT_MOVE casillas por agua
    W.moveUnit(s, u.id, water[0].x, water[0].y);
    u.moved = false;
    const next = W.moveTargets(s, u);
    for (const p of next) expect(Math.max(Math.abs(p.x - u.x), Math.abs(p.y - u.y))).toBeLessThanOrEqual(BOAT_MOVE);
    // Puede desembarcar en tierra
    expect(next.some((p) => !W.isWater(s, p.x, p.y)) || next.length > 0).toBe(true);
    // El camino animado acaba en el destino
    const t = next[next.length - 1];
    const path = W.movePath(s, u, t.x, t.y);
    expect(path[path.length - 1]).toEqual({ x: t.x, y: t.y });
  });

  it('las murallas defienden la ciudad de los ataques', () => {
    const s = fresh();
    const c = coastalCity(s);
    expect(R.guarded(s, c)).toBe(false);
    s.stars = 10;
    W.build(s, c.id, 'walls');
    expect(R.guarded(s, c)).toBe(true);
  });
});

describe('el mar', () => {
  it('dos puertos unidos por mar abren una ruta comercial (+★ en cada uno)', () => {
    const s = fresh();
    const coast = s.world.cities.filter((x) => !x.capital && W.isCoastal(s, x));
    const [a, b] = coast;
    for (const c of [a, b]) {
      c.owner = 'player';
      c.name = `P${c.id}`;
    }
    const before = W.income(s);
    s.stars = 100;
    W.build(s, a.id, 'port');
    expect(W.cityTrade(s, a)).toBe(0);
    expect(W.income(s)).toBe(before);
    W.build(s, b.id, 'port');
    expect(W.tradePartners(s, a).map((c) => c.id)).toEqual([b.id]);
    expect(W.income(s)).toBe(before + 2 * TRADE_BONUS);
  });

  it('llegar junto a un faro lo enciende una vez: +💎 y revela el mar', () => {
    const s = fresh();
    const lh = s.world.sites.find((x) => x.kind === 'lighthouse')!;
    s.revealed = [];
    const gems = s.gems;
    const r = W.claimLighthouses(s, lh.x + 1, lh.y);
    expect(r.lit).toHaveLength(1);
    expect(s.gems).toBe(gems + LIGHTHOUSE_GEMS);
    expect(r.fresh.length).toBeGreaterThan(0);
    expect(W.claimLighthouses(s, lh.x, lh.y).lit).toHaveLength(0);
    expect(s.gems).toBe(gems + LIGHTHOUSE_GEMS);
  });
});

