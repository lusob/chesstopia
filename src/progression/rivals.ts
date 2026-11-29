// Tribus rivales: cada jefe es un rival con ELO creciente y estilo propio.
export type RivalStyle = 'random' | 'aggressive' | 'defensive' | 'positional' | 'tactical';

export interface Tribe {
  id: number;
  key: string; // clave i18n
  color: number;
  colorCss: string;
  elo: number;
  style: RivalStyle;
  bossIcon: string;
  board: string; // terreno del tablero en sus batallas
}

export const PLAYER_COLOR = 0x3182ce;
export const PLAYER_COLOR_CSS = '#3182ce';

export const TRIBES: Tribe[] = [
  { id: 0, key: 'tribe.pawns', color: 0xe53e3e, colorCss: '#e53e3e', elo: 800, style: 'random', bossIcon: '🤡', board: 'desert' },
  { id: 1, key: 'tribe.forest', color: 0x38a169, colorCss: '#2f855a', elo: 1000, style: 'aggressive', bossIcon: '🐺', board: 'jungle' },
  { id: 2, key: 'tribe.mountain', color: 0x805ad5, colorCss: '#805ad5', elo: 1200, style: 'defensive', bossIcon: '🐻', board: 'stone' },
  { id: 3, key: 'tribe.river', color: 0xdd6b20, colorCss: '#dd6b20', elo: 1400, style: 'positional', bossIcon: '🦊', board: 'ocean' },
  { id: 4, key: 'tribe.ice', color: 0x00b5d8, colorCss: '#0987a0', elo: 1600, style: 'tactical', bossIcon: '🦉', board: 'snow' },
];

export const STOCKFISH_MIN_ELO = 1320;

export interface EngineSettings {
  elo: number; // UCI_Elo (≥ 1320)
  movetimeMs: number;
  multiPv: number;
  /** Probabilidad de no jugar la mejor jugada (para ELO < mínimo de Stockfish). */
  blunderRate: number;
}

export function engineSettings(tribe: Tribe, eloOffset = 0): EngineSettings {
  const elo = tribe.elo + eloOffset;
  const below = Math.max(0, STOCKFISH_MIN_ELO - elo);
  return {
    elo: Math.max(STOCKFISH_MIN_ELO, elo),
    movetimeMs: 250 + Math.round(elo / 4),
    multiPv: below > 0 ? 5 : tribe.style === 'aggressive' || tribe.style === 'tactical' ? 3 : 1,
    blunderRate: Math.min(0.7, below / 800),
  };
}

export interface Candidate {
  uci: string;
  scoreCp: number; // desde el punto de vista del motor
  isCapture: boolean;
  isCheck: boolean;
}

/**
 * Elige una jugada entre las candidatas del motor según el estilo del rival.
 * `rand` se inyecta para poder testear.
 */
export function pickMove(cands: Candidate[], tribe: Tribe, rand: () => number, randomLegal?: () => string, eloOffset = 0): string {
  if (!cands.length) return randomLegal ? randomLegal() : '';
  const s = engineSettings(tribe, eloOffset);
  const best = cands[0];
  // Jugada "razonable" aleatoria para los rivales flojos
  if (rand() < s.blunderRate) {
    if (randomLegal && rand() < 0.25) return randomLegal();
    // Evita regalar demasiado: candidatas que no pierden más de ~3 peones frente a la mejor
    const ok = cands.filter((c) => best.scoreCp - c.scoreCp < 300);
    return ok[Math.floor(rand() * ok.length)].uci;
  }
  if (tribe.style === 'aggressive' || tribe.style === 'tactical') {
    const sharp = cands.find((c) => (c.isCheck || c.isCapture) && best.scoreCp - c.scoreCp < (tribe.style === 'tactical' ? 30 : 80));
    if (sharp && rand() < 0.6) return sharp.uci;
  }
  return best.uci;
}
