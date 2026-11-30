// Piezas de ajedrez low-poly (SVG propio) con el color de la tribu en la base.
// Se usan en el tablero y como "unidades" en el mapa.
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

import { pieceSet } from '../progression/cosmetics';

// La base va aparte para pintarla con el color de la tribu
const BASE = '<polygon class="acc" points="19,93 81,93 77,80 23,80"/>';

export const PIECE_SHAPES: Record<PieceType, string> = {
  p: `<polygon points="35,81 65,81 58,52 42,52"/><polygon class="acc" points="39,46 61,46 57,53 43,53"/><circle cx="50" cy="32" r="14"/>`,
  r: `<polygon points="31,81 69,81 64,42 36,42"/><polygon points="27,44 73,44 73,20 64,20 64,28 56,28 56,20 44,20 44,28 36,28 36,20 27,20"/><rect class="acc" x="33" y="56" width="34" height="7"/>`,
  b: `<polygon points="35,81 65,81 58,58 42,58"/><rect class="acc" x="37" y="51" width="26" height="8" rx="2"/><polygon points="50,15 65,33 61,52 39,52 35,33"/><circle class="acc" cx="50" cy="12" r="6"/><polyline points="55,26 46,38" fill="none" class="cut"/>`,
  n: `<polygon points="28,81 73,81 73,60 68,40 62,26 56,15 52,6 47,15 39,18 27,30 17,44 19,53 31,55 41,48 46,52 34,68"/><polygon class="acc" points="56,15 62,26 68,40 73,60 66,60 61,40 55,27 51,18"/><circle cx="41" cy="29" r="3.5" class="eye"/>`,
  q: `<polygon points="33,81 67,81 61,48 39,48"/><polygon points="23,26 36,50 64,50 77,26 64,38 63,19 56,36 50,14 44,36 37,19 36,38"/><circle class="acc" cx="23" cy="24" r="5"/><circle class="acc" cx="37" cy="17" r="5"/><circle class="acc" cx="50" cy="11" r="5"/><circle class="acc" cx="63" cy="17" r="5"/><circle class="acc" cx="77" cy="24" r="5"/>`,
  k: `<polygon points="33,81 67,81 61,48 39,48"/><polygon points="27,30 37,50 63,50 73,30 50,37"/><rect class="acc" x="45.5" y="6" width="9" height="30" rx="2"/><rect class="acc" x="39" y="12" width="22" height="8" rx="2"/>`,
};

/**
 * Juego «Héroes»: personajes low-poly con cabeza de bloque, ojos y caras facetadas (.fl luz, .fd sombra),
 * manteniendo la silueta clásica (casco, almenas, mitra, crin, coronas) para reconocerlos al instante.
 */
const FD = (pts: string) => `<polygon class="fd" points="${pts}"/>`;
const FL = (pts: string) => `<polygon class="fl" points="${pts}"/>`;
const EYES = (y: number, x1: number, x2: number, w = 4.6, h = 6) => `<rect class="eye" x="${x1}" y="${y}" width="${w}" height="${h}" rx="1.2"/><rect class="eye" x="${x2}" y="${y}" width="${w}" height="${h}" rx="1.2"/>`;
const HEAD = (top: number) => {
  const b = top + 24;
  return `<polygon points="38,${top} 62,${top} 64,${top + 6} 64,${b - 4} 60,${b} 40,${b} 36,${b - 4} 36,${top + 6}"/>` + FL(`38,${top} 62,${top} 64,${top + 6} 36,${top + 6}`) + FD(`54,${top + 6} 64,${top + 6} 64,${b - 4} 60,${b} 54,${b}`);
};
export const HERO_SHAPES: Record<PieceType, string> = {
  p: `<polygon points="37,81 63,81 59,57 41,57"/>${FD('50,57 59,57 63,81 50,81')}${HEAD(32)}${EYES(41, 41.5, 53)}<polygon class="acc" points="34,36 38,25 50,19 62,25 66,36"/>${FD('50,19 62,25 66,36 50,36')}`,
  r: `<polygon points="31,81 69,81 65,55 35,55"/>${FD('50,55 65,55 69,81 50,81')}<rect class="acc" x="34" y="60" width="32" height="6"/><polygon points="33,27 67,27 67,55 33,55"/><polygon points="33,27 33,15 41,15 41,21 46,21 46,15 54,15 54,21 59,21 59,15 67,15 67,27"/>${FD('55,27 67,27 67,55 55,55')}${FD('59,15 67,15 67,27 59,27')}${FL('33,15 41,15 41,19 33,19')}${EYES(35, 40, 54, 5.5, 7)}`,
  b: `<polygon points="34,81 66,81 58,56 42,56"/>${FD('50,56 58,56 66,81 50,81')}<polygon points="40,40 60,40 62,46 62,56 58,59 42,59 38,56 38,46"/>${FD('54,46 62,46 62,56 58,59 54,59')}${EYES(46, 42.5, 52.5, 4.2, 5.5)}<polygon points="38,42 44,23 50,10 56,23 62,42"/>${FD('50,10 56,23 62,42 50,42')}<polygon class="acc" points="38,39 62,39 62,44 38,44"/><circle class="acc" cx="50" cy="8" r="4.5"/><polyline points="54,21 47,33" fill="none" class="cut"/>`,
  n: `<polygon points="32,81 71,81 71,62 64,44 50,50 40,60"/>${FD('58,47 64,44 71,62 71,81 58,81')}<polygon points="60,48 71,36 67,22 58,12 54,5 49,14 39,20 27,34 23,45 30,51 42,49 50,53"/>${FL('49,14 39,20 27,34 37,33')}${FD('58,12 67,22 71,36 60,48 61,28')}<polygon class="acc" points="54,5 63,9 71,19 75,33 71,38 67,22 58,12"/><rect class="eye" x="43" y="24" width="5" height="6.5" rx="1.2"/><circle class="eye" cx="28.5" cy="44" r="1.8"/>`,
  q: `<polygon points="32,81 68,81 60,57 40,57"/>${FD('50,57 60,57 68,81 50,81')}${HEAD(35)}${EYES(44, 41.5, 53)}<polygon points="35,38 33,17 42,27 50,13 58,27 67,17 65,38"/>${FD('50,13 58,27 67,17 65,38 50,38')}<circle class="acc" cx="33" cy="15" r="4"/><circle class="acc" cx="50" cy="11" r="4.5"/><circle class="acc" cx="67" cy="15" r="4"/>`,
  k: `<polygon points="32,81 68,81 61,57 39,57"/>${FD('50,57 61,57 68,81 50,81')}${HEAD(35)}${EYES(44, 41.5, 53)}<polygon points="35,38 35,23 43,29 50,21 57,29 65,23 65,38"/>${FD('50,21 57,29 65,23 65,38 50,38')}<rect class="acc" x="47" y="3" width="6" height="19" rx="1.5"/><rect class="acc" x="42" y="8" width="16" height="5" rx="1.5"/>`,
};

export const DEFAULT_ACCENT = { w: '#3182ce', b: '#e53e3e' };

function darken(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

function lighten(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.min(255, Math.round(v + (255 - v) * f)).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

/** Degradado horizontal (luz desde la izquierda) según el acabado del juego de piezas. */
function bodyStops(light: string, dark: string, finish: string): string {
  const st = (o: number, c: string) => `<stop offset="${o}" stop-color="${c}"/>`;
  if (finish === 'metal')
    return st(0, darken(light, 0.92)) + st(0.22, lighten(light, 0.55)) + st(0.38, light) + st(0.58, dark) + st(0.78, light) + st(1, darken(dark, 0.8));
  return st(0, lighten(light, 0.25)) + st(0.4, light) + st(0.62, dark) + st(1, darken(dark, 0.82));
}

export function pieceSvg(type: PieceType, color: 'w' | 'b', accent: string = DEFAULT_ACCENT[color], flag?: string): string {
  const set = pieceSet();
  const { light, dark, stroke } = set[color];
  const finish = set.finish;
  const shapes = set.shapes === 'heroes' ? HERO_SHAPES : PIECE_SHAPES;
  const id = `g${type}${color}`;
  const aid = `a${type}${color}`;
  const sid = `s${type}${color}`;
  const shine = finish === 'matte' ? 0.18 : finish === 'glass' ? 0.6 : 0.42;
  const flagSvg = flag
    ? `<line x1="80" y1="58" x2="80" y2="20" stroke="#2d3748" stroke-width="3"/><polygon points="80,20 97,26 80,33" fill="${flag}" stroke="#1a202c" stroke-width="1.5"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">${bodyStops(light, dark, finish)}</linearGradient>
<linearGradient id="${aid}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${lighten(accent, 0.2)}"/><stop offset="0.45" stop-color="${accent}"/><stop offset="0.65" stop-color="${darken(accent, 0.75)}"/><stop offset="1" stop-color="${darken(accent, 0.6)}"/></linearGradient>
<linearGradient id="${sid}" x1="0" x2="0.35" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${shine}"/><stop offset="0.42" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="sh${id}"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="50" cy="93" rx="36" ry="7" fill="url(#sh${id})"/>
<g fill="url(#${id})" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"${finish === 'glass' ? ' fill-opacity=".92"' : ''}>${BASE}${shapes[type]}</g>
<g class="shine">${BASE}${shapes[type]}</g>
<style>.acc{fill:url(#${aid})}.cut{stroke:${color === 'w' ? stroke : '#cbd5e0'};stroke-width:3}.eye{fill:${color === 'w' ? stroke : '#e2e8f0'};stroke:none}.shine *{fill:url(#${sid})!important;stroke:none!important}.shine .eye,.shine .cut,.shine .fd,.shine .fl{display:none}.fd{fill:#000!important;fill-opacity:.17;stroke:none!important}.fl{fill:#fff!important;fill-opacity:.3;stroke:none!important}</style>
${flagSvg}</svg>`;
}

export const pieceDataUrl = (type: PieceType, color: 'w' | 'b', accent?: string, flag?: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pieceSvg(type, color, accent, flag))}`;
