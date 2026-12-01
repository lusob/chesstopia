// Persistencia en localStorage + exportar/importar progreso.
import { normalize } from './settings';
import type { GameState } from './store';
import { BOARD_THEMES, DEFAULT_BOARD } from '../chess/board';
import { CAPTURE_STYLES, DEFAULT_CAPTURE, DEFAULT_FX, DEFAULT_PIECES, FX_STYLES, PIECE_SETS } from '../progression/cosmetics';
import { nameCity } from '../world/world';
import type { Lang } from '../world/names';
import { addSea } from '../world/mapgen';

/** Adapta partidas guardadas con versiones anteriores. */
export function migrate(s: GameState): GameState {
  s.ownedBoardThemes = s.ownedBoardThemes.filter((b) => b in BOARD_THEMES);
  if (!s.ownedBoardThemes.includes(DEFAULT_BOARD)) s.ownedBoardThemes.unshift(DEFAULT_BOARD);
  if (!(s.boardTheme in BOARD_THEMES)) s.boardTheme = DEFAULT_BOARD;
  // v0.2: nombres de ciudad por tribu (los pueblos libres no tienen)
  for (const c of s.world.cities) {
    if (c.name !== undefined && c.name !== null) continue;
    c.name = null;
    if (c.owner !== null) nameCity(s, c, c.owner === 'player' ? 'player' : (c.owner as Lang));
  }
  s.pending ??= null;
  // v0.5: juegos de piezas y celebraciones de la tienda
  s.ownedPieceSets = (s.ownedPieceSets ?? []).filter((p) => p in PIECE_SETS);
  if (!s.ownedPieceSets.includes(DEFAULT_PIECES)) s.ownedPieceSets.unshift(DEFAULT_PIECES);
  if (!s.ownedPieceSets.includes(s.pieceSet)) s.pieceSet = DEFAULT_PIECES;
  s.ownedFx = (s.ownedFx ?? []).filter((f) => f in FX_STYLES);
  if (!s.ownedFx.includes(DEFAULT_FX)) s.ownedFx.unshift(DEFAULT_FX);
  if (!s.ownedFx.includes(s.victoryFx)) s.victoryFx = DEFAULT_FX;
  // v0.6: animaciones de captura
  s.ownedCaptureFx = (s.ownedCaptureFx ?? []).filter((c) => c in CAPTURE_STYLES);
  for (const free of ['fade', DEFAULT_CAPTURE]) if (!s.ownedCaptureFx.includes(free)) s.ownedCaptureFx.push(free);
  if (!s.ownedCaptureFx.includes(s.captureFx)) s.captureFx = DEFAULT_CAPTURE;
  // v0.3: tribus rivales que crecen y atacan
  s.rivalPower ??= [0, 0, 0, 0, 0];
  s.threat ??= null;
  s.lastRaidTurn ??= 0;
  // v0.7: islotes, pecios y faros (solo en mar aún sin descubrir)
  if (!s.world.sea) addSea(s.world, new Set(s.revealed));
  s.settings = normalize(s.settings);
  return s;
}

const KEY = 'chesstopia.save.v1';

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    return s.version === 1 ? migrate(s) : null;
  } catch {
    return null;
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
export function saveGame(s: GameState) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* almacenamiento lleno o bloqueado: se sigue jugando */
    }
  }, 150);
}

export function deleteSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}

export function exportSave(s: GameState) {
  const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `chesstopia-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importSave(file: File): Promise<GameState> {
  const s = JSON.parse(await file.text()) as GameState;
  if (s.version !== 1 || !s.world || !Array.isArray(s.techs)) throw new Error('Archivo no válido');
  return migrate(s);
}
