// Piezas de ajedrez low-poly (SVG propio) con el color de la tribu en la base.
// Se usan en el tablero y como "unidades" en el mapa.
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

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

export const DEFAULT_ACCENT = { w: '#3182ce', b: '#e53e3e' };

function darken(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

export function pieceSvg(type: PieceType, color: 'w' | 'b', accent: string = DEFAULT_ACCENT[color], flag?: string): string {
  const light = color === 'w' ? '#fffdf7' : '#46505f';
  const dark = color === 'w' ? '#d9dfe6' : '#262c36';
  const stroke = color === 'w' ? '#2a3140' : '#11151b';
  const id = `g${type}${color}`;
  const aid = `a${type}${color}`;
  const flagSvg = flag
    ? `<line x1="80" y1="58" x2="80" y2="20" stroke="#2d3748" stroke-width="3"/><polygon points="80,20 97,26 80,33" fill="${flag}" stroke="#1a202c" stroke-width="1.5"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0.55" stop-color="${light}"/><stop offset="0.55" stop-color="${dark}"/></linearGradient>
<linearGradient id="${aid}" x1="0" x2="1" y1="0" y2="0"><stop offset="0.55" stop-color="${accent}"/><stop offset="0.55" stop-color="${darken(accent, 0.72)}"/></linearGradient>
</defs>
<ellipse cx="50" cy="94" rx="32" ry="5" fill="#000" opacity=".18"/>
<g fill="url(#${id})" stroke="${stroke}" stroke-width="2.8" stroke-linejoin="round">${BASE}${PIECE_SHAPES[type]}</g>
<style>.acc{fill:url(#${aid})}.cut{stroke:${color === 'w' ? '#2a3140' : '#cbd5e0'};stroke-width:3}.eye{fill:${color === 'w' ? '#2a3140' : '#e2e8f0'};stroke:none}</style>
${flagSvg}</svg>`;
}

export const pieceDataUrl = (type: PieceType, color: 'w' | 'b', accent?: string, flag?: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pieceSvg(type, color, accent, flag))}`;
