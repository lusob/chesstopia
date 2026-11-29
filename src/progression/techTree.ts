// Árbol tecnológico = currículo de ajedrez. Cada tecnología desbloquea un tema de puzzles de Lichess.
export type ThemeId =
  | 'mateIn1'
  | 'hangingPiece'
  | 'fork'
  | 'backRankMate'
  | 'pawnEndgame'
  | 'pin'
  | 'mateIn2'
  | 'promotion'
  | 'skewer'
  | 'discoveredAttack'
  | 'rookEndgame'
  | 'deflection'
  | 'sacrifice'
  | 'mateIn3';

export interface Tech {
  id: ThemeId;
  tier: number; // 0 = gratis desde el inicio
  requires: ThemeId[];
  icon: string;
}

export const TECHS: Tech[] = [
  { id: 'mateIn1', tier: 0, requires: [], icon: '♚' },
  { id: 'hangingPiece', tier: 0, requires: [], icon: '🎁' },
  { id: 'fork', tier: 1, requires: ['hangingPiece'], icon: '🍴' },
  { id: 'backRankMate', tier: 1, requires: ['mateIn1'], icon: '🧱' },
  { id: 'pawnEndgame', tier: 1, requires: ['hangingPiece'], icon: '♟' },
  { id: 'pin', tier: 2, requires: ['fork'], icon: '📌' },
  { id: 'mateIn2', tier: 2, requires: ['backRankMate'], icon: '②' },
  { id: 'promotion', tier: 2, requires: ['pawnEndgame'], icon: '👑' },
  { id: 'skewer', tier: 3, requires: ['pin'], icon: '🍢' },
  { id: 'discoveredAttack', tier: 3, requires: ['pin'], icon: '💥' },
  { id: 'rookEndgame', tier: 3, requires: ['promotion'], icon: '♜' },
  { id: 'deflection', tier: 4, requires: ['discoveredAttack'], icon: '↪' },
  { id: 'sacrifice', tier: 4, requires: ['mateIn2', 'discoveredAttack'], icon: '🔥' },
  { id: 'mateIn3', tier: 5, requires: ['sacrifice'], icon: '③' },
];

export const THEMES: ThemeId[] = TECHS.map((t) => t.id);
export const STARTING_TECHS: ThemeId[] = TECHS.filter((t) => t.tier === 0).map((t) => t.id);
export const MAX_TIER = Math.max(...TECHS.map((t) => t.tier));

export const techById = (id: ThemeId): Tech => {
  const t = TECHS.find((x) => x.id === id);
  if (!t) throw new Error(`Tecnología desconocida: ${id}`);
  return t;
};

export function canResearch(id: ThemeId, owned: readonly ThemeId[]): boolean {
  if (owned.includes(id)) return false;
  return techById(id).requires.every((r) => owned.includes(r));
}
