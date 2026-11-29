// Ilustración de portada: una isla low-poly cuya superficie es un tablero de ajedrez,
// con la capital, árboles, montañas y piezas-unidad de varias tribus.
import { pieceSvg, type PieceType } from './pieces';

const CX = 400; // vértice superior de la isla
const TOP = 150;
const HW = 260; // semiancho
const HH = 130; // semialto
const DEPTH = 46;
const cw = HW / 8;
const ch = HH / 8;

/** Centro de la casilla (i = columna, j = fila) en la isla isométrica. */
const cell = (i: number, j: number) => ({ x: CX + (i - j) * cw, y: TOP + (i + j + 1) * ch });
const diamond = (x: number, y: number, w = cw, h = ch) => `${x},${y - h} ${x + w},${y} ${x},${y + h} ${x - w},${y}`;

function tree(x: number, y: number, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" class="sway">
<rect x="-2.5" y="-8" width="5" height="10" fill="#7b4f2c"/>
<polygon points="0,-46 -15,-6 0,-6" fill="#2f855a"/><polygon points="0,-46 15,-6 0,-6" fill="#276749"/>
<polygon points="0,-56 -11,-26 0,-26" fill="#48bb78"/><polygon points="0,-56 11,-26 0,-26" fill="#38a169"/></g>`;
}

function mountain(x: number, y: number, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
<polygon points="-8,-74 -50,12 -8,18" fill="#a3adbb"/><polygon points="-8,-74 42,10 -8,18" fill="#748196"/>
<polygon points="-8,-74 -22,-46 -8,-40" fill="#fff"/><polygon points="-8,-74 8,-46 -8,-40" fill="#e2e8f0"/>
<polygon points="26,-36 6,8 26,14" fill="#b3bccb"/><polygon points="26,-36 54,6 26,14" fill="#8a96aa"/></g>`;
}

function castle(x: number, y: number, flag: string) {
  return `<g transform="translate(${x} ${y})">
<polygon points="-36,-8 0,-26 36,-8 0,10" fill="#efe6d2"/>
<polygon points="-30,-44 -4,-34 -4,4 -30,-6" fill="#f7efe0"/><polygon points="-4,-34 22,-44 22,-6 -4,4" fill="#d9c8a9"/>
<polygon points="-34,-44 -4,-64 -4,-32" fill="${flag}"/><polygon points="-4,-64 26,-44 -4,-32" fill="#1f5f99"/>
<polygon points="0,-60 12,-66 12,-14 0,-8" fill="#a0aec0"/><polygon points="-12,-66 0,-60 0,-8 -12,-14" fill="#cbd5e0"/>
<rect x="-12" y="-74" width="6" height="9" fill="#e2e8f0"/><rect x="-2" y="-74" width="6" height="9" fill="#e2e8f0"/><rect x="7" y="-74" width="5" height="9" fill="#cbd5e0"/>
<rect x="-1" y="-110" width="2.5" height="38" fill="#4a3426"/><polygon points="1.5,-110 26,-102 1.5,-94" fill="${flag}" class="flag"/>
<rect x="-22" y="-20" width="5" height="9" fill="#5a3e2b"/></g>`;
}

function piece(type: PieceType, color: 'w' | 'b', accent: string, i: number, j: number, size: number, cls = 'bob') {
  const c = cell(i, j);
  const svg = pieceSvg(type, color, accent).replace('<svg ', `<svg x="${c.x - size / 2}" y="${c.y - size * 0.9}" width="${size}" height="${size}" `);
  return `<g class="${cls}" style="--d:${((i * 7 + j * 3) % 10) / 10}s">${svg}</g>`;
}

export function coverSvg(): string {
  const squares: string[] = [];
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const c = cell(i, j);
      const light = (i + j) % 2 === 0;
      squares.push(`<polygon points="${diamond(c.x, c.y)}" fill="${light ? '#b8e47e' : '#6fb444'}"/>`);
    }
  const L = CX - HW;
  const R = CX + HW;
  const MID = TOP + HH;
  const BOT = TOP + 2 * HH;
  const shallow = `<ellipse cx="${CX}" cy="${MID + 40}" rx="${HW + 46}" ry="${HH + 40}" fill="#6fd6f5" opacity=".7"/>`;
  const waves = [
    [CX - 300, MID + 80],
    [CX + 280, MID + 100],
    [CX - 160, BOT + 44],
    [CX + 140, BOT + 40],
    [CX + 320, MID - 10],
    [CX - 330, MID - 20],
  ]
    .map(([x, y], k) => `<path class="wave" style="--d:${k * 0.4}s" d="M${x - 16} ${y}q8-7 16 0t16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`)
    .join('');

  return `<svg class="cover-art" viewBox="20 50 760 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Isla tablero de ChessTopia">
<defs>
<radialGradient id="cv-glow" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="cv-side-l" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#b7834f"/><stop offset="1" stop-color="#8f6237"/></linearGradient>
<linearGradient id="cv-side-r" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8f6237"/><stop offset="1" stop-color="#6e4a28"/></linearGradient>
</defs>
<ellipse cx="${CX}" cy="${MID + 20}" rx="370" ry="210" fill="url(#cv-glow)"/>
<g class="island">
${shallow}
${waves}
<polygon points="${L},${MID} ${CX},${BOT} ${CX},${BOT + DEPTH} ${L},${MID + DEPTH}" fill="url(#cv-side-l)"/>
<polygon points="${CX},${BOT} ${R},${MID} ${R},${MID + DEPTH} ${CX},${BOT + DEPTH}" fill="url(#cv-side-r)"/>
<polygon points="${L},${MID} ${CX},${BOT} ${CX},${BOT + 7} ${L},${MID + 7}" fill="#5a9c3a"/>
<polygon points="${CX},${BOT} ${R},${MID} ${R},${MID + 7} ${CX},${BOT + 7}" fill="#4a8530"/>
${squares.join('')}
<polygon points="${CX},${TOP} ${R},${MID} ${CX},${BOT} ${L},${MID}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="3"/>
${mountain(cell(0, 1).x - 6, cell(0, 1).y + 6, 0.9)}
${tree(cell(7, 0).x - 10, cell(7, 0).y + 4, 0.9)}${tree(cell(7, 1).x + 4, cell(7, 1).y + 6, 1)}${tree(cell(0, 7).x, cell(0, 7).y + 6, 1)}
${castle(cell(1, 0).x + 10, cell(1, 0).y + 10, '#3182ce')}
${piece('r', 'b', '#805ad5', 2, 3, 78)}
${piece('n', 'b', '#e53e3e', 4, 2, 86)}
${piece('b', 'w', '#3182ce', 3, 5, 89)}
${piece('p', 'b', '#38a169', 6, 3, 70)}
${piece('q', 'w', '#3182ce', 5, 5, 100)}
${piece('k', 'w', '#3182ce', 4, 6, 124, 'bob hero')}
${piece('p', 'w', '#3182ce', 6, 6, 70)}
</g>
</svg>`;
}
