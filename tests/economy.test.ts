import { describe, expect, it } from 'vitest';
import { battleHelps, battleReward, BATTLE_RULES, celebrationTier, cityIncome, puzzleReward, techCost, turnIncome } from '../src/progression/economy';
import { canResearch, STARTING_TECHS, TECHS } from '../src/progression/techTree';
import { pickMove, TRIBES, engineSettings, STOCKFISH_MIN_ELO } from '../src/progression/rivals';
import { generateWorld } from '../src/world/mapgen';
import { newGameState } from '../src/state/store';
import * as W from '../src/world/world';

describe('economía', () => {
  it('las ciudades de más nivel dan más ★', () => {
    for (let l = 1; l < 5; l++) expect(cityIncome(l + 1, false)).toBeGreaterThan(cityIncome(l, false));
    expect(cityIncome(1, true)).toBeGreaterThan(cityIncome(1, false));
    expect(turnIncome([{ level: 1, capital: true }, { level: 2 }])).toBe(cityIncome(1, true) + cityIncome(2, false));
  });

  it('las tecnologías cuestan más según el nivel y el imperio', () => {
    expect(techCost('mateIn1', 1)).toBe(0);
    expect(techCost('pin', 1)).toBeGreaterThan(techCost('fork', 1));
    expect(techCost('fork', 5)).toBeGreaterThan(techCost('fork', 1));
  });

  it('resolver limpio da más ★ que con ayuda', () => {
    expect(puzzleReward(true)).toBeGreaterThan(puzzleReward(false));
    expect(puzzleReward(false)).toBeGreaterThan(0);
  });

  it('las unidades suman ayudas con tope según el tipo de partida', () => {
    const army = [{ type: 'knight' }, { type: 'knight' }, { type: 'queen' }, { type: 'rook' }] as const;
    expect(battleHelps(army, 'skirmish')).toEqual({ hint: 1, threats: 1, time: 2, undo: 1 });
    expect(battleHelps(army, 'final')).toEqual({ hint: 0, threats: 1, time: 2, undo: 1 });
  });
  it('deshacer depende del tamaño del ejército', () => {
    expect(battleHelps([{ type: 'pawn' }, { type: 'pawn' }]).undo).toBe(0);
    expect(battleHelps([{ type: 'pawn' }, { type: 'pawn' }, { type: 'pawn' }]).undo).toBe(1);
    expect(battleHelps(Array.from({ length: 5 }, () => ({ type: 'pawn' as const }))).undo).toBe(2);
  });
  it('las escaramuzas son más rápidas y el jefe juega más flojo', () => {
    expect(BATTLE_RULES.skirmish.minutes).toBeLessThan(BATTLE_RULES.final.minutes);
    expect(BATTLE_RULES.final.maxHints).toBe(0);
    expect(engineSettings(TRIBES[2], BATTLE_RULES.skirmish.eloOffset).blunderRate).toBeGreaterThan(engineSettings(TRIBES[2]).blunderRate);
  });
});

describe('recompensa y celebración de victorias', () => {
  it('crecen con el ELO del rival', () => {
    expect(battleReward('final', 1600).stars).toBeGreaterThan(battleReward('final', 800).stars);
    expect(battleReward('final', 800).stars).toBeGreaterThan(battleReward('skirmish', 800).stars);
    expect(battleReward('final', 1600).gems).toBeGreaterThan(battleReward('final', 800).gems);
    expect(celebrationTier('skirmish', 650)).toBe(1);
    expect(celebrationTier('final', 1600)).toBe(4);
    for (let e = 600; e < 1700; e += 50) expect(celebrationTier('final', e + 50)).toBeGreaterThanOrEqual(celebrationTier('final', e));
  });
});

describe('árbol tecnológico', () => {
  it('es acíclico y los requisitos son de nivel inferior', () => {
    for (const t of TECHS)
      for (const r of t.requires) {
        const req = TECHS.find((x) => x.id === r)!;
        expect(req.tier).toBeLessThan(t.tier);
      }
  });
  it('respeta requisitos', () => {
    expect(canResearch('fork', STARTING_TECHS)).toBe(true);
    expect(canResearch('pin', STARTING_TECHS)).toBe(false);
    expect(canResearch('mateIn1', STARTING_TECHS)).toBe(false); // ya la tiene
  });
});

describe('rivales', () => {
  it('ELO creciente y respetando el mínimo de Stockfish', () => {
    for (let i = 1; i < TRIBES.length; i++) expect(TRIBES[i].elo).toBeGreaterThan(TRIBES[i - 1].elo);
    for (const t of TRIBES) expect(engineSettings(t).elo).toBeGreaterThanOrEqual(STOCKFISH_MIN_ELO);
    expect(engineSettings(TRIBES[0]).blunderRate).toBeGreaterThan(0);
    expect(engineSettings(TRIBES[4]).blunderRate).toBe(0);
  });
  it('el rival fuerte juega la mejor jugada sin estilo agresivo', () => {
    const c = [
      { uci: 'e2e4', scoreCp: 50, isCapture: false, isCheck: false },
      { uci: 'd2d4', scoreCp: 40, isCapture: false, isCheck: false },
    ];
    expect(pickMove(c, TRIBES[3], () => 0.99)).toBe('e2e4');
  });
});

describe('reglas del mapa', () => {
  const fresh = () => {
    const s = newGameState(generateWorld(42));
    W.initialReveal(s);
    return s;
  };
  it('hay un pueblo conquistable al empezar', () => {
    const s = fresh();
    const ok = s.world.cities.filter((c) => c.owner === null && W.villageStatus(s, c) === 'ok');
    expect(ok.length).toBeGreaterThan(0);
  });
  it('fin de turno cobra ★', () => {
    const s = fresh();
    const before = s.stars;
    const inc = W.endTurn(s);
    expect(inc).toBeGreaterThan(0);
    expect(s.stars).toBe(before + inc);
    expect(s.turn).toBe(2);
  });
  it('reclutar, mover y revelar niebla', () => {
    const s = fresh();
    const cap = W.playerCapital(s);
    const u = W.trainUnit(s, cap.id, 'pawn')!;
    expect(u).toBeTruthy();
    expect(W.moveTargets(s, u)).toEqual([]); // recién reclutada
    W.endTurn(s);
    const targets = W.moveTargets(s, u);
    expect(targets.length).toBeGreaterThan(0);
    const before = s.revealed.length;
    W.moveUnit(s, u.id, targets[0].x, targets[0].y);
    expect(s.revealed.length).toBeGreaterThanOrEqual(before);
    expect(W.moveTargets(s, u)).toEqual([]);
  });
  it('conquistar todas las tribus gana la campaña', () => {
    const s = fresh();
    for (const t of TRIBES) W.conquerTribe(s, t.id);
    expect(s.campaignWon).toBe(true);
    expect(s.world.cities.filter((c) => c.capital).every((c) => c.owner === 'player')).toBe(true);
  });
  it('comprar tecnología gasta ★', () => {
    const s = fresh();
    s.stars = 100;
    expect(W.buyTech(s, 'fork')).toBe(true);
    expect(s.stars).toBe(100 - techCost('fork', 1));
    expect(W.buyTech(s, 'mateIn3')).toBe(false);
  });
});
