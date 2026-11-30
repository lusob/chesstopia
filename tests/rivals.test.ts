import { describe, expect, it } from 'vitest';
import { generateWorld, dist } from '../src/world/mapgen';
import { newGameState } from '../src/state/store';
import * as W from '../src/world/world';
import * as R from '../src/world/rivals';

const fresh = (seed = 42) => {
  const s = newGameState(generateWorld(seed));
  W.initialReveal(s);
  return s;
};

/** Pasa turnos con el turno rival, como hace el juego. */
function play(s: ReturnType<typeof fresh>, turns: number) {
  const ev: R.RivalEvent[] = [];
  for (let i = 0; i < turns; i++) {
    W.endTurn(s);
    ev.push(...R.rivalTurn(s));
  }
  return ev;
}

describe('tribus rivales', () => {
  it('no hacen nada los primeros turnos', () => {
    const s = fresh();
    expect(play(s, R.RIVAL_RULES.growFrom - 2)).toEqual([]);
  });

  it('crecen con el tiempo: más pueblos o niveles y más ELO', () => {
    const s = fresh();
    const before = s.world.cities.filter((c) => typeof c.owner === 'number').length;
    const ev = play(s, 30);
    expect(ev.some((e) => e.kind === 'expand' || e.kind === 'grow')).toBe(true);
    expect(s.rivalPower.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(s.world.cities.filter((c) => typeof c.owner === 'number').length).toBeGreaterThanOrEqual(before);
    for (const e of ev.filter((x) => x.kind === 'expand')) {
      const c = s.world.cities.find((x) => x.id === e.cityId)!;
      expect(c.name).toBeTruthy();
    }
    for (let i = 0; i < 5; i++) expect(R.eloBonus(s, i)).toBeLessThanOrEqual(R.RIVAL_RULES.maxEloBonus);
  });

  it('es determinista por semilla y turno', () => {
    const a = fresh(7);
    const b = fresh(7);
    expect(play(a, 25)).toEqual(play(b, 25));
  });

  it('una tribu conquistada deja de crecer', () => {
    const s = fresh();
    s.battlesWon = [0, 1, 2, 3, 4];
    play(s, 30);
    expect(s.rivalPower).toEqual([0, 0, 0, 0, 0]);
  });

  it('no se quedan pueblos pegados a tus ciudades', () => {
    const s = fresh();
    play(s, 40);
    const mine = W.playerCities(s);
    // los pueblos que ganan las tribus nunca están a distancia 1 de una ciudad tuya
    for (const c of s.world.cities.filter((x) => typeof x.owner === 'number' && !x.capital && x.upgradedTurn > 0))
      expect(mine.some((m) => dist(m, c) <= 1)).toBe(false);
  });

  it('atacan ciudades cercanas sin defensa; una unidad al lado la defiende', () => {
    const s = fresh();
    const cap = W.playerCapital(s);
    // Le damos al jugador una ciudad junto a una capital rival
    const rival = W.rivalCapital(s, 1)!;
    const target = s.world.cities.find((c) => !c.capital && dist(c, rival) <= 4)!;
    target.owner = 'player';
    target.name = 'Prueba';
    s.turn = R.RIVAL_RULES.raidFrom;
    let raided: R.RivalEvent | undefined;
    for (let i = 0; i < 40 && !raided; i++) {
      W.endTurn(s);
      raided = R.rivalTurn(s).find((e) => e.kind === 'raid' || e.kind === 'repelled');
      if (raided?.kind === 'raid' && raided.cityId !== target.id) {
        s.threat = null;
        raided = undefined;
      }
    }
    expect(raided?.kind).toBe('raid');
    expect(s.threat?.cityId).toBe(target.id);
    // Nunca se ataca la capital del jugador
    expect(s.threat?.cityId).not.toBe(cap.id);

    // Defensa fallida: la ciudad pasa a la tribu atacante
    const tribe = s.threat!.tribe;
    const c = R.loseCity(s)!;
    expect(c.owner).toBe(tribe);
    expect(s.threat).toBeNull();

    // Con una unidad al lado, el ataque se rechaza solo
    c.owner = 'player';
    s.units.push({ id: 99, type: 'pawn', x: c.x, y: c.y, moved: false });
    s.lastRaidTurn = 0;
    let ev: R.RivalEvent | undefined;
    for (let i = 0; i < 60 && !ev; i++) {
      W.endTurn(s);
      ev = R.rivalTurn(s).find((e) => (e.kind === 'raid' || e.kind === 'repelled') && e.cityId === c.id);
      if (s.threat && s.threat.cityId !== c.id) s.threat = null;
    }
    expect(ev?.kind).toBe('repelled');
  });

  it('respeta el tiempo entre ataques y no ataca con una amenaza abierta', () => {
    const s = fresh();
    const rival = W.rivalCapital(s, 0)!;
    for (const c of s.world.cities.filter((x) => !x.capital && dist(x, rival) <= 4)) c.owner = 'player';
    s.turn = 20;
    s.threat = { cityId: 1, tribe: 0 };
    W.endTurn(s);
    expect(R.rivalTurn(s).some((e) => e.kind === 'raid')).toBe(false);
    s.threat = null;
    s.lastRaidTurn = s.turn;
    W.endTurn(s);
    expect(R.rivalTurn(s).some((e) => e.kind === 'raid' || e.kind === 'repelled')).toBe(false);
  });
});
