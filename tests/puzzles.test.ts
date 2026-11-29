import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';
import { parseRaw, PuzzleSession, selectFromPool, validatePuzzle, type Puzzle } from '../src/chess/puzzles';
import { THEMES, type ThemeId } from '../src/progression/techTree';
import { THEMES as SCRIPT_THEMES } from '../scripts/themes.mjs';
import { LESSONS_ES } from '../src/ui/lessons';
import { LESSONS_EN } from '../src/ui/lessons/en';

const dir = path.resolve(__dirname, '../public/puzzles');
const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));

function all(): Puzzle[] {
  const out: Puzzle[] = [];
  for (const theme of Object.keys(index.themes) as ThemeId[])
    for (const band of Object.keys(index.themes[theme])) out.push(...parseRaw(theme, JSON.parse(fs.readFileSync(path.join(dir, theme, `${band}.json`), 'utf8'))));
  return out;
}

describe('base de puzzles', () => {
  const puzzles = all();

  it('los temas del script y del juego coinciden y tienen lección', () => {
    expect([...SCRIPT_THEMES].sort()).toEqual([...THEMES].sort());
    for (const t of THEMES) {
      expect(index.themes[t], t).toBeTruthy();
      expect(LESSONS_ES[t], t).toBeTruthy();
      expect(LESSONS_EN[t]?.points.length, t).toBe(LESSONS_ES[t].points.length);
    }
  });

  it('hay suficientes puzzles en todo el rango 600–1900', () => {
    expect(puzzles.length).toBeGreaterThan(5000);
    for (const t of THEMES) expect(Object.keys(index.themes[t]).length, t).toBeGreaterThanOrEqual(12);
    for (const p of puzzles) {
      expect(p.rating).toBeGreaterThanOrEqual(600);
      expect(p.rating).toBeLessThan(1900);
    }
  });

  it('todo puzzle tiene solución legal según chess.js', () => {
    const bad = puzzles.filter((p) => !validatePuzzle(p));
    expect(bad.map((p) => p.id)).toEqual([]);
  }, 60_000);

  it('los mates acaban en jaque mate', () => {
    for (const p of puzzles.filter((x) => x.theme.startsWith('mateIn'))) {
      const c = new Chess(p.fen);
      for (const m of p.moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      expect(c.isCheckmate(), p.id).toBe(true);
    }
  }, 60_000);

  it('una sesión se resuelve jugando la solución', () => {
    for (const p of puzzles.slice(0, 300)) {
      const s = new PuzzleSession(p);
      s.start();
      expect(s.chess.turn()).toBe(s.playerColor);
      let solved = false;
      while (!solved) {
        const r = s.tryMove(s.expected);
        expect(r.kind).not.toBe('wrong');
        if (r.kind === 'solved') solved = true;
        else s.applyReply();
      }
      expect(s.score()).toBe(1);
    }
  });

  it('una jugada incorrecta cuenta como error y no avanza', () => {
    const p = puzzles.find((x) => x.theme === 'fork')!;
    const s = new PuzzleSession(p);
    s.start();
    const wrong = s.chess.moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') !== s.expected)!;
    const c2 = new Chess(s.chess.fen());
    c2.move(wrong);
    if (c2.isCheckmate()) return; // mate alternativo: válido
    expect(s.tryMove(wrong.from + wrong.to + (wrong.promotion ?? '')).kind).toBe('wrong');
    expect(s.mistakes).toBe(1);
    expect(s.step).toBe(1);
  });

  it('el selector respeta ±150 y evita repetidos', () => {
    const pool = puzzles.filter((p) => p.theme === 'fork');
    let seed = 3;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const seen: string[] = [];
    for (let i = 0; i < 50; i++) {
      const p = selectFromPool(pool, 1100, seen, rand)!;
      expect(Math.abs(p.rating - 1100)).toBeLessThanOrEqual(150);
      expect(seen).not.toContain(p.id);
      seen.push(p.id);
    }
  });
});
