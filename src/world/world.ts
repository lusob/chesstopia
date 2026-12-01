// Reglas del mapa (funciones puras sobre GameState, para poder testearlas).
import type { GameState, Unit } from '../state/store';
import { dist, type City, type Site } from './mapgen';
import { makeCityName, type Lang } from './names';
import { canResearch, TECHS, type ThemeId } from '../progression/techTree';
import { BOAT_MOVE, LIGHTHOUSE_GEMS, TRADE_BONUS, CITY_BUILDINGS, cityIncome, maxUnits, MAX_CITY_LEVEL, techCost, turnIncome, UNITS, type BuildingId, type UnitType } from '../progression/economy';
import { TRIBES } from '../progression/rivals';
import { updateRating } from '../chess/rating';

export const tileIdx = (s: GameState, x: number, y: number) => y * s.world.size + x;
export const inBounds = (s: GameState, x: number, y: number) => x >= 0 && y >= 0 && x < s.world.size && y < s.world.size;
export const terrainAt = (s: GameState, x: number, y: number) => s.world.terrain[tileIdx(s, x, y)];
export const isRevealed = (s: GameState, x: number, y: number) => s.revealed.includes(tileIdx(s, x, y));
export const cityAt = (s: GameState, x: number, y: number): City | undefined => s.world.cities.find((c) => c.x === x && c.y === y);
export const siteAt = (s: GameState, x: number, y: number): Site | undefined => s.world.sites.find((c) => c.x === x && c.y === y);
export const unitAt = (s: GameState, x: number, y: number): Unit | undefined => s.units.find((u) => u.x === x && u.y === y);
export const playerCities = (s: GameState) => s.world.cities.filter((c) => c.owner === 'player');
export const playerCapital = (s: GameState) => s.world.cities.find((c) => c.capital && c.owner === 'player' && c.tribe === null)!;

/** Quita la niebla alrededor de (x,y). Devuelve las casillas recién descubiertas. */
export function revealAround(s: GameState, x: number, y: number, r: number): number[] {
  const set = new Set(s.revealed);
  const fresh: number[] = [];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const qx = x + dx;
      const qy = y + dy;
      if (!inBounds(s, qx, qy)) continue;
      const i = tileIdx(s, qx, qy);
      if (!set.has(i)) {
        set.add(i);
        fresh.push(i);
      }
    }
  s.revealed.push(...fresh);
  return fresh;
}

export function initialReveal(s: GameState) {
  const cap = playerCapital(s);
  revealAround(s, cap.x, cap.y, 2);
}

export function income(s: GameState): number {
  return turnIncome(playerCities(s)) + playerCities(s).reduce((n, c) => n + cityTrade(s, c), 0);
}

/** Casillas de mar conectadas con la costa de una ciudad (8 vecinos). */
function seaFrom(s: GameState, c: City): Set<number> {
  const N = s.world.size;
  const seen = new Set<number>();
  const q: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = c.x + dx;
      const y = c.y + dy;
      if ((dx || dy) && inBounds(s, x, y) && isWater(s, x, y)) {
        seen.add(y * N + x);
        q.push(y * N + x);
      }
    }
  for (let h = 0; h < q.length; h++) {
    const x = q[h] % N;
    const y = (q[h] - x) / N;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(s, nx, ny) || !isWater(s, nx, ny) || seen.has(ny * N + nx)) continue;
        seen.add(ny * N + nx);
        q.push(ny * N + nx);
      }
  }
  return seen;
}

/** Otras ciudades tuyas con puerto a las que se llega por mar desde esta (rutas comerciales). */
export function tradePartners(s: GameState, c: City): City[] {
  if (c.owner !== 'player' || !hasBuilding(c, 'port')) return [];
  const sea = seaFrom(s, c);
  const N = s.world.size;
  return playerCities(s).filter((o) => {
    if (o.id === c.id || !hasBuilding(o, 'port')) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (sea.has((o.y + dy) * N + o.x + dx)) return true;
    return false;
  });
}

/** Estrellas extra por turno de esta ciudad gracias al comercio marítimo. */
export function cityTrade(s: GameState, c: City): number {
  return tradePartners(s, c).length ? TRADE_BONUS : 0;
}

/** Enciende los faros junto a (x, y): +gema y se ve el mar alrededor. Devuelve los faros encendidos. */
export function claimLighthouses(s: GameState, x: number, y: number): { lit: Site[]; fresh: number[] } {
  const lit: Site[] = [];
  const fresh: number[] = [];
  for (const site of s.world.sites)
    if (site.kind === 'lighthouse' && !site.used && dist(site, { x, y }) <= 1) {
      site.used = true;
      s.gems += LIGHTHOUSE_GEMS;
      lit.push(site);
      fresh.push(...revealAround(s, site.x, site.y, 3));
    }
  return { lit, fresh };
}

export function endTurn(s: GameState): number {
  const inc = income(s);
  s.stars += inc;
  s.turn++;
  for (const u of s.units) u.moved = false;
  return inc;
}

export function buyTech(s: GameState, id: ThemeId): boolean {
  if (!canResearch(id, s.techs)) return false;
  const cost = techCost(id, playerCities(s).length);
  if (s.stars < cost) return false;
  s.stars -= cost;
  s.techs.push(id);
  return true;
}

export function canTrain(s: GameState, city: City, type: UnitType): string | null {
  if (city.owner !== 'player') return 'notYours';
  if (s.stars < UNITS[type].cost) return 'noStars';
  if (s.units.length >= maxUnits(playerCities(s).length)) return 'maxUnits';
  if (unitAt(s, city.x, city.y)) return 'occupied';
  return null;
}

export function trainUnit(s: GameState, cityId: number, type: UnitType): Unit | null {
  const city = s.world.cities.find((c) => c.id === cityId);
  if (!city || canTrain(s, city, type)) return null;
  s.stars -= UNITS[type].cost;
  const u: Unit = { id: s.nextUnitId++, type, x: city.x, y: city.y, moved: true };
  s.units.push(u);
  return u;
}

export const isWater = (s: GameState, x: number, y: number) => terrainAt(s, x, y) === 'water';
export const hasBuilding = (c: City | undefined, b: BuildingId) => !!c?.buildings?.includes(b);
/** ¿La ciudad toca el agua? (para construir un puerto) */
export const isCoastal = (s: GameState, c: City) => {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inBounds(s, c.x + dx, c.y + dy) && isWater(s, c.x + dx, c.y + dy)) return true;
  return false;
};

/**
 * Alcance de una unidad (BFS, 8 vecinos). Por tierra: su movimiento; bosques y montañas cortan.
 * Por agua: solo si sale de una ciudad con puerto o ya está embarcada; navega hasta BOAT_MOVE
 * casillas y al desembarcar se detiene.
 */
function reach(s: GameState, u: Unit): { targets: { x: number; y: number }[]; prev: Map<number, number> } {
  const start = tileIdx(s, u.x, u.y);
  const onWater = isWater(s, u.x, u.y);
  const port = hasBuilding(cityAt(s, u.x, u.y), 'port') && cityAt(s, u.x, u.y)!.owner === 'player';
  const range = UNITS[u.type].move;
  const prev = new Map<number, number>([[start, -1]]);
  const q: [number, number, number][] = [[u.x, u.y, 0]];
  const targets: { x: number; y: number }[] = [];
  while (q.length) {
    const [x, y, d] = q.shift()!;
    const here = tileIdx(s, x, y);
    const hereWater = isWater(s, x, y);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if ((!dx && !dy) || !inBounds(s, nx, ny)) continue;
        const i = tileIdx(s, nx, ny);
        if (prev.has(i) || !isRevealed(s, nx, ny)) continue;
        const toWater = isWater(s, nx, ny);
        let stop = false;
        if (toWater) {
          // Embarcar: desde el puerto (casilla de salida) o navegando
          if (!(hereWater || (here === start && port)) || d >= BOAT_MOVE) continue;
        } else if (hereWater) {
          // Desembarcar: se llega y se para
          if (d >= BOAT_MOVE) continue;
          stop = true;
        } else {
          if (onWater || d >= range) continue;
          stop = terrainAt(s, nx, ny) === 'mountain' || terrainAt(s, nx, ny) === 'forest';
        }
        const c = cityAt(s, nx, ny);
        if (c && c.owner !== null && c.owner !== 'player') continue; // ciudades rivales: se conquistan con batalla
        prev.set(i, here);
        if (!unitAt(s, nx, ny)) targets.push({ x: nx, y: ny });
        if (!stop) q.push([nx, ny, d + 1]);
      }
  }
  return { targets, prev };
}

/** Casillas a las que puede ir una unidad este turno. */
export function moveTargets(s: GameState, u: Unit): { x: number; y: number }[] {
  if (u.moved) return [];
  return reach(s, u).targets;
}

/** Camino casilla a casilla hasta un destino alcanzable (para animar el movimiento). */
export function movePath(s: GameState, u: Unit, tx: number, ty: number): { x: number; y: number }[] {
  const { prev } = reach(s, u);
  const goal = tileIdx(s, tx, ty);
  const start = tileIdx(s, u.x, u.y);
  if (!prev.has(goal)) return [{ x: tx, y: ty }];
  const out: { x: number; y: number }[] = [];
  for (let i = goal; i !== start && i !== -1; i = prev.get(i)!) out.unshift({ x: i % s.world.size, y: Math.floor(i / s.world.size) });
  return out;
}

/** ¿Se puede construir este edificio en la ciudad? */
export function canBuild(s: GameState, c: City, b: BuildingId): 'ok' | 'have' | 'noStars' | 'notCoastal' {
  if (hasBuilding(c, b)) return 'have';
  if (b === 'port' && !isCoastal(s, c)) return 'notCoastal';
  if (s.stars < CITY_BUILDINGS[b].cost) return 'noStars';
  return 'ok';
}

/** Construye un edificio. Devuelve las casillas descubiertas (torre vigía). */
export function build(s: GameState, cityId: number, b: BuildingId): number[] | null {
  const c = s.world.cities.find((x) => x.id === cityId);
  if (!c || c.owner !== 'player' || canBuild(s, c, b) !== 'ok') return null;
  s.stars -= CITY_BUILDINGS[b].cost;
  (c.buildings ??= []).push(b);
  return b === 'lookout' ? revealAround(s, c.x, c.y, 4) : [];
}

export function moveUnit(s: GameState, unitId: number, x: number, y: number): number[] | null {
  const u = s.units.find((v) => v.id === unitId);
  if (!u || !moveTargets(s, u).some((p) => p.x === x && p.y === y)) return null;
  u.x = x;
  u.y = y;
  u.moved = true;
  return revealAround(s, x, y, UNITS[u.type].reveal);
}

/** ¿Puede el jugador intentar capturar este pueblo neutral? */
export function villageStatus(s: GameState, c: City): 'ok' | 'locked' | 'far' | 'rest' {
  if (!s.techs.includes(c.theme)) return 'locked';
  if (c.attemptTurn === s.turn) return 'rest';
  const near = playerCities(s).some((p) => dist(p, c) <= 2) || s.units.some((u) => dist(u, c) <= 1);
  return near ? 'ok' : 'far';
}

/** Bautiza una ciudad recién conquistada en el idioma del conquistador (sin repetir nombres). */
export function nameCity(s: GameState, c: City, lang: Lang) {
  if (c.name) return;
  const used = new Set(s.world.cities.map((x) => x.name).filter((n): n is string => !!n));
  c.name = makeCityName(lang, s.world.seed, c.id, used);
}

export function captureVillage(s: GameState, cityId: number): number[] {
  const c = s.world.cities.find((x) => x.id === cityId)!;
  c.owner = 'player';
  nameCity(s, c, 'player');
  c.level = 1;
  c.upgradedTurn = s.turn;
  return revealAround(s, c.x, c.y, 2);
}

export function canUpgrade(s: GameState, c: City): 'ok' | 'max' | 'done' {
  if (c.level >= MAX_CITY_LEVEL) return 'max';
  if (c.upgradedTurn === s.turn) return 'done';
  return 'ok';
}

export function upgradeCity(s: GameState, cityId: number) {
  const c = s.world.cities.find((x) => x.id === cityId)!;
  c.level = Math.min(MAX_CITY_LEVEL, c.level + 1);
  c.upgradedTurn = s.turn;
  return revealAround(s, c.x, c.y, Math.min(4, 1 + c.level));
}

/** Tema que se usa para mejorar una ciudad (capitales: uno aleatorio de los aprendidos). */
export function upgradeTheme(s: GameState, c: City, rand = Math.random): ThemeId {
  if (!c.capital) return c.theme;
  return s.techs[Math.floor(rand() * s.techs.length)];
}

export function attackers(s: GameState, capital: City): Unit[] {
  return s.units.filter((u) => dist(u, capital) <= 1);
}

/** ¿Se puede atacar esta ciudad rival ahora? (unidades al lado y un ataque por turno) */
export function attackStatus(s: GameState, c: City): 'ok' | 'noAttackers' | 'battleDone' {
  if (!attackers(s, c).length) return 'noAttackers';
  if (c.attemptTurn === s.turn) return 'battleDone';
  return 'ok';
}

/** Empieza una batalla: gasta el ataque del turno y queda "pendiente" por si se abandona. */
export function startBattle(s: GameState, cityId: number) {
  const c = s.world.cities.find((x) => x.id === cityId)!;
  c.attemptTurn = s.turn;
  s.pending = { kind: 'battle', cityId };
}

/** Derrota: se pierde la unidad atacante más valiosa. Devuelve su tipo. */
export function loseBattle(s: GameState, cityId: number): UnitType | null {
  s.pending = null;
  const c = s.world.cities.find((x) => x.id === cityId);
  if (!c) return null;
  const att = attackers(s, c).sort((a, b) => UNITS[b.type].cost - UNITS[a.type].cost);
  const victim = att[0];
  if (!victim) return null;
  s.units = s.units.filter((u) => u.id !== victim.id);
  return victim.type;
}

/** Penalización de lo que quedó a medias (recarga o cierre de la app). Devuelve un aviso. */
export function resolvePending(s: GameState): { key: string; unit?: UnitType } | null {
  const p = s.pending;
  if (!p) return null;
  s.pending = null;
  if (p.kind === 'puzzle') {
    s.rating = updateRating(s.rating, p.rating, 0);
    s.ratingHistory.push(s.rating.r);
    const ts = (s.stats[p.theme] ??= { solved: 0, failed: 0, hinted: 0 });
    ts.failed++;
    return { key: 'pending.puzzle' };
  }
  s.pending = p;
  const unit = loseBattle(s, p.cityId);
  return { key: 'pending.battle', unit: unit ?? undefined };
}

export function conquerTribe(s: GameState, tribeId: number): City[] {
  const taken = s.world.cities.filter((c) => c.owner === tribeId);
  for (const c of taken) {
    c.owner = 'player';
    revealAround(s, c.x, c.y, 2);
  }
  if (!s.battlesWon.includes(tribeId)) s.battlesWon.push(tribeId);
  if (TRIBES.every((t) => s.battlesWon.includes(t.id))) s.campaignWon = true;
  return taken;
}

/** Gana una escaramuza: el pueblo rival pasa a ser tuyo. */
export function conquerRivalVillage(s: GameState, cityId: number): number[] {
  const c = s.world.cities.find((x) => x.id === cityId)!;
  c.owner = 'player';
  c.upgradedTurn = s.turn;
  return revealAround(s, c.x, c.y, 2);
}

export function rivalCapital(s: GameState, tribeId: number): City | undefined {
  return s.world.cities.find((c) => c.capital && c.tribe === tribeId);
}

export function siteStatus(s: GameState, site: Site): 'ok' | 'used' | 'far' | 'rest' {
  if (site.used) return 'used';
  if (site.attemptTurn === s.turn) return 'rest';
  const near = s.units.some((u) => dist(u, site) <= 1) || playerCities(s).some((c) => dist(c, site) <= 1);
  return near ? 'ok' : 'far';
}

export const ACHIEVEMENTS = [
  'firstVillage',
  'tenPuzzles',
  'fiftyPuzzles',
  'streak3',
  'streak7',
  'firstCapital',
  'allTechs',
  'level5',
  'rating1200',
  'rating1500',
  'campaign',
] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number];

export function totalSolved(s: GameState): number {
  return Object.values(s.stats).reduce((a, t) => a + (t?.solved ?? 0), 0);
}

/** Devuelve los logros recién conseguidos. */
export function checkAchievements(s: GameState): AchievementId[] {
  const got: AchievementId[] = [];
  const cond: Record<AchievementId, boolean> = {
    firstVillage: playerCities(s).some((c) => !c.capital),
    tenPuzzles: totalSolved(s) >= 10,
    fiftyPuzzles: totalSolved(s) >= 50,
    streak3: s.daily.best >= 3,
    streak7: s.daily.best >= 7,
    firstCapital: s.battlesWon.length > 0,
    allTechs: TECHS.every((t) => s.techs.includes(t.id)),
    level5: playerCities(s).some((c) => c.level >= 5),
    rating1200: s.rating.r >= 1200,
    rating1500: s.rating.r >= 1500,
    campaign: s.campaignWon,
  };
  for (const a of ACHIEVEMENTS)
    if (cond[a] && !s.achievements.includes(a)) {
      s.achievements.push(a);
      got.push(a);
    }
  return got;
}

export { cityIncome };
