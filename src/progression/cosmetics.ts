// Cosméticos de la tienda (se compran con 💎): tableros temáticos, juegos de piezas y celebraciones.
import { KEEP_OVERLAY, squareTexture } from '../chess/textures';
import type { CaptureStyle } from '../chess/captureFx';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export const RARITY_COLOR: Record<Rarity, string> = { common: '#7f8ea0', rare: '#3b8fe0', epic: '#9f5ee8', legendary: '#f0a030' };

/** Dibujos que se superponen a cada casilla (SVG 50×50, en blanco/negro translúcido o a color). */
export type Pattern = 'facets' | 'grass' | 'dunes' | 'waves' | 'snow' | 'cracks' | 'leaves' | 'grain' | 'veins' | 'sprinkles' | 'lava' | 'stars' | 'lattice';

export interface BoardTheme {
  light: string;
  dark: string;
  edge: string;
  edge2: string;
  pattern: Pattern;
  cost: number;
  rarity: Rarity;
}

/** Tableros: los seis de las tribus (se ven en sus batallas) y otros de la tienda. */
export const BOARD_THEMES: Record<string, BoardTheme> = {
  meadow: { light: '#b8e47e', dark: '#6fb444', edge: '#9a6a3c', edge2: '#6e4a28', pattern: 'grass', cost: 0, rarity: 'common' },
  desert: { light: '#f7e1a8', dark: '#e2b468', edge: '#c08a4a', edge2: '#8f6233', pattern: 'dunes', cost: 2, rarity: 'common' },
  ocean: { light: '#bfeef5', dark: '#5fbcdc', edge: '#3b86b3', edge2: '#265c80', pattern: 'waves', cost: 3, rarity: 'common' },
  snow: { light: '#f5fafd', dark: '#a9cbe0', edge: '#7b9bb5', edge2: '#566f85', pattern: 'snow', cost: 3, rarity: 'common' },
  stone: { light: '#d8d2e4', dark: '#9d93b5', edge: '#6b6282', edge2: '#4a4360', pattern: 'cracks', cost: 4, rarity: 'common' },
  jungle: { light: '#8fdcaa', dark: '#3e9e6a', edge: '#7a5230', edge2: '#533720', pattern: 'leaves', cost: 4, rarity: 'common' },
  wood: { light: '#f0d4a0', dark: '#b47a45', edge: '#7a4a24', edge2: '#4e2d14', pattern: 'grain', cost: 5, rarity: 'rare' },
  marble: { light: '#f4f4f6', dark: '#8a8f9c', edge: '#5b606c', edge2: '#3b3f48', pattern: 'veins', cost: 6, rarity: 'rare' },
  candy: { light: '#ffe3f0', dark: '#ff9cc8', edge: '#e0679f', edge2: '#a83d72', pattern: 'sprinkles', cost: 8, rarity: 'epic' },
  lava: { light: '#8a6e66', dark: '#4a3434', edge: '#3a2a2a', edge2: '#1d1416', pattern: 'lava', cost: 10, rarity: 'epic' },
  space: { light: '#3c3f8f', dark: '#1d1d4f', edge: '#2a2560', edge2: '#15123a', pattern: 'stars', cost: 12, rarity: 'legendary' },
  polyisle: { light: '#bfe47e', dark: '#5fae45', edge: '#8a5a33', edge2: '#5e3a1e', pattern: 'facets', cost: 12, rarity: 'legendary' },
  royal: { light: '#ffe08a', dark: '#7a3fb0', edge: '#c08a1a', edge2: '#7a5408', pattern: 'lattice', cost: 15, rarity: 'legendary' },
};
export const DEFAULT_BOARD = 'meadow';

const svgUrl = (body: string) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'>${body}</svg>`)}")`;

/** Dibujo de una casilla. `dark` cambia la tinta para que se lea en las casillas oscuras. */
export function patternBg(p: Pattern, dark: boolean): string {
  const ink = dark ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.09)';
  const ink2 = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.05)';
  switch (p) {
    case 'facets':
      return 'none';
    case 'grass':
      return svgUrl(
        `<path d='M8 38 l3 -7 l2 7 M12 38 l3 -5' stroke='${ink}' stroke-width='2' fill='none' stroke-linecap='round'/><path d='M34 18 l3 -7 l2 7 M38 18 l3 -5' stroke='${ink}' stroke-width='2' fill='none' stroke-linecap='round'/>` +
          (dark ? '' : `<circle cx='38' cy='38' r='2.4' fill='rgba(255,240,120,.8)'/><circle cx='12' cy='14' r='2' fill='rgba(255,170,200,.75)'/>`),
      );
    case 'dunes':
      return svgUrl(`<path d='M2 20 Q14 12 26 20 T50 20' stroke='${ink}' stroke-width='2.5' fill='none'/><path d='M0 38 Q12 30 24 38 T48 38' stroke='${ink2}' stroke-width='2.5' fill='none'/>`);
    case 'waves':
      return svgUrl(`<path d='M6 18 q6 -6 12 0 q6 6 12 0' stroke='${ink}' stroke-width='2.4' fill='none' stroke-linecap='round'/><path d='M20 38 q6 -6 12 0 q6 6 12 0' stroke='${ink2}' stroke-width='2.4' fill='none' stroke-linecap='round'/>`);
    case 'snow': {
      const flake = (x: number, y: number, r: number) => `<path d='M${x - r} ${y} H${x + r} M${x} ${y - r} V${y + r} M${x - r * 0.7} ${y - r * 0.7} L${x + r * 0.7} ${y + r * 0.7} M${x + r * 0.7} ${y - r * 0.7} L${x - r * 0.7} ${y + r * 0.7}' stroke='${dark ? 'rgba(255,255,255,.55)' : 'rgba(120,170,210,.45)'}' stroke-width='1.6' stroke-linecap='round'/>`;
      return svgUrl(flake(14, 14, 5) + flake(36, 34, 4) + flake(40, 10, 2.5));
    }
    case 'cracks':
      return svgUrl(`<path d='M4 10 L16 18 L14 28 L24 34 M34 4 L32 14 L42 20' stroke='${ink}' stroke-width='1.8' fill='none' stroke-linejoin='round'/><rect x='1' y='1' width='48' height='48' fill='none' stroke='${ink2}' stroke-width='2'/>`);
    case 'leaves':
      return svgUrl(`<ellipse cx='14' cy='16' rx='8' ry='3.5' transform='rotate(-35 14 16)' fill='${ink}'/><ellipse cx='36' cy='36' rx='8' ry='3.5' transform='rotate(25 36 36)' fill='${ink2}'/><path d='M8 20 L20 12' stroke='${ink2}' stroke-width='1'/>`);
    case 'grain':
      return svgUrl(
        `<path d='M0 8 Q12 5 25 9 T50 7 M0 20 Q14 17 26 21 T50 19 M0 33 Q10 30 24 34 T50 32 M0 45 Q16 42 27 46 T50 44' stroke='${dark ? 'rgba(60,30,10,.28)' : 'rgba(120,70,20,.18)'}' stroke-width='1.6' fill='none'/><ellipse cx='36' cy='26' rx='4' ry='2' fill='none' stroke='${dark ? 'rgba(60,30,10,.3)' : 'rgba(120,70,20,.2)'}' stroke-width='1.4'/>`,
      );
    case 'veins':
      return svgUrl(`<path d='M0 12 C12 18 18 6 30 16 S44 30 50 24 M10 50 C16 38 28 44 34 32' stroke='${dark ? 'rgba(255,255,255,.28)' : 'rgba(80,90,110,.2)'}' stroke-width='1.4' fill='none'/><path d='M22 0 C24 8 18 12 22 20' stroke='${dark ? 'rgba(255,255,255,.18)' : 'rgba(80,90,110,.12)'}' stroke-width='1' fill='none'/>`);
    case 'sprinkles': {
      const cols = ['#ff5d8f', '#ffd54a', '#5fd3c6', '#8f7cff', '#ffffff', '#7fd36a'];
      let b = '';
      const pts: [number, number, number][] = [[8, 10, 30], [30, 8, -20], [42, 26, 60], [16, 32, -45], [30, 42, 10], [6, 44, 80]];
      pts.forEach(([x, y, r], i) => (b += `<rect x='${x}' y='${y}' width='7' height='2.6' rx='1.3' transform='rotate(${r} ${x + 3.5} ${y + 1.3})' fill='${cols[(i + (dark ? 2 : 0)) % cols.length]}' opacity='.85'/>`));
      return svgUrl(b);
    }
    case 'lava':
      return dark
        ? svgUrl(`<path d='M2 14 L14 20 L12 32 L26 38 L30 48 M36 2 L34 14 L48 22' stroke='#ff7a1a' stroke-width='1.8' fill='none' stroke-linejoin='round' opacity='.75'/><path d='M2 14 L14 20 L12 32 L26 38' stroke='#ffd166' stroke-width='.8' fill='none' opacity='.7'/>`)
        : svgUrl(`<circle cx='12' cy='14' r='2' fill='#ff9a3c' opacity='.7'/><circle cx='36' cy='34' r='1.6' fill='#ffd166' opacity='.7'/><path d='M30 6 L36 12' stroke='rgba(0,0,0,.25)' stroke-width='1.5'/>`);
    case 'stars':
      return svgUrl(
        `<circle cx='8' cy='10' r='1.2' fill='#fff'/><circle cx='30' cy='6' r='.9' fill='#fff' opacity='.8'/><circle cx='42' cy='30' r='1.4' fill='#fff'/><circle cx='18' cy='38' r='.9' fill='#cfe3ff'/><path d='M26 24 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 z' fill='#fff7c2' opacity='${dark ? 0.9 : 0.6}'/>` +
          (dark ? `<circle cx='40' cy='42' r='4' fill='#f6ad55'/><ellipse cx='40' cy='42' rx='7' ry='1.6' fill='none' stroke='#fbd38d' stroke-width='1'/>` : ''),
      );
    case 'lattice':
      return svgUrl(`<path d='M25 3 L47 25 L25 47 L3 25 Z' fill='none' stroke='${dark ? 'rgba(255,215,110,.45)' : 'rgba(150,90,10,.25)'}' stroke-width='2'/><circle cx='25' cy='25' r='3' fill='${dark ? 'rgba(255,215,110,.55)' : 'rgba(150,90,10,.3)'}'/>`);
  }
}

/**
 * Variables CSS de un tablero: colores, marco y la textura de cada variante de casilla
 * (--l0..--l2 claras, --d0..--d2 oscuras). `size` y `variants` bajan para las miniaturas.
 */
export function boardVars(id: string, size = 160, variants = 3): Record<string, string> {
  const t = BOARD_THEMES[id] ?? BOARD_THEMES[DEFAULT_BOARD];
  const out: Record<string, string> = { '--light': t.light, '--dark': t.dark, '--edge': t.edge, '--edge2': t.edge2 };
  for (let v = 0; v < 3; v++) {
    const vv = Math.min(v, variants - 1);
    for (const dark of [false, true]) {
      const tex = `url("${squareTexture(t.pattern, dark ? t.dark : t.light, dark, vv, size)}") center/cover`;
      const over = KEEP_OVERLAY[t.pattern] ? `${patternBg(t.pattern, dark)} center/100% 100%, ` : '';
      out[`--${dark ? 'd' : 'l'}${v}`] = `${over}${tex}, ${dark ? t.dark : t.light}`;
    }
  }
  return out;
}
export const boardStyle = (id: string, size?: number, variants?: number) =>
  Object.entries(boardVars(id, size, variants))
    .map(([k, v]) => `${k}:${v}`)
    .join(';');

// ---------------- Juegos de piezas ----------------
export interface PieceSide {
  light: string;
  dark: string;
  stroke: string;
}
export type Finish = 'matte' | 'gloss' | 'metal' | 'glass';
export interface PieceSet {
  w: PieceSide;
  b: PieceSide;
  cost: number;
  rarity: Rarity;
  finish: Finish;
  /** Formas propias (personajes) en lugar de las clásicas. */
  shapes?: 'heroes';
}
export const PIECE_SETS: Record<string, PieceSet> = {
  classic: { w: { light: '#fffdf7', dark: '#d9dfe6', stroke: '#2a3140' }, b: { light: '#46505f', dark: '#262c36', stroke: '#11151b' }, cost: 0, rarity: 'common', finish: 'gloss' },
  wood: { w: { light: '#f5dcaa', dark: '#d6ad6d', stroke: '#5a3a1d' }, b: { light: '#8a5a33', dark: '#5e3a1e', stroke: '#2e1b0c' }, cost: 5, rarity: 'rare', finish: 'matte' },
  ice: { w: { light: '#f0fbff', dark: '#b6e3f5', stroke: '#2f6f99' }, b: { light: '#2f6497', dark: '#1b3c5e', stroke: '#0a1a2b' }, cost: 7, rarity: 'rare', finish: 'glass' },
  jewel: { w: { light: '#e3f7ff', dark: '#9fd8f2', stroke: '#1e5f86' }, b: { light: '#c2304b', dark: '#82172d', stroke: '#3d0812' }, cost: 9, rarity: 'epic', finish: 'glass' },
  candy: { w: { light: '#ffe6f2', dark: '#ffb0d4', stroke: '#a3416e' }, b: { light: '#7a4a2e', dark: '#55311b', stroke: '#2a160b' }, cost: 10, rarity: 'epic', finish: 'gloss' },
  heroes: { w: { light: '#fff8ea', dark: '#e9d6b4', stroke: '#3a2a1a' }, b: { light: '#55648a', dark: '#323d5c', stroke: '#0f1626' }, cost: 15, rarity: 'legendary', finish: 'matte', shapes: 'heroes' },
  gold: { w: { light: '#ffe38f', dark: '#e0a526', stroke: '#7a4d05' }, b: { light: '#4b4266', dark: '#2a2240', stroke: '#e8b53a' }, cost: 15, rarity: 'legendary', finish: 'metal' },
};
export const DEFAULT_PIECES = 'classic';
let currentSet = DEFAULT_PIECES;
export const setPieceSet = (id: string) => (currentSet = id in PIECE_SETS ? id : DEFAULT_PIECES);
export const pieceSet = (): PieceSet => PIECE_SETS[currentSet];
export const pieceSetId = () => currentSet;

// ---------------- Celebraciones de victoria ----------------
export type FxShape = 'rect' | 'coin' | 'heart' | 'flake' | 'star';
export interface FxStyle {
  colors: string[];
  shape: FxShape;
  icon: string;
  /** Fuegos artificiales extra. */
  boom: number;
  cost: number;
  rarity: Rarity;
}
export const FX_STYLES: Record<string, FxStyle> = {
  classic: { colors: ['#f6e05e', '#f56565', '#48bb78', '#4299e1', '#ed64a6', '#9f7aea', '#ed8936'], shape: 'rect', icon: '🎉', boom: 0, cost: 0, rarity: 'common' },
  gold: { colors: ['#ffd54a', '#f6c445', '#e0a526', '#fff3b0'], shape: 'coin', icon: '🏆', boom: 0, cost: 4, rarity: 'rare' },
  hearts: { colors: ['#ff5d8f', '#f56565', '#ffb3c7', '#ffffff'], shape: 'heart', icon: '❤', boom: 0, cost: 4, rarity: 'rare' },
  snow: { colors: ['#ffffff', '#cfeeff', '#9fd1ee'], shape: 'flake', icon: '✨', boom: 0, cost: 7, rarity: 'epic' },
  cosmic: { colors: ['#b794f4', '#63b3ed', '#f6e05e', '#ffffff', '#ed64a6'], shape: 'star', icon: '💥', boom: 1, cost: 12, rarity: 'legendary' },
};
export const DEFAULT_FX = 'classic';

// ---------------- Animaciones de captura ----------------
export const CAPTURE_STYLES: Record<CaptureStyle, { icon: string; cost: number; rarity: Rarity }> = {
  fade: { icon: '✨', cost: 0, rarity: 'common' },
  launch: { icon: '💥', cost: 0, rarity: 'common' },
  shatter: { icon: '💔', cost: 5, rarity: 'rare' },
  explode: { icon: '🔥', cost: 8, rarity: 'epic' },
  stardust: { icon: '✨', cost: 10, rarity: 'legendary' },
};
export const DEFAULT_CAPTURE: CaptureStyle = 'launch';
let currentCapture: CaptureStyle = DEFAULT_CAPTURE;
export const setCaptureStyle = (id: string) => (currentCapture = (id in CAPTURE_STYLES ? id : DEFAULT_CAPTURE) as CaptureStyle);
export const captureStyle = () => currentCapture;
