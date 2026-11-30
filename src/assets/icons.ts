// Iconos propios en SVG (sustituyen a los emojis del sistema, que cambian de un móvil a otro).
// Estilo común: formas planas low-poly con la misma luz que el mapa (mitad izquierda clara,
// mitad derecha en sombra), sin contornos. viewBox 64×64.
import { pieceSvg, type PieceType } from './pieces';

type Shape = (color: string) => string;
const poly = (pts: string, c: string) => `<polygon points="${pts}" fill="${c}"/>`;
const circ = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x: number, y: number, w: number, h: number, c: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
const path = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const stroke = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Pinta la forma en sombra y, encima, su mitad izquierda iluminada. */
const lit = (shape: Shape, light: string, dark: string) => `${shape(dark)}<g clip-path="url(#ctL)">${shape(light)}</g>`;

function starPts(cx: number, cy: number, R: number, r: number, n = 5, rot = -90): string {
  const out: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 ? r : R;
    out.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return out.join(' ');
}

const GOLD: [string, string] = ['#f8c94a', '#dca21f'];
const HEART = 'M32 57 L10 35 C2 27 4 12 16 10 C24 9 30 14 32 20 C34 14 40 9 48 10 C60 12 62 27 54 35 Z';

const ICONS: Record<string, string> = {
  star: lit((c) => poly(starPts(32, 35, 29, 13), c), ...GOLD),
  gem:
    lit((c) => poly('10,24 21,9 43,9 54,24 32,57', c), '#5fd8ca', '#2c9a90') +
    poly('21,9 43,9 47,24 17,24', '#b8f5ec') +
    poly('17,24 47,24 32,57', '#3fbfb2') +
    `<g clip-path="url(#ctL)">${poly('17,24 47,24 32,57', '#6fe3d6')}</g>`,
  flame:
    lit((c) => path('M32 4 C44 18 54 28 51 42 C48 54 39 60 32 60 C22 60 13 52 13 41 C13 31 20 26 24 17 C27 25 30 28 32 30 C35 22 35 12 32 4 Z', c), '#f99b45', '#dd6b20') +
    path('M32 31 C40 39 42 45 40 51 C38 57 26 57 24 51 C22 45 28 40 32 31 Z', '#fbd84a'),
  shield:
    lit((c) => path('M32 5 L55 13 L53 36 C51 48 41 56 32 60 C23 56 13 48 11 36 L9 13 Z', c), '#4b9be6', '#2b6cb0') +
    lit((c) => path('M32 14 L46 19 L45 35 C44 43 38 48 32 51 C26 48 20 43 19 35 L18 19 Z', c), '#7cbaf2', '#4b8fd6'),
  bulb:
    lit((c) => circ(32, 25, 19, c), '#fbe26a', '#e9c03c') +
    lit((c) => poly('23,38 41,38 39,47 25,47', c), '#fbe26a', '#e9c03c') +
    lit((c) => rect(23, 47, 18, 5, c, 2) + rect(25, 53, 14, 5, c, 2), '#b9c4d0', '#7f8ea0') +
    poly('24,14 30,10 28,22', '#fff9d6'),
  eye:
    lit((c) => path('M3 32 Q32 5 61 32 Q32 59 3 32 Z', c), '#ffffff', '#dbe3ec') +
    lit((c) => circ(32, 32, 13, c), '#4b9be6', '#2b6cb0') +
    circ(32, 32, 6, '#16202d') +
    circ(36, 28, 3, '#ffffff'),
  crown:
    lit((c) => poly('7,46 7,18 20,31 32,9 44,31 57,18 57,46', c), ...GOLD) +
    lit((c) => rect(7, 44, 50, 11, c, 2), '#d99a22', '#b57c12') +
    circ(32, 49.5, 3.5, '#e53e3e') +
    circ(19, 49.5, 2.5, '#4b9be6') +
    circ(45, 49.5, 2.5, '#48bb78'),
  city:
    lit((c) => rect(13, 31, 38, 25, c), '#fbf3e3', '#dccaa8') +
    lit((c) => poly('7,33 32,10 57,33', c), '#4b9be6', '#2b6cb0') +
    rect(28, 42, 8, 14, '#6b4a33', 1) +
    rect(17, 37, 6, 6, '#8fc6f2') +
    rect(41, 37, 6, 6, '#7fb0db'),
  hut:
    lit((c) => rect(15, 33, 34, 23, c), '#fbf3e3', '#dccaa8') +
    lit((c) => poly('8,36 32,12 56,36', c), '#b98a62', '#8c6342') +
    rect(28, 43, 8, 13, '#6b4a33', 1),
  trophy:
    stroke('M18 16 H9 V22 C9 30 15 33 20 33', '#dca21f', 5) +
    stroke('M46 16 H55 V22 C55 30 49 33 44 33', '#dca21f', 5) +
    lit((c) => path('M16 9 H48 V25 C48 37 40 44 32 44 C24 44 16 37 16 25 Z', c), ...GOLD) +
    lit((c) => rect(28, 43, 8, 8, c) + rect(19, 50, 26, 8, c, 2), '#d99a22', '#a96f10') +
    poly('22,13 28,13 26,30', '#fde9a6'),
  medal:
    poly('18,3 30,3 37,27 25,27', '#e53e3e') +
    poly('46,3 34,3 27,27 39,27', '#2b6cb0') +
    lit((c) => circ(32, 41, 18, c), ...GOLD) +
    lit((c) => poly(starPts(32, 42, 11, 5), c), '#fde9a6', '#f3cf62'),
  swords:
    `<g transform="rotate(45 32 32)">${rect(29, 4, 3, 40, '#eef2f6')}${rect(32, 4, 3, 40, '#aab6c4')}${poly('29,4 35,4 32,-1', '#eef2f6')}${rect(23, 42, 18, 5, '#dca21f', 2)}${rect(29.5, 47, 5, 11, '#7b4f2c', 2)}</g>` +
    `<g transform="rotate(-45 32 32)">${rect(29, 4, 3, 40, '#eef2f6')}${rect(32, 4, 3, 40, '#aab6c4')}${poly('29,4 35,4 32,-1', '#eef2f6')}${rect(23, 42, 18, 5, '#dca21f', 2)}${rect(29.5, 47, 5, 11, '#7b4f2c', 2)}</g>`,
  warn: lit((c) => path('M32 5 L60 55 Q61 58 58 58 H6 Q3 58 4 55 Z', c), ...GOLD) + rect(29, 22, 6, 21, '#1c2533', 3) + circ(32, 50, 3.6, '#1c2533'),
  hourglass:
    lit((c) => rect(13, 5, 38, 7, c, 3) + rect(13, 52, 38, 7, c, 3), '#a8743f', '#7b4f2c') +
    lit((c) => poly('18,12 46,12 34,32 46,52 18,52 30,32', c), '#d8eefc', '#b4d7ee') +
    poly('23,16 41,16 32,28', '#f3c64a') +
    poly('32,40 42,50 22,50', '#e0a526'),
  wall:
    lit((c) => rect(4, 12, 17, 13, c, 2) + rect(23, 12, 18, 13, c, 2) + rect(43, 12, 17, 13, c, 2), '#dd7a3f', '#b65a26') +
    lit((c) => rect(4, 27, 8, 13, c, 2) + rect(14, 27, 17, 13, c, 2) + rect(33, 27, 17, 13, c, 2) + rect(52, 27, 8, 13, c, 2), '#e58a52', '#c1652f') +
    lit((c) => rect(4, 42, 17, 13, c, 2) + rect(23, 42, 18, 13, c, 2) + rect(43, 42, 17, 13, c, 2), '#dd7a3f', '#b65a26'),
  pin:
    poly('30,36 34,36 32,61', '#8f9bab') +
    lit((c) => rect(24, 30, 16, 8, c, 2), '#e9585a', '#b83232') +
    lit((c) => circ(32, 19, 15, c), '#f06b6b', '#c53030') +
    circ(27, 14, 4, '#ffb3b3'),
  burst: lit((c) => poly(starPts(32, 32, 30, 15, 8, -90), c), '#f99b45', '#dd6b20') + lit((c) => poly(starPts(32, 32, 17, 8, 8, -67.5), c), '#fde26a', '#f3c64a'),
  gift:
    lit((c) => rect(10, 28, 44, 29, c, 2), '#f06b6b', '#c53030') +
    lit((c) => rect(6, 19, 52, 11, c, 2), '#e9585a', '#a92b2b') +
    lit((c) => rect(28, 19, 8, 38, c), ...GOLD) +
    lit((c) => path('M32 19 C24 6 12 8 16 16 C18 20 26 20 32 19 Z M32 19 C40 6 52 8 48 16 C46 20 38 20 32 19 Z', c), ...GOLD),
  fork: lit((c) => rect(17, 5, 5, 22, c, 2) + rect(29.5, 5, 5, 22, c, 2) + rect(42, 5, 5, 22, c, 2) + path('M17 22 H47 V28 C47 35 41 39 32 39 C23 39 17 35 17 28 Z', c) + rect(28.5, 36, 7, 24, c, 3), '#eef2f6', '#a3b0bf'),
  skewer:
    stroke('M8 57 L57 8', '#a8743f', 4) +
    lit((c) => circ(19, 46, 9, c), '#f06b6b', '#c53030') +
    lit((c) => circ(32, 33, 9, c), '#7fd36a', '#3f9a3a') +
    lit((c) => circ(45, 20, 9, c), '#f99b45', '#dd6b20'),
  sparkle: lit((c) => poly('30,4 36,24 58,30 36,36 30,58 24,36 2,30 24,24', c), ...GOLD) + lit((c) => poly('51,4 53,11 60,13 53,15 51,22 49,15 42,13 49,11', c), '#fde9a6', '#f3cf62'),
  clock:
    lit((c) => rect(27, 4, 10, 7, c, 2) + rect(30, 9, 4, 6, c), '#8f9bab', '#5c6b7d') +
    lit((c) => circ(32, 37, 23, c), '#5c6b7d', '#3c4859') +
    circ(32, 37, 18, '#ffffff') +
    stroke('M32 37 V25 M32 37 L41 42', '#1c2533', 4),
  brain:
    lit((c) => path('M32 10 C24 4 12 8 12 18 C4 22 4 34 10 38 C8 48 18 56 26 52 C29 56 32 56 32 56 C32 56 35 56 38 52 C46 56 56 48 54 38 C60 34 60 22 52 18 C52 8 40 4 32 10 Z', c), '#f7a1c4', '#d9609a') +
    stroke('M32 12 V54 M20 20 C24 24 22 30 18 32 M44 20 C40 24 42 30 46 32 M20 42 C24 40 28 42 28 46 M44 42 C40 40 36 42 36 46', '#b8437f', 3),
  lock:
    stroke('M20 31 V21 A12 12 0 0 1 44 21 V31', '#a3b0bf', 7) +
    lit((c) => rect(11, 29, 42, 30, c, 5), ...GOLD) +
    circ(32, 41, 5, '#5c3d12') +
    rect(30, 42, 4, 10, '#5c3d12', 2),
  growth: lit((c) => rect(8, 40, 11, 18, c, 2) + rect(26, 30, 11, 28, c, 2) + rect(44, 20, 11, 38, c, 2), '#7fd36a', '#3f9a3a') + stroke('M8 30 L24 18 L34 24 L52 8', '#dd6b20', 5) + poly('44,5 58,3 55,17', '#dd6b20'),
  heartbreak:
    `<g transform="translate(-2 1) rotate(-6 32 32)"><clipPath id="hbL"><polygon points="0,0 33,0 28,22 35,32 27,44 32,64 0,64"/></clipPath><g clip-path="url(#hbL)">${path(HEART, '#f06b6b')}</g></g>` +
    `<g transform="translate(2 1) rotate(6 32 32)"><clipPath id="hbR"><polygon points="33,0 64,0 64,64 32,64 27,44 35,32 28,22"/></clipPath><g clip-path="url(#hbR)">${path(HEART, '#c53030')}</g></g>`,
  heart: lit((c) => path(HEART, c), '#f06b6b', '#c53030'),
  skull:
    lit((c) => circ(32, 27, 21, c) + rect(21, 36, 22, 19, c, 5), '#f7fafc', '#cfd8e3') +
    circ(24, 29, 6, '#1c2533') +
    circ(40, 29, 6, '#1c2533') +
    poly('32,35 35,41 29,41', '#1c2533') +
    rect(26, 47, 3, 8, '#9aa7b6') +
    rect(31, 47, 3, 8, '#9aa7b6') +
    rect(36, 47, 3, 8, '#9aa7b6'),
  flagWhite: rect(10, 5, 5, 55, '#8b5a2b', 2) + lit((c) => path('M15 7 C25 2 35 13 50 7 V32 C35 38 25 27 15 32 Z', c), '#ffffff', '#d5dde7'),
  palette:
    lit((c) => path('M32 6 C14 6 4 20 6 34 C8 50 22 58 34 58 C42 58 42 50 38 46 C34 42 38 36 46 38 C56 40 60 32 58 24 C55 12 44 6 32 6 Z', c), '#f6dcb4', '#ddb985') +
    circ(20, 22, 5, '#e53e3e') +
    circ(34, 16, 5, '#f6c445') +
    circ(46, 24, 5, '#48bb78') +
    circ(17, 38, 5, '#4b9be6'),
  puzzle: lit((c) => path('M12 20 H25 C22 10 41 10 38 20 H52 V33 C61 30 61 48 52 45 V58 H12 V45 C21 48 21 30 12 33 Z', c), '#7fd36a', '#3f9a3a'),
  draw: lit((c) => circ(32, 32, 27, c), '#b9c4d0', '#8494a7') + `<text x="32" y="44" text-anchor="middle" font-family="Baloo 2, Trebuchet MS, sans-serif" font-weight="800" font-size="34" fill="#fff">½</text>`,
  player:
    lit((c) => circ(32, 36, 20, c), '#f9d9b6', '#e7b98b') +
    lit((c) => path('M11 34 C11 14 22 7 32 7 C42 7 53 14 53 34 Z', c), '#4b9be6', '#2b6cb0') +
    rect(10, 31, 44, 6, '#1f5592', 3) +
    circ(25, 44, 3, '#1c2533') +
    circ(39, 44, 3, '#1c2533') +
    stroke('M27 51 Q32 55 37 51', '#1c2533', 2.5),
  tower:
    lit((c) => poly('23,26 41,26 43,59 21,59', c), '#efe4ff', '#b99af5') +
    lit((c) => poly('17,28 32,4 47,28', c), '#7c5bd0', '#553c9a') +
    rect(29, 38, 6, 9, '#3b2a6b', 3) +
    circ(32, 5, 4, '#f6c445'),
  search: lit((c) => circ(26, 26, 18, c), '#d8eefc', '#b4d7ee') + stroke('M26 8 A18 18 0 1 0 26.1 8', '#5c6b7d', 6) + stroke('M39 39 L56 56', '#7b4f2c', 9),
  target:
    // Encuadrar: esquinas de visor alrededor de una islita isométrica con tu castillo y una chincheta
    stroke('M4 16 V7 Q4 4 7 4 H16 M48 4 H57 Q60 4 60 7 V16 M60 48 V57 Q60 60 57 60 H48 M16 60 H7 Q4 60 4 57 V48', '#2b6cb0', 4.5) +
    poly('9,38 32,49.5 32,56 9,44.5', '#b7834f') +
    poly('55,38 32,49.5 32,56 55,44.5', '#8f6237') +
    poly('9,38 32,26.5 55,38 32,49.5', '#95dc5e') +
    poly('32,26.5 55,38 32,49.5', '#7cc64e') +
    poly('14,39 19,36.5 19,33 14,35.5', '#5aa83c') +
    poly('17,41.5 22,39 22,35 17,37.5', '#4c9a33') +
    lit((c) => rect(33, 33, 12, 10, c), '#fbf3e3', '#dccaa8') +
    lit((c) => poly('31.5,34 39,26 46.5,34', c), '#4b9be6', '#2b6cb0') +
    rect(37.5, 37.5, 3, 5.5, '#6b4a33') +
    poly('22,26 26,26 24,38', '#8f9bab') +
    lit((c) => circ(24, 17, 10, c), '#f06b6b', '#c53030') +
    circ(24, 17, 3.6, '#ffffff') +
    circ(20.5, 13, 2.3, '#ffb3b3'),
  sound: lit((c) => poly('6,24 18,24 32,11 32,53 18,40 6,40', c), '#ffffff', '#dbe3ec') + stroke('M40 24 C44 28 44 36 40 40 M46 17 C54 25 54 39 46 47', '#ffffff', 4),
  mute: lit((c) => poly('6,24 18,24 32,11 32,53 18,40 6,40', c), '#ffffff', '#dbe3ec') + stroke('M41 25 L55 39 M55 25 L41 39', '#ffffff', 5),
  book:
    lit((c) => poly('4,15 32,21 60,15 60,53 32,59 4,53', c), '#8b5a2b', '#6b4423') +
    poly('8,11 32,17 32,55 8,49', '#ffffff') +
    poly('56,11 32,17 32,55 56,49', '#dfe6ee') +
    stroke('M13 22 L27 25 M13 30 L27 33 M13 38 L27 41 M37 25 L51 22 M37 33 L51 30', '#a3b0bf', 2.5),
  bars: lit((c) => rect(7, 34, 13, 24, c, 2), '#7fd36a', '#3f9a3a') + lit((c) => rect(25, 20, 13, 38, c, 2), '#4b9be6', '#2b6cb0') + lit((c) => rect(43, 8, 13, 50, c, 2), ...GOLD),
  folder: lit((c) => path('M5 14 H24 L29 20 H59 V54 H5 Z', c), '#e0a526', '#b57c12') + lit((c) => poly('5,26 59,26 59,54 5,54', c), ...GOLD),
  save: lit((c) => path('M8 8 H48 L56 16 V56 H8 Z', c), '#4b9be6', '#2b6cb0') + rect(18, 8, 26, 16, '#dfe6ee', 2) + rect(36, 11, 5, 10, '#2b6cb0') + rect(15, 34, 34, 22, '#ffffff', 2),
  tap: circ(32, 32, 27, 'rgba(255,255,255,.35)') + circ(32, 32, 18, 'rgba(255,255,255,.6)') + lit((c) => circ(32, 32, 10, c), '#ffffff', '#dbe3ec'),
  temple:
    lit((c) => poly('6,22 32,6 58,22', c), '#e4e9ef', '#b7c2cf') +
    lit((c) => rect(6, 22, 52, 5, c) + rect(4, 54, 56, 6, c, 1), '#d3dbe4', '#a3b0bf') +
    lit((c) => rect(11, 28, 8, 26, c) + rect(28, 28, 8, 26, c) + rect(45, 28, 8, 26, c), '#f2f5f8', '#c7d1dc'),
  party:
    lit((c) => poly('6,58 20,18 46,44', c), ...GOLD) +
    stroke('M14 34 L30 50 M10 46 L20 56', '#e53e3e', 4) +
    circ(40, 12, 4, '#e53e3e') +
    circ(54, 22, 4, '#4b9be6') +
    circ(50, 8, 3, '#48bb78') +
    stroke('M30 18 C30 10 36 8 36 2 M44 30 C52 30 54 24 60 24', '#d53f8c', 3),
  up: lit((c) => poly('32,4 58,32 42,32 42,60 22,60 22,32 6,32', c), '#7fd36a', '#3f9a3a'),
  infinity: stroke('M32 32 C24 20 8 20 8 32 C8 44 24 44 32 32 C40 20 56 20 56 32 C56 44 40 44 32 32 Z', '#9f7aea', 7),
  menu: rect(10, 14, 44, 7, '#ffffff', 3.5) + rect(10, 29, 44, 7, '#ffffff', 3.5) + rect(10, 44, 44, 7, '#ffffff', 3.5),
  next: lit((c) => poly('8,12 30,32 8,52', c) + poly('28,12 50,32 28,52', c), '#ffffff', '#dbe3ec') + rect(49, 12, 7, 40, '#ffffff', 2),
  deflect: stroke('M14 52 V28 C14 16 22 10 32 10 C42 10 50 16 50 28', '#4b9be6', 8) + poly('38,26 62,26 50,44', '#2b6cb0'),
  anchor:
    stroke('M32 14 V54 M18 26 H46', '#5c6b7d', 6) +
    stroke('M10 38 C12 52 22 58 32 58 C42 58 52 52 54 38', '#5c6b7d', 6) +
    poly('4,40 14,34 16,46', '#5c6b7d') +
    poly('60,40 50,34 48,46', '#5c6b7d') +
    lit((c) => circ(32, 10, 7, c), ...GOLD),
  market:
    lit((c) => rect(10, 30, 44, 26, c, 2), '#f2dfb8', '#d2b788') +
    lit((c) => path('M6 30 L12 12 H52 L58 30 Z', c), '#ef5b5b', '#c53030') +
    rect(12, 12, 8, 18, 'rgba(255,255,255,.75)') +
    rect(28, 12, 8, 18, 'rgba(255,255,255,.75)') +
    rect(44, 12, 8, 18, 'rgba(255,255,255,.55)') +
    circ(20, 44, 5, '#f6ad55') +
    circ(32, 44, 5, '#7fd36a') +
    circ(44, 44, 5, '#f06b6b'),
  telescope:
    `<g transform="rotate(-28 32 32)">${lit((c) => rect(6, 24, 46, 13, c, 3), '#c99a5a', '#9c6b3d')}${lit((c) => rect(46, 21, 12, 19, c, 3), ...GOLD)}${rect(3, 26, 6, 9, '#5c6b7d', 2)}</g>` +
    stroke('M28 40 L18 60 M32 40 L32 60 M36 40 L46 60', '#5c3d12', 4),
  boat:
    lit((c) => path('M4 40 H60 L52 56 H12 Z', c), '#b07c48', '#7b4f2c') +
    rect(30, 6, 4, 34, '#6b4423') +
    lit((c) => poly('34,8 56,36 34,36', c), '#ffffff', '#dbe3ec') +
    poly('30,14 12,36 30,36', '#4b9be6'),
  m2: '',
  m3: '',
  // ---- Retratos low-poly de los jefes ----
  bossPawns:
    lit((c) => poly('14,30 18,46 32,58 46,46 50,30 44,20 20,20', c), '#fbd9b8', '#e8b48c') +
    lit((c) => poly('12,30 6,8 26,22 32,6 38,22 58,8 52,30', c), '#ef5b5b', '#c53030') +
    lit((c) => poly('12,30 52,30 50,24 14,24', c), '#f8c94a', '#dca21f') +
    circ(6, 8, 4, '#f8c94a') +
    circ(58, 8, 4, '#f8c94a') +
    circ(32, 6, 4, '#f8c94a') +
    circ(24, 37, 3, '#1c2533') +
    circ(40, 37, 3, '#1c2533') +
    circ(32, 43, 4, '#e53e3e') +
    path('M22 48 Q32 56 42 48 Q32 52 22 48 Z', '#9b2c2c'),
  bossForest:
    lit((c) => poly('10,22 16,4 28,17 36,17 48,4 54,22 56,38 44,52 32,59 20,52 8,38', c), '#a9b6c4', '#6f7f92') +
    poly('17,10 25,18 15,22', '#e8edf2') +
    poly('47,10 39,18 49,22', '#c4ced9') +
    lit((c) => poly('22,40 32,33 42,40 32,58', c), '#f4f7fa', '#d5dde7') +
    poly('17,30 27,28 25,33', '#f6c445') +
    poly('47,30 37,28 39,33', '#f6c445') +
    circ(32, 46, 3.5, '#1c2533'),
  bossMountain:
    lit((c) => circ(15, 16, 9, c) + circ(49, 16, 9, c) + circ(32, 36, 23, c), '#a96f3f', '#7b4a26') +
    circ(15, 16, 4, '#d9a066') +
    circ(49, 16, 4, '#c18a52') +
    lit((c) => path('M20 46 C20 36 44 36 44 46 C44 54 38 58 32 58 C26 58 20 54 20 46 Z', c), '#e2b07a', '#c99558') +
    circ(24, 31, 3.2, '#1c2533') +
    circ(40, 31, 3.2, '#1c2533') +
    path('M27 42 H37 L32 47 Z', '#1c2533'),
  bossRiver:
    lit((c) => poly('6,24 14,3 26,17 38,17 50,3 58,24 52,40 32,59 12,40', c), '#f59a4c', '#c05621') +
    poly('13,10 22,18 12,22', '#4a2a14') +
    poly('51,10 42,18 52,22', '#4a2a14') +
    lit((c) => poly('12,40 26,38 32,59', c) + poly('52,40 38,38 32,59', c), '#ffffff', '#e2e8f0') +
    poly('18,30 28,28 26,33', '#1c2533') +
    poly('46,30 36,28 38,33', '#1c2533') +
    circ(32, 53, 3, '#1c2533'),
  bossIce:
    lit((c) => poly('10,8 24,18 40,18 54,8 56,36 46,54 32,59 18,54 8,36', c), '#8fc3d4', '#4f8ea4') +
    lit((c) => poly('20,40 32,36 44,40 32,58', c), '#d6edf4', '#b3d6e2') +
    lit((c) => circ(22, 31, 10, c) + circ(42, 31, 10, c), '#ffffff', '#e2edf2') +
    circ(22, 31, 6, '#f6ad55') +
    circ(42, 31, 6, '#f6ad55') +
    circ(22, 31, 3, '#1c2533') +
    circ(42, 31, 3, '#1c2533') +
    poly('28,38 36,38 32,47', '#e0a526'),
};

/** Pieza de ajedrez como icono (para ♚ ♟ ♜ ♛ y los temas de mate). */
function pieceIcon(type: PieceType, badge?: string): string {
  const inner = pieceSvg(type, 'w', '#2b6cb0').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const svg = `<svg x="0" y="0" width="64" height="64" viewBox="14 8 72 88">${inner}</svg>`;
  const b = badge
    ? `<circle cx="50" cy="50" r="12" fill="#e53e3e"/><text x="50" y="56" text-anchor="middle" font-family="Baloo 2, Trebuchet MS, sans-serif" font-weight="800" font-size="17" fill="#fff">${badge}</text>`
    : '';
  return svg + b;
}
ICONS.king = pieceIcon('k');
ICONS.queen = pieceIcon('q');
ICONS.rook = pieceIcon('r');
ICONS.pawn = pieceIcon('p');
ICONS.m2 = pieceIcon('k', '2');
ICONS.m3 = pieceIcon('k', '3');

export type IconName = keyof typeof ICONS;

/** Emoji → icono. Así los textos (también los traducidos) pueden seguir usando emojis. */
export const EMOJI_ICON: Record<string, string> = {
  '★': 'star',
  '💎': 'gem',
  '🔥': 'flame',
  '🛡': 'shield',
  '💡': 'bulb',
  '👁': 'eye',
  '👑': 'crown',
  '🏘': 'city',
  '🛖': 'hut',
  '🏆': 'trophy',
  '🏅': 'medal',
  '⚔': 'swords',
  '⚠': 'warn',
  '⏳': 'hourglass',
  '🧱': 'wall',
  '📌': 'pin',
  '💥': 'burst',
  '🎁': 'gift',
  '🍴': 'fork',
  '🍢': 'skewer',
  '✨': 'sparkle',
  '⏱': 'clock',
  '🧠': 'brain',
  '🔒': 'lock',
  '📈': 'growth',
  '💔': 'heartbreak',
  '❤': 'heart',
  '💀': 'skull',
  '🏳': 'flagWhite',
  '🎨': 'palette',
  '🧩': 'puzzle',
  '🤝': 'draw',
  '🙂': 'player',
  '🗼': 'tower',
  '🔎': 'search',
  '🎯': 'target',
  '🔊': 'sound',
  '🔇': 'mute',
  '📖': 'book',
  '📊': 'bars',
  '📂': 'folder',
  '💾': 'save',
  '👉': 'tap',
  '🏛': 'temple',
  '🎉': 'party',
  '⬆': 'up',
  '♾': 'infinity',
  '⚓': 'anchor',
  '🏪': 'market',
  '🔭': 'telescope',
  '⛵': 'boat',
  '☰': 'menu',
  '⏭': 'next',
  '♚': 'king',
  '♛': 'queen',
  '♜': 'rook',
  '♟': 'pawn',
  '②': 'm2',
  '③': 'm3',
  '↪': 'deflect',
  '🤡': 'bossPawns',
  '🐺': 'bossForest',
  '🐻': 'bossMountain',
  '🦊': 'bossRiver',
  '🦉': 'bossIce',
};

const DEFS = '<defs><clipPath id="ctL"><rect width="32" height="64"/></clipPath></defs>';

/** SVG completo de un icono. */
export function iconSvg(name: string, size?: number): string {
  const body = ICONS[name] ?? '';
  const wh = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${wh} aria-hidden="true">${DEFS}${body}</svg>`;
}

export function iconEl(name: string, cls = ''): HTMLElement {
  const s = document.createElement('span');
  s.className = `ico ${cls}`.trim();
  s.innerHTML = iconSvg(name);
  return s;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMOJI_RE = new RegExp(`(${Object.keys(EMOJI_ICON).sort((a, b) => b.length - a.length).map(esc).join('|')})\\uFE0F?`, 'g');

/** Parte un texto en trozos de texto e iconos (los emojis conocidos pasan a ser iconos SVG). */
export function richNodes(text: string): (string | HTMLElement)[] {
  if (!EMOJI_RE.test(text)) return [text];
  EMOJI_RE.lastIndex = 0;
  const out: (string | HTMLElement)[] = [];
  let last = 0;
  for (const m of text.matchAll(EMOJI_RE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(iconEl(EMOJI_ICON[m[1]]));
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Como `el.textContent = text`, pero con iconos. */
export function setRich(el: HTMLElement, text: string) {
  el.replaceChildren(...richNodes(text));
}

/** HTML con iconos (para innerHTML). */
export function richHtml(text: string): string {
  return text.replace(EMOJI_RE, (_, e: string) => `<span class="ico">${iconSvg(EMOJI_ICON[e])}</span>`);
}

/** Imagen (data URL) de un icono, para canvas/Pixi. */
export function iconDataUrl(name: string, size = 128): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(iconSvg(name, size))}`;
}
