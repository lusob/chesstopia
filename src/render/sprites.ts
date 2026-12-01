// Arte low-poly procedural para el mapa: colores planos, luz desde la izquierda (cara izquierda
// clara, derecha en sombra) y sombras suaves. Cada tribu tiene su clima y su arquitectura.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { diamond, TILE_DEPTH, TILE_H, TILE_W } from './iso';
import type { Terrain } from '../world/mapgen';
import { pieceSvg, type PieceType } from '../assets/pieces';
import { pieceSetId } from '../progression/cosmetics';
import { iconDataUrl } from '../assets/icons';
import { PALETTES, type Climate } from './climate';

export function shade(color: number, f: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * f));
  const b = Math.min(255, Math.round((color & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const shadow = (g: Graphics, x: number, y: number, rx: number, ry: number, a = 0.14) => g.ellipse(x, y, rx, ry).fill({ color: 0x0b1a2a, alpha: a });

export function drawTile(t: Terrain, cx: number, cy: number, variant: number, shallow = false, climate: Climate = 'meadow'): Graphics {
  const g = new Graphics();
  const pal = PALETTES[climate];
  if (t === 'water') {
    g.poly(diamond(cx, cy + 8)).fill({ color: shallow ? shade(pal.shallow, 0.97 + variant * 0.06) : shade(pal.deep, 0.95 + variant * 0.1) });
    return g;
  }
  const top = shade(t === 'grass' ? pal.grass : t === 'forest' ? pal.forest : pal.mountain, 0.95 + variant * 0.1);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const D = TILE_DEPTH;
  // Caras laterales (tierra) con una franja de "césped" arriba y un zócalo más oscuro abajo
  g.poly([cx - hw, cy, cx, cy + hh, cx, cy + hh + D, cx - hw, cy + D]).fill({ color: pal.side[0] });
  g.poly([cx, cy + hh, cx + hw, cy, cx + hw, cy + D, cx, cy + hh + D]).fill({ color: pal.side[1] });
  g.poly([cx - hw, cy + D - 4, cx, cy + hh + D - 4, cx, cy + hh + D, cx - hw, cy + D]).fill({ color: shade(pal.side[0], 0.82) });
  g.poly([cx, cy + hh + D - 4, cx + hw, cy + D - 4, cx + hw, cy + D, cx, cy + hh + D]).fill({ color: shade(pal.side[1], 0.82) });
  g.poly([cx - hw, cy, cx, cy + hh, cx, cy + hh + 5, cx - hw, cy + 5]).fill({ color: shade(top, 0.8) });
  g.poly([cx, cy + hh, cx + hw, cy, cx + hw, cy + 5, cx, cy + hh + 5]).fill({ color: shade(top, 0.66) });
  g.poly(diamond(cx, cy)).fill({ color: top });
  return g;
}

/** Espuma blanca donde el agua toca tierra (lados: arriba-dcha, abajo-dcha, abajo-izda, arriba-izda). */
export function drawFoam(g: Graphics, cx: number, cy: number, sides: boolean[]) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const y = cy + 8;
  const T = [cx, y - hh];
  const R = [cx + hw, y];
  const B = [cx, y + hh];
  const L = [cx - hw, y];
  const edges = [
    [T, R],
    [R, B],
    [B, L],
    [L, T],
  ];
  edges.forEach(([a, b], i) => {
    if (!sides[i]) return;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const ix = (cx - mx) * 0.16;
    const iy = (y - my) * 0.16;
    g.moveTo(a[0] + ix, a[1] + iy).lineTo(b[0] + ix, b[1] + iy).stroke({ width: 3, color: 0xffffff, alpha: 0.5, cap: 'round' });
  });
}

/** Olitas animadas sobre el agua. */
export function drawWaves(cx: number, cy: number): Graphics {
  const g = new Graphics();
  g.moveTo(cx - 18, cy + 6).quadraticCurveTo(cx - 10, cy, cx - 2, cy + 6).stroke({ width: 2, color: 0xffffff, alpha: 0.7 });
  g.moveTo(cx + 4, cy + 14).quadraticCurveTo(cx + 12, cy + 8, cx + 20, cy + 14).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
  return g;
}

// ---------------- Árboles ----------------
function pine(g: Graphics, x: number, y: number, s = 1, dark = false, snow = false) {
  shadow(g, x + 3 * s, y + 1, 11 * s, 4 * s);
  const c1 = dark ? 0x22634a : 0x2f855a;
  const c2 = dark ? 0x1b4f3b : 0x276749;
  const c3 = dark ? 0x2b7a59 : 0x38a169;
  g.rect(x - 2 * s, y - 6 * s, 4 * s, 8 * s).fill({ color: 0x7b4f2c });
  g.poly([x, y - 34 * s, x - 12 * s, y - 4 * s, x, y - 4 * s]).fill({ color: c1 });
  g.poly([x, y - 34 * s, x + 12 * s, y - 4 * s, x, y - 4 * s]).fill({ color: c2 });
  g.poly([x, y - 40 * s, x - 9 * s, y - 18 * s, x, y - 18 * s]).fill({ color: c3 });
  g.poly([x, y - 40 * s, x + 9 * s, y - 18 * s, x, y - 18 * s]).fill({ color: c1 });
  if (snow) {
    g.poly([x, y - 40 * s, x - 5 * s, y - 28 * s, x, y - 30 * s]).fill({ color: 0xffffff });
    g.poly([x, y - 40 * s, x + 5 * s, y - 28 * s, x, y - 30 * s]).fill({ color: 0xdfe9f2 });
    g.poly([x - 12 * s, y - 4 * s, x - 7 * s, y - 12 * s, x, y - 8 * s, x, y - 4 * s]).fill({ color: 0xffffff, alpha: 0.85 });
  }
}

function palm(g: Graphics, x: number, y: number, s = 1) {
  shadow(g, x + 6 * s, y + 1, 12 * s, 4 * s);
  for (let i = 0; i < 5; i++) {
    const yy = y - i * 7 * s;
    const xx = x + Math.sin(i * 0.5) * 4 * s;
    g.poly([xx - 3 * s, yy, xx + 3 * s, yy, xx + 3.5 * s, yy - 7 * s, xx - 2.5 * s, yy - 7 * s]).fill({ color: i % 2 ? 0x9c6b3d : 0xb07c48 });
  }
  const tx = x + Math.sin(2.5) * 4 * s;
  const ty = y - 35 * s;
  const leaf = (dx: number, dy: number, c: number) => g.poly([tx, ty, tx + dx * s, ty + dy * s, tx + dx * 0.55 * s, ty + (dy - 6) * s]).fill({ color: c });
  leaf(-20, 8, 0x3f9a3a);
  leaf(20, 8, 0x2f7d2d);
  leaf(-14, -8, 0x58b548);
  leaf(14, -8, 0x47a33c);
  leaf(0, 14, 0x2f7d2d);
  g.circle(tx - 2 * s, ty + 3 * s, 2.6 * s).fill({ color: 0x6b4423 });
  g.circle(tx + 2 * s, ty + 4 * s, 2.6 * s).fill({ color: 0x5a3a1d });
}

function broadleaf(g: Graphics, x: number, y: number, s = 1) {
  shadow(g, x + 4 * s, y + 1, 13 * s, 5 * s);
  g.rect(x - 2.5 * s, y - 12 * s, 5 * s, 13 * s).fill({ color: 0x6b4423 });
  g.circle(x - 6 * s, y - 20 * s, 10 * s).fill({ color: 0x2f8f3a });
  g.circle(x + 7 * s, y - 18 * s, 9 * s).fill({ color: 0x23722d });
  g.circle(x, y - 28 * s, 10 * s).fill({ color: 0x3aa845 });
  g.circle(x + 5 * s, y - 27 * s, 6 * s).fill({ color: 0x2f8f3a });
  g.circle(x - 4 * s, y - 31 * s, 3 * s).fill({ color: 0x5cc466 });
}

function cactus(g: Graphics, x: number, y: number, s = 1) {
  shadow(g, x + 3 * s, y + 1, 8 * s, 3 * s);
  g.roundRect(x - 4 * s, y - 24 * s, 8 * s, 25 * s, 4 * s).fill({ color: 0x4f9a3f });
  g.rect(x, y - 22 * s, 4 * s, 23 * s).fill({ color: 0x3f7f32 });
  g.roundRect(x - 11 * s, y - 16 * s, 5 * s, 10 * s, 2.5 * s).fill({ color: 0x4f9a3f });
  g.rect(x - 11 * s, y - 8 * s, 8 * s, 4 * s).fill({ color: 0x4f9a3f });
  g.roundRect(x + 6 * s, y - 19 * s, 5 * s, 9 * s, 2.5 * s).fill({ color: 0x3f7f32 });
  g.rect(x + 3 * s, y - 12 * s, 7 * s, 4 * s).fill({ color: 0x3f7f32 });
}

export function drawForest(cx: number, cy: number, climate: Climate = 'meadow'): Graphics {
  const g = new Graphics();
  const spots: [number, number, number][] = [
    [-18, -2, 0.9],
    [16, -4, 1],
    [-2, 10, 1.1],
  ];
  for (const [dx, dy, s] of spots) {
    const x = cx + dx;
    const y = cy + dy;
    if (climate === 'desert') {
      if (dy > 5) cactus(g, x, y, s);
      else palm(g, x, y, s * 0.9);
    } else if (climate === 'isles') palm(g, x, y, s);
    else if (climate === 'jungle') broadleaf(g, x, y, s);
    else pine(g, x, y, s, climate === 'stone', climate === 'snow');
  }
  return g;
}

export function drawMountain(cx: number, cy: number, climate: Climate = 'meadow'): Graphics {
  const g = new Graphics();
  shadow(g, cx + 4, cy + 10, 38, 11, 0.16);
  const pal: Record<Climate, [number, number, number, number]> = {
    meadow: [0x9aa5b1, 0x718096, 0xa0aec0, 0x8795a8],
    stone: [0x8f8a85, 0x6b6560, 0x9b958f, 0x7c766f],
    desert: [0xe0915a, 0xb8693a, 0xe8a26e, 0xc77a48],
    jungle: [0x5f9c58, 0x447a40, 0x6daa63, 0x53874c],
    isles: [0x8a7a6a, 0x66584b, 0x9a8a78, 0x76675a],
    snow: [0xd4e4f1, 0xa9c4da, 0xe1edf6, 0xb7cfe2],
  };
  const [a, b, c, d] = pal[climate];
  if (climate === 'desert') {
    // Meseta de roca roja
    g.poly([cx - 30, cy + 10, cx - 22, cy - 26, cx + 2, cy - 30, cx + 2, cy + 14]).fill({ color: a });
    g.poly([cx + 2, cy - 30, cx + 24, cy - 24, cx + 32, cy + 8, cx + 2, cy + 14]).fill({ color: b });
    g.poly([cx - 22, cy - 26, cx + 2, cy - 34, cx + 24, cy - 24, cx + 2, cy - 30]).fill({ color: 0xf2b886 });
    g.poly([cx - 25, cy - 12, cx + 2, cy - 15, cx + 2, cy - 12, cx - 25, cy - 9]).fill({ color: shade(a, 0.85) });
    g.poly([cx + 2, cy - 15, cx + 27, cy - 10, cx + 27, cy - 7, cx + 2, cy - 12]).fill({ color: shade(b, 0.85) });
    return g;
  }
  g.poly([cx - 6, cy - 52, cx - 36, cy + 10, cx - 6, cy + 14]).fill({ color: a });
  g.poly([cx - 6, cy - 52, cx + 30, cy + 8, cx - 6, cy + 14]).fill({ color: b });
  const capL = climate === 'jungle' ? 0x8cc77f : climate === 'isles' ? 0x6cc35a : 0xffffff;
  const capR = climate === 'jungle' ? 0x6daa63 : climate === 'isles' ? 0x4c9a40 : 0xe2e8f0;
  g.poly([cx - 6, cy - 52, cx - 16, cy - 32, cx - 6, cy - 28]).fill({ color: capL });
  g.poly([cx - 6, cy - 52, cx + 6, cy - 32, cx - 6, cy - 28]).fill({ color: capR });
  g.poly([cx + 18, cy - 26, cx + 4, cy + 6, cx + 18, cy + 10]).fill({ color: c });
  g.poly([cx + 18, cy - 26, cx + 38, cy + 4, cx + 18, cy + 10]).fill({ color: d });
  if (climate === 'snow' || climate === 'stone') {
    g.poly([cx + 18, cy - 26, cx + 12, cy - 14, cx + 18, cy - 12]).fill({ color: 0xffffff });
    g.poly([cx + 18, cy - 26, cx + 24, cy - 14, cx + 18, cy - 12]).fill({ color: 0xe2e8f0 });
  }
  return g;
}

// ---------------- Edificios por tribu ----------------
export type Style = Climate;

function box(g: Graphics, x: number, y: number, w: number, h: number, H: number, l: number, r: number) {
  g.poly([x - w, y - H, x, y - H + h, x, y + h, x - w, y]).fill({ color: l });
  g.poly([x, y - H + h, x + w, y - H, x + w, y, x, y + h]).fill({ color: r });
}
function roofTop(g: Graphics, x: number, y: number, w: number, h: number, c: number) {
  g.poly([x - w, y, x, y - h, x + w, y, x, y + h]).fill({ color: c });
}

/** Una casa del estilo de la tribu, con su base en (x, y). */
function house(g: Graphics, x: number, y: number, roof: number, style: Style, s = 1, tall = false, alt = false) {
  const w = 12 * s;
  const h = 6 * s;
  const H = (tall ? 22 : 12) * s;
  shadow(g, x + 4 * s, y + 3 * s, 15 * s, 6 * s, 0.12);
  switch (style) {
    case 'desert': {
      box(g, x, y, w, h, H, 0xf6e4bd, 0xdcc394);
      roofTop(g, x, y - H, w, h, 0xfbefd2);
      if (tall || alt) {
        // Cúpula del color de la tribu
        // Media esfera: mitad izquierda iluminada, derecha en sombra
        const r = 7 * s;
        const by = y - H + 1;
        g.moveTo(x - r, by).arc(x, by, r, Math.PI, Math.PI * 1.5).lineTo(x, by).closePath().fill({ color: roof });
        g.moveTo(x, by - r).arc(x, by, r, Math.PI * 1.5, Math.PI * 2).lineTo(x, by).closePath().fill({ color: shade(roof, 0.75) });
        g.rect(x - 0.75, by - r - 4 * s, 1.5, 4 * s).fill({ color: 0xd9a520 });
      } else g.poly([x - w, y - H, x, y - H + h, x, y - H + h + 3 * s, x - w, y - H + 3 * s]).fill({ color: roof });
      g.rect(x - w / 2 - 1, y - 6 * s, 3 * s, 5 * s).fill({ color: 0x8a5a33 });
      break;
    }
    case 'jungle': {
      box(g, x, y, w * 0.85, h * 0.85, H * 0.9, 0xc8945a, 0xa47440);
      const top = y - H * 0.9;
      g.poly([x - w - 4, top + 2, x, top - 16 * s, x, top + h + 4]).fill({ color: 0xdcb35f });
      g.poly([x, top - 16 * s, x + w + 4, top + 2, x, top + h + 4]).fill({ color: 0xb98f43 });
      g.poly([x - w - 4, top + 2, x, top + h + 4, x, top + h + 1, x - w + 1, top]).fill({ color: roof });
      g.poly([x, top + h + 4, x + w + 4, top + 2, x + w + 1, top, x, top + h + 1]).fill({ color: shade(roof, 0.75) });
      g.rect(x - 2, y - 7 * s, 4 * s, 6 * s).fill({ color: 0x5a3e2b });
      break;
    }
    case 'stone': {
      box(g, x, y, w, h, H, 0xd8dee5, 0xaab4c0);
      g.poly([x - w - 2, y - H, x, y - H - 18 * s, x, y - H + h + 2]).fill({ color: roof });
      g.poly([x, y - H - 18 * s, x + w + 2, y - H, x, y - H + h + 2]).fill({ color: shade(roof, 0.72) });
      g.rect(x - w / 2 - 1, y - 6 * s, 3 * s, 5 * s).fill({ color: 0x4a3426 });
      g.rect(x + w / 2 - 2, y - H + 6 * s, 3 * s, 3 * s).fill({ color: 0x6b7a8c });
      break;
    }
    case 'isles': {
      // Palafito: postes, plataforma y tejado de hojas
      for (const dx of [-w + 2, w - 2]) g.rect(x + dx - 1, y - 5 * s, 2.5, 7 * s).fill({ color: 0x6b4423 });
      const yy = y - 5 * s;
      roofTop(g, x, yy, w + 2, h + 1, 0xcfa86b);
      box(g, x, yy, w * 0.8, h * 0.8, H * 0.8, 0xf1dcae, 0xd4b985);
      const top = yy - H * 0.8;
      g.poly([x - w - 6, top + 3, x, top - 12 * s, x, top + h + 6]).fill({ color: roof });
      g.poly([x, top - 12 * s, x + w + 6, top + 3, x, top + h + 6]).fill({ color: shade(roof, 0.74) });
      g.poly([x - w - 6, top + 3, x, top + h + 6, x - 4, top + h + 9, x - w - 8, top + 6]).fill({ color: 0x3f9a3a });
      break;
    }
    case 'snow': {
      // Iglú con entrada y banderín de color
      g.ellipse(x, y - 1, w + 2, h + 2).fill({ color: 0xc6d9e8 });
      g.circle(x, y - 6 * s, 12 * s).fill({ color: 0xffffff });
      g.poly([x, y - 18 * s, x + 12 * s, y - 6 * s, x + 10 * s, y + 1, x, y + 2]).fill({ color: 0xdbe8f3 });
      g.moveTo(x - 11 * s, y - 8 * s).lineTo(x + 11 * s, y - 8 * s).stroke({ width: 1, color: 0xb6cbdc });
      g.moveTo(x - 8 * s, y - 14 * s).lineTo(x + 8 * s, y - 14 * s).stroke({ width: 1, color: 0xb6cbdc });
      g.roundRect(x - 9 * s, y - 8 * s, 7 * s, 9 * s, 3 * s).fill({ color: 0xa9c1d6 });
      g.roundRect(x - 8 * s, y - 6 * s, 5 * s, 7 * s, 2.5 * s).fill({ color: 0x31475c });
      g.rect(x + 4 * s, y - 24 * s, 1.5, 8 * s).fill({ color: 0x4a3426 });
      g.poly([x + 5.5 * s, y - 24 * s, x + 12 * s, y - 22 * s, x + 5.5 * s, y - 20 * s]).fill({ color: roof });
      break;
    }
    default: {
      box(g, x, y, w, h, H, 0xf7efe0, 0xd9c8a9);
      g.poly([x - w - 2, y - H, x, y - H - 12 * s, x, y - H + h + 2]).fill({ color: roof });
      g.poly([x, y - H - 12 * s, x + w + 2, y - H, x, y - H + h + 2]).fill({ color: shade(roof, 0.75) });
      g.rect(x - w / 2 - 1, y - 6 * s, 3 * s, 5 * s).fill({ color: 0x5a3e2b });
      if (tall) g.rect(x + w / 2 - 1, y - H + 4 * s, 3 * s, 4 * s).fill({ color: 0x8fc6f2 });
    }
  }
}

function flag(g: Graphics, x: number, y: number, color: number, h = 26) {
  g.rect(x - 1, y - h, 2.5, h).fill({ color: 0x4a3426 });
  g.poly([x + 1.5, y - h, x + 17, y - h + 5, x + 1.5, y - h + 10]).fill({ color });
  g.poly([x + 1.5, y - h + 5, x + 17, y - h + 5, x + 1.5, y - h + 10]).fill({ color: shade(color, 0.8) });
}

const WALL: Record<Style, [number, number]> = {
  meadow: [0xd8cfbb, 0xb3a78f],
  desert: [0xf0d9a6, 0xcdb07a],
  jungle: [0xa87a48, 0x80592f],
  stone: [0xb8c1cc, 0x8e99a7],
  isles: [0xd9bf88, 0xb59a62],
  snow: [0xf4f9fc, 0xc6d9e8],
};

/** Murallas de piedra con almenas y estandartes de la tribu. Se dibujan en dos partes: detrás y delante de las casas. */
function walls(g: Graphics, cx: number, cy: number, style: Style, front: boolean, color: number) {
  const hw = TILE_W * 0.48;
  const hh = TILE_H * 0.48;
  const H = 9;
  const [l, r] = WALL[style];
  if (!front) {
    g.poly([cx - hw, cy, cx, cy - hh, cx, cy - hh - H, cx - hw, cy - H]).fill({ color: shade(r, 1.05) });
    g.poly([cx, cy - hh, cx + hw, cy, cx + hw, cy - H, cx, cy - hh - H]).fill({ color: shade(l, 0.95) });
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      g.rect(cx - hw + hw * t - 2, cy - hh * t - H - 3, 4, 3).fill({ color: shade(r, 1.05) });
      g.rect(cx + hw * t - 2, cy - hh + hh * t - H - 3, 4, 3).fill({ color: shade(l, 0.95) });
    }
    return;
  }
  g.poly([cx - hw, cy, cx, cy + hh, cx, cy + hh - H, cx - hw, cy - H]).fill({ color: l });
  g.poly([cx, cy + hh, cx + hw, cy, cx + hw, cy - H, cx, cy + hh - H]).fill({ color: r });
  // Franja con el color de la tribu
  g.poly([cx - hw, cy - H + 3, cx, cy + hh - H + 3, cx, cy + hh - H + 6, cx - hw, cy - H + 6]).fill({ color });
  g.poly([cx, cy + hh - H + 3, cx + hw, cy - H + 3, cx + hw, cy - H + 6, cx, cy + hh - H + 6]).fill({ color: shade(color, 0.75) });
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    g.rect(cx - hw + hw * t - 2, cy + hh * t - H - 3, 4, 3).fill({ color: l });
    g.rect(cx + hw * t - 2, cy + hh - hh * t - H - 3, 4, 3).fill({ color: r });
  }
  // Puerta y torreones en las esquinas
  g.roundRect(cx - 4, cy + hh - H - 1, 8, H + 1, 3).fill({ color: 0x4a3426 });
  for (const [x, y] of [
    [cx - hw, cy],
    [cx + hw, cy],
    [cx, cy + hh],
  ] as const) {
    g.poly([x - 5, y - H - 7, x, y - H - 5, x, y + 2, x - 5, y]).fill({ color: l });
    g.poly([x, y - H - 5, x + 5, y - H - 7, x + 5, y, x, y + 2]).fill({ color: r });
    g.poly([x - 5, y - H - 7, x, y - H - 9, x + 5, y - H - 7, x, y - H - 5]).fill({ color });
  }
}

/** Muelles de madera con cajas y una barquita, sobre la casilla de agua vecina (desplazamiento ox, oy). */
function docks(g: Graphics, cx: number, cy: number, ox: number, oy: number, color: number) {
  const x = cx + ox * 0.62;
  const y = cy + oy * 0.62 + 8;
  const plank = (px: number, py: number, w: number) => {
    g.poly([px - w, py, px, py - w / 2, px + 6, py - w / 2 + 3, px - w + 6, py + 3]).fill({ color: 0xd9a35a });
    g.poly([px - w, py, px - w + 6, py + 3, px - w + 6, py + 6, px - w, py + 3]).fill({ color: 0x9c6b3d });
    g.poly([px - w + 6, py + 3, px + 6, py - w / 2 + 3, px + 6, py - w / 2 + 6, px - w + 6, py + 6]).fill({ color: 0xb07c48 });
  };
  for (const [dx, dy] of [
    [-10, 4],
    [0, -2],
    [10, -8],
  ])
    g.rect(x + dx - 1, y + dy - 2, 2, 8).fill({ color: 0x6b4423 });
  plank(x + 2, y - 2, 26);
  plank(x - 14, y + 8, 14);
  // Cajas
  const crate = (px: number, py: number, k: number) => {
    g.poly([px - k, py - k, px, py - k * 0.5, px, py + k * 0.5, px - k, py]).fill({ color: 0xe0b46a });
    g.poly([px, py - k * 0.5, px + k, py - k, px + k, py, px, py + k * 0.5]).fill({ color: 0xb8863e });
    g.poly([px - k, py - k, px, py - k * 1.5, px + k, py - k, px, py - k * 0.5]).fill({ color: 0xf2cf8a });
  };
  crate(x - 2, y - 6, 4);
  crate(x + 5, y - 9, 3.5);
  // Barquita amarrada
  const bx = x + 18;
  const by = y + 6;
  g.poly([bx - 10, by - 3, bx + 10, by - 3, bx + 6, by + 3, bx - 6, by + 3]).fill({ color: 0x8b5a2b });
  g.poly([bx - 10, by - 3, bx + 10, by - 3, bx + 9, by - 1, bx - 9, by - 1]).fill({ color });
  g.rect(bx - 0.75, by - 16, 1.5, 13).fill({ color: 0x5a3a1d });
  g.poly([bx + 1, by - 15, bx + 8, by - 5, bx + 1, by - 5]).fill({ color: 0xffffff });
}

/** Puesto de mercado con toldo a rayas. */
function stall(g: Graphics, x: number, y: number, color: number) {
  shadow(g, x + 3, y + 2, 11, 4, 0.12);
  box(g, x, y, 9, 4.5, 6, 0xe8d3a8, 0xc8ad7c);
  g.poly([x - 11, y - 8, x, y - 14, x + 11, y - 8, x, y - 2]).fill({ color: 0xffffff });
  for (let i = 0; i < 3; i++) g.poly([x - 11 + i * 7, y - 8 + i * 0, x - 7.5 + i * 7, y - 10 - 0, x - 4 + i * 7, y - 8, x - 7.5 + i * 7, y - 6]).fill({ color });
  for (const [dx, c] of [[-4, 0xf6ad55], [0, 0x7fd36a], [4, 0xf06b6b]] as const) g.circle(x + dx, y - 6, 2).fill({ color: c });
}

/** Torre vigía de madera con plataforma. */
function lookout(g: Graphics, x: number, y: number, color: number) {
  shadow(g, x + 5, y + 2, 9, 3.5, 0.14);
  g.moveTo(x - 6, y).lineTo(x - 3, y - 34).moveTo(x + 6, y).lineTo(x + 3, y - 34).stroke({ width: 2.5, color: 0x7b4f2c });
  g.moveTo(x - 5, y - 10).lineTo(x + 5, y - 20).moveTo(x + 5, y - 10).lineTo(x - 5, y - 20).stroke({ width: 1.5, color: 0x6b4423 });
  box(g, x, y - 34, 7, 3.5, 6, 0xc99a5a, 0x9c6b3d);
  g.poly([x - 8, y - 40, x, y - 50, x, y - 37]).fill({ color });
  g.poly([x, y - 50, x + 8, y - 40, x, y - 37]).fill({ color: shade(color, 0.75) });
}

export interface CityExtras {
  buildings?: readonly string[];
  /** Desplazamiento en pantalla hacia una casilla de agua vecina (para el puerto). */
  dock?: { x: number; y: number } | null;
}

/**
 * Ciudad: un racimo de casas que llena la casilla y crece con el nivel (más casas, más pisos),
 * con la arquitectura de su tribu, plaza, estandartes y los edificios construidos.
 */
export function drawCity(cx: number, cy: number, level: number, color: number, capital: boolean, neutral: boolean, style: Style = 'meadow', extra: CityExtras = {}): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  const roof = neutral ? 0xa0785a : color;
  const has = (b: string) => !!extra.buildings?.includes(b);
  if (extra.dock) docks(g, cx, cy, extra.dock.x, extra.dock.y, color);
  if (neutral) {
    for (const [dx, dy] of [
      [-12, -2],
      [12, 2],
    ])
      house(g, cx + dx, cy + dy, roof, style, 0.85);
    return c;
  }
  // Plaza con borde del color de la tribu y caminitos
  const plaza = style === 'snow' ? 0xe6eef5 : style === 'desert' ? 0xf3e3bf : style === 'jungle' ? 0xd7c49a : 0xe9e2cf;
  g.poly(diamond(cx, cy, TILE_W * 0.92, TILE_H * 0.92)).fill({ color: plaza });
  g.poly(diamond(cx, cy + 1, TILE_W * 0.5, TILE_H * 0.5)).fill({ color: shade(plaza, 0.93) });
  g.poly(diamond(cx, cy, TILE_W * 0.92, TILE_H * 0.92)).stroke({ width: 3, color, alpha: 0.9 });
  if (has('walls')) walls(g, cx, cy, style, false, color);
  // Rejilla 3×3 dentro de la casilla; el centro es para la torre de la capital
  const slots: [number, number, number][] = []; // dx, dy, orden de aparición
  const order = [6, 2, 4, 0, 8, 3, 5, 1, 7]; // primero en fila (izquierda, derecha, centro), luego delante y detrás
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const k = (j + 1) * 3 + (i + 1);
      slots.push([(i - j) * 15, (i + j) * 7.5, order.indexOf(k)]);
    }
  const count = [0, 3, 4, 6, 7, 9][Math.max(1, Math.min(5, level))];
  const lookoutSlot = has('lookout') ? 2 : -1; // esquina trasera derecha
  const marketSlot = has('market') ? 6 : -1; // esquina izquierda
  const items = slots
    .map(([dx, dy, rank], k) => ({ dx, dy, rank, k }))
    .filter((o) => o.rank < count || o.k === lookoutSlot || o.k === marketSlot || (capital && o.k === 4))
    .sort((a, b) => a.dy - b.dy || a.dx - b.dx);
  for (const o of items) {
    const x = cx + o.dx;
    const y = cy + o.dy;
    if (o.k === 4 && capital) {
      // Torre de la capital (material según la tribu) con corona dorada
      const [l, r] = style === 'jungle' ? [0xb98a55, 0x936638] : style === 'desert' ? [0xf6e4bd, 0xdcc394] : style === 'snow' ? [0xf4f9fc, 0xc6d9e8] : [0xcbd5e0, 0xa0aec0];
      shadow(g, x + 6, y + 4, 16, 6, 0.14);
      const top = 40 + level * 3;
      g.poly([x - 11, y - top, x, y - top + 6, x, y + 4, x - 11, y - 2]).fill({ color: l });
      g.poly([x, y - top + 6, x + 11, y - top, x + 11, y - 2, x, y + 4]).fill({ color: r });
      g.rect(x - 7, y - top + 16, 3, 6).fill({ color: 0x31475c });
      g.rect(x + 4, y - top + 14, 3, 6).fill({ color: 0x31475c });
      if (style === 'desert') {
        g.moveTo(x - 12, y - top + 2).arc(x, y - top + 2, 12, Math.PI, Math.PI * 1.5).lineTo(x, y - top + 2).closePath().fill({ color: roof });
        g.moveTo(x, y - top - 10).arc(x, y - top + 2, 12, Math.PI * 1.5, Math.PI * 2).lineTo(x, y - top + 2).closePath().fill({ color: shade(roof, 0.75) });
        flag(g, x, y - top - 10, color, 14);
      } else {
        g.poly([x - 13, y - top, x, y - top - 18, x, y - top + 7]).fill({ color: roof });
        g.poly([x, y - top - 18, x + 13, y - top, x, y - top + 7]).fill({ color: shade(roof, 0.75) });
        flag(g, x, y - top - 18, color, 14);
      }
      // Coronita dorada en la fachada
      g.poly([x - 8, y - top + 30, x - 8, y - top + 24, x - 5, y - top + 27, x - 3, y - top + 22, x - 1, y - top + 27, x + 2, y - top + 24, x + 2, y - top + 30]).fill({ color: 0xf8c94a });
      continue;
    }
    if (o.k === lookoutSlot) {
      lookout(g, x, y, color);
      continue;
    }
    if (o.k === marketSlot) {
      stall(g, x, y, color);
      continue;
    }
    // Más pisos en las ciudades grandes (determinista por casilla)
    const tall = level >= 3 && ((o.k * 7 + level) % 3 === 0 || (level >= 5 && o.k === 4));
    house(g, x, y, roof, style, 0.78, tall, o.k % 2 === 1);
  }
  if (!capital) flag(g, cx + 32, cy - 2, color, 24);
  if (has('walls')) walls(g, cx, cy, style, true, color);
  if (level >= 5) {
    // Monumento dorado
    const x = cx - 36;
    const y = cy + 2;
    shadow(g, x + 3, y + 2, 7, 3, 0.18);
    g.poly([x - 5, y, x - 2, y - 30, x, y - 34, x, y + 2]).fill({ color: 0xf8d55a });
    g.poly([x, y - 34, x + 2, y - 30, x + 5, y, x, y + 2]).fill({ color: 0xd9a520 });
    g.circle(x, y - 38, 3).fill({ color: 0xfff3b0 });
  }
  return c;
}

/** Casco de barco bajo una unidad embarcada (la pieza va de pie dentro). */
export function drawBoat(color: number): Graphics {
  const g = new Graphics();
  g.ellipse(2, 6, 30, 9).fill({ color: 0xffffff, alpha: 0.35 });
  g.poly([-26, -6, 26, -6, 18, 8, -18, 8]).fill({ color: 0x8b5a2b });
  g.poly([0, -6, 26, -6, 18, 8, 0, 8]).fill({ color: 0x6b4423 });
  g.poly([-26, -6, 26, -6, 24, -2, -24, -2]).fill({ color });
  g.poly([0, -6, 26, -6, 24, -2, 0, -2]).fill({ color: shade(color, 0.78) });
  g.rect(14, -44, 2.5, 40).fill({ color: 0x5a3a1d });
  g.poly([16.5, -42, 30, -12, 16.5, -12]).fill({ color: 0xffffff });
  g.poly([16.5, -42, 16.5, -12, 8, -14]).fill({ color: 0xe2e8f0 });
  return g;
}

export function drawRuin(cx: number, cy: number): Graphics {
  const g = new Graphics();
  const pillar = (x: number, y: number, h: number) => {
    shadow(g, x + 3, y + 1, 6, 2.5, 0.15);
    g.rect(x - 4, y - h, 4, h).fill({ color: 0xcbd5e0 });
    g.rect(x, y - h, 4, h).fill({ color: 0xa0aec0 });
  };
  g.poly(diamond(cx, cy + 2, 60, 30)).fill({ color: 0xa89f88 });
  g.poly(diamond(cx, cy, 60, 30)).fill({ color: 0xc9c0aa });
  pillar(cx - 16, cy, 24);
  pillar(cx + 2, cy - 6, 14);
  pillar(cx + 16, cy + 2, 30);
  g.rect(cx - 22, cy - 30, 22, 6).fill({ color: 0xe2e8f0 });
  g.rect(cx, cy - 30, 22, 6).fill({ color: 0xc3ccd6 });
  g.poly([cx + 6, cy + 10, cx + 12, cy + 6, cx + 18, cy + 9, cx + 12, cy + 13]).fill({ color: 0xa0aec0 });
  g.circle(cx - 2, cy + 8, 5).fill({ color: 0xf6e05e });
  g.circle(cx - 3.5, cy + 6.5, 1.8).fill({ color: 0xfff7c2 });
  return g;
}

export function drawTower(cx: number, cy: number): Graphics {
  const g = new Graphics();
  shadow(g, cx + 6, cy + 3, 16, 6, 0.16);
  g.poly([cx - 10, cy - 54, cx, cy - 50, cx, cy + 6, cx - 10, cy]).fill({ color: 0xe9d8fd });
  g.poly([cx, cy - 50, cx + 10, cy - 54, cx + 10, cy, cx, cy + 6]).fill({ color: 0xb794f4 });
  g.poly([cx - 13, cy - 54, cx, cy - 78, cx, cy - 48]).fill({ color: 0x6b46c1 });
  g.poly([cx, cy - 78, cx + 13, cy - 54, cx, cy - 48]).fill({ color: 0x553c9a });
  g.circle(cx, cy - 82, 4).fill({ color: 0xf6e05e });
  g.rect(cx - 3, cy - 30, 4, 7).fill({ color: 0x322659 });
  return g;
}

/** Barco hundido: casco inclinado medio sumergido, mástil roto y un destello de tesoro. */
export function drawWreck(cx: number, cy: number): Graphics {
  const g = new Graphics();
  // Remolino de agua oscura alrededor
  g.ellipse(cx, cy + 4, 34, 15).fill({ color: 0x1b5f93, alpha: 0.35 });
  g.ellipse(cx, cy + 4, 34, 15).stroke({ width: 2, color: 0xffffff, alpha: 0.35 });
  // Casco (inclinado hacia la derecha), cara iluminada y cara en sombra
  g.poly([cx - 26, cy - 6, cx + 6, cy - 14, cx + 18, cy + 4, cx - 14, cy + 10]).fill({ color: 0x9a6a3c });
  g.poly([cx + 6, cy - 14, cx + 24, cy - 6, cx + 18, cy + 4]).fill({ color: 0x6e4724 });
  g.poly([cx - 26, cy - 6, cx + 6, cy - 14, cx + 8, cy - 10, cx - 22, cy - 2]).fill({ color: 0xc28a52 });
  g.rect(cx - 14, cy - 4, 4, 3).fill({ color: 0x3b2614 });
  g.rect(cx - 4, cy - 6, 4, 3).fill({ color: 0x3b2614 });
  // Mástil roto y vela rasgada
  g.poly([cx - 4, cy - 10, cx - 1, cy - 11, cx - 14, cy - 44, cx - 17, cy - 43]).fill({ color: 0x5c3b1f });
  g.poly([cx - 15, cy - 40, cx - 2, cy - 32, cx - 7, cy - 24, cx - 11, cy - 28, cx - 12, cy - 22]).fill({ color: 0xeadfc8 });
  g.poly([cx - 2, cy - 32, cx + 2, cy - 27, cx - 7, cy - 24]).fill({ color: 0xc9bca0 });
  // Agua que tapa la parte baja del casco
  g.poly([cx - 30, cy + 2, cx + 26, cy - 2, cx + 30, cy + 8, cx - 26, cy + 14]).fill({ color: 0x2f92d6, alpha: 0.75 });
  g.ellipse(cx - 6, cy + 5, 14, 3).fill({ color: 0xffffff, alpha: 0.45 });
  // Cofre y destello
  g.rect(cx + 8, cy - 6, 9, 6).fill({ color: 0x8b5a2b });
  g.rect(cx + 8, cy - 8, 9, 3).fill({ color: 0xf6c343 });
  g.poly([cx + 21, cy - 20, cx + 23, cy - 14, cx + 29, cy - 12, cx + 23, cy - 10, cx + 21, cy - 4, cx + 19, cy - 10, cx + 13, cy - 12, cx + 19, cy - 14]).fill({ color: 0xfff3b0 });
  return g;
}

/** Faro en un peñasco: torre a rayas; con la lámpara apagada o encendida (con rayos de luz). */
export function drawLighthouse(cx: number, cy: number, lit: boolean): Graphics {
  const g = new Graphics();
  // Peñasco
  g.poly([cx - 26, cy + 2, cx - 10, cy - 8, cx + 14, cy - 8, cx + 26, cy + 2, cx + 12, cy + 12, cx - 14, cy + 12]).fill({ color: 0x7b8794 });
  g.poly([cx - 26, cy + 2, cx - 10, cy - 8, cx, cy - 2, cx - 14, cy + 12]).fill({ color: 0x9aa5b1 });
  g.ellipse(cx, cy + 12, 30, 6).fill({ color: 0xffffff, alpha: 0.4 });
  // Torre troncocónica a rayas (luz a la izquierda)
  const band = (y0: number, y1: number, red: boolean) => {
    const w0 = 8 + (y0 - (cy - 58)) * 0.08;
    const w1 = 8 + (y1 - (cy - 58)) * 0.08;
    g.poly([cx - w0, y0, cx, y0, cx, y1, cx - w1, y1]).fill({ color: red ? 0xe53e3e : 0xffffff });
    g.poly([cx, y0, cx + w0, y0, cx + w1, y1, cx, y1]).fill({ color: red ? 0xb83232 : 0xd5dde7 });
  };
  for (let i = 0; i < 4; i++) band(cy - 58 + i * 13, cy - 45 + i * 13, i % 2 === 0);
  // Galería y lámpara
  g.rect(cx - 12, cy - 61, 24, 4).fill({ color: 0x2d3748 });
  if (lit) {
    for (const [len, a] of [[64, 0.25], [44, 0.45]] as const) {
      g.poly([cx, cy - 68, cx - len, cy - 68 - len * 0.28, cx - len, cy - 68 + len * 0.22]).fill({ color: 0xffd84a, alpha: a });
      g.poly([cx, cy - 68, cx + len, cy - 68 - len * 0.28, cx + len, cy - 68 + len * 0.22]).fill({ color: 0xffd84a, alpha: a });
    }
    g.circle(cx, cy - 68, 16).fill({ color: 0xffe066, alpha: 0.45 });
  }
  g.rect(cx - 7, cy - 74, 14, 13).fill({ color: lit ? 0xffe066 : 0x4a5568 });
  g.rect(cx - 7, cy - 74, 5, 13).fill({ color: lit ? 0xfff7c2 : 0x718096 });
  g.poly([cx - 10, cy - 74, cx, cy - 84, cx + 10, cy - 74]).fill({ color: 0xc53030 });
  g.poly([cx, cy - 84, cx + 10, cy - 74, cx, cy - 74]).fill({ color: 0x9b2c2c });
  return g;
}

export function drawCloud(cx: number, cy: number, seed: number): Graphics {
  const g = new Graphics();
  const r = (k: number) => ((Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  g.ellipse(cx, cy + 4, 46, 22).fill({ color: 0xdfe7ef });
  for (let i = 0; i < 4; i++) {
    const x = cx + (r(i) - 0.5) * 44;
    const y = cy - 6 + (r(i + 9) - 0.5) * 12;
    g.circle(x, y, 15 + r(i + 4) * 9).fill({ color: i % 2 ? 0xffffff : 0xf4f7fb });
  }
  return g;
}

const texCache = new Map<string, Texture>();
/** Textura de pieza (unidad) con bandera de la tribu. */
export async function unitTexture(type: PieceType, flagColor: string): Promise<Texture> {
  const key = type + flagColor + pieceSetId();
  const hit = texCache.get(key);
  if (hit) return hit;
  const svg = pieceSvg(type, 'w', flagColor, flagColor).replace('<svg ', '<svg width="128" height="128" ');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  cv.getContext('2d')!.drawImage(img, 0, 0, 128, 128);
  const tex = Texture.from(cv);
  texCache.set(key, tex);
  return tex;
}

export function unitSprite(tex: Texture): Sprite {
  const s = new Sprite(tex);
  s.anchor.set(0.5, 0.92);
  s.scale.set(0.5);
  return s;
}

/** Detalles y recursos decorativos según el clima (deterministas por casilla). 3 = pez, 4 = témpano. */
export function drawDecoration(g: Graphics, kind: number, cx: number, cy: number, climate: Climate = 'meadow') {
  if (kind === 3) {
    g.ellipse(cx - 6, cy + 6, 7, 3.2).fill({ color: 0xffffff, alpha: 0.75 });
    g.poly([cx + 1, cy + 6, cx + 6, cy + 2, cx + 6, cy + 10]).fill({ color: 0xffffff, alpha: 0.75 });
    return;
  }
  if (kind === 4) {
    g.poly([cx - 14, cy + 6, cx - 4, cy, cx + 10, cy + 3, cx + 4, cy + 10]).fill({ color: 0xffffff });
    g.poly([cx - 14, cy + 6, cx + 4, cy + 10, cx + 4, cy + 13, cx - 14, cy + 9]).fill({ color: 0xbcd6ea });
    return;
  }
  const k = kind % 4;
  switch (climate) {
    case 'desert':
      if (k === 0) cactus(g, cx + 12, cy + 4, 0.55);
      else if (k === 1) {
        g.ellipse(cx - 8, cy + 4, 16, 5).fill({ color: 0xe8c77c });
        g.ellipse(cx - 12, cy + 3, 9, 3).fill({ color: 0xf8e3a8 });
      } else stones(g, cx, cy, 0xe2b98a, 0xc39466);
      return;
    case 'snow':
      if (k === 0) {
        g.poly([cx + 8, cy + 4, cx + 11, cy - 10, cx + 14, cy + 4]).fill({ color: 0xbfe3f7 });
        g.poly([cx + 14, cy + 4, cx + 18, cy - 4, cx + 20, cy + 5]).fill({ color: 0x9fd1ee });
      } else if (k === 1) {
        shadow(g, cx - 8, cy + 6, 6, 2);
        g.ellipse(cx - 10, cy - 2, 5, 8).fill({ color: 0x1f2d3d });
        g.ellipse(cx - 9, cy - 1, 3, 6).fill({ color: 0xffffff });
        g.poly([cx - 7, cy - 6, cx - 3, cy - 5, cx - 7, cy - 4]).fill({ color: 0xf6ad55 });
      } else stones(g, cx, cy, 0xdce7f0, 0xb4c6d6);
      return;
    case 'jungle':
      if (k === 0) fruitBush(g, cx, cy, 0x2f8f3a, 0xf56565);
      else if (k === 1) {
        for (const [dx, c] of [[-6, 0x3aa845], [0, 0x2f8f3a], [6, 0x23722d]] as const) g.poly([cx + 10, cy + 4, cx + 10 + dx * 2, cy - 10, cx + 12 + dx, cy + 2]).fill({ color: c });
      } else flowers(g, cx, cy);
      return;
    case 'isles':
      if (k === 0) fruitBush(g, cx, cy, 0x3f9a3a, 0xf6ad55);
      else if (k === 1) {
        g.ellipse(cx + 10, cy + 4, 6, 4).fill({ color: 0xfbb6ce });
        g.ellipse(cx + 10, cy + 3, 4, 2.5).fill({ color: 0xfed7e2 });
      } else flowers(g, cx, cy);
      return;
    case 'stone':
      if (k === 0) goat(g, cx - 6, cy + 2);
      else stones(g, cx, cy, 0xbfc6cf, 0x98a1ad);
      return;
    default:
      if (k === 0) flowers(g, cx, cy);
      else if (k === 1) fruitBush(g, cx, cy, 0x5fae3c, 0xe53e3e);
      else if (k === 2) deer(g, cx - 4, cy + 2);
      else stones(g, cx, cy, 0xbfc6cf, 0x98a1ad);
  }
}

function flowers(g: Graphics, cx: number, cy: number) {
  for (const [dx, dy, c] of [[-14, 2, 0xfff27a], [-8, 6, 0xff8fb1], [10, -4, 0xffffff], [16, 2, 0xfff27a]] as const) g.circle(cx + dx, cy + dy, 2.6).fill({ color: c });
}
function stones(g: Graphics, cx: number, cy: number, l: number, r: number) {
  g.poly([cx - 16, cy + 4, cx - 12, cy - 2, cx - 6, cy + 1, cx - 8, cy + 6]).fill({ color: l });
  g.poly([cx - 12, cy - 2, cx - 6, cy + 1, cx - 8, cy + 6]).fill({ color: r });
}
function fruitBush(g: Graphics, cx: number, cy: number, leaf: number, fruit: number) {
  shadow(g, cx + 14, cy + 6, 9, 3);
  g.circle(cx + 12, cy + 1, 7).fill({ color: leaf });
  g.circle(cx + 17, cy + 3, 5).fill({ color: shade(leaf, 0.82) });
  g.circle(cx + 8, cy + 4, 4).fill({ color: shade(leaf, 1.15) });
  for (const [dx, dy] of [[10, -1], [15, 2], [12, 4], [7, 2]]) g.circle(cx + dx, cy + dy, 1.8).fill({ color: fruit });
}
function deer(g: Graphics, x: number, y: number) {
  shadow(g, x + 2, y + 4, 8, 2.5);
  g.rect(x - 6, y - 2, 1.6, 6).fill({ color: 0x8b5a2b });
  g.rect(x + 3, y - 2, 1.6, 6).fill({ color: 0x6b4423 });
  g.roundRect(x - 7, y - 8, 13, 7, 3).fill({ color: 0xc08552 });
  g.poly([x + 4, y - 7, x + 9, y - 14, x + 11, y - 12, x + 7, y - 5]).fill({ color: 0xa86f40 });
  g.moveTo(x + 9, y - 14).lineTo(x + 7, y - 19).moveTo(x + 10, y - 14).lineTo(x + 13, y - 18).stroke({ width: 1.2, color: 0x6b4423 });
}
function goat(g: Graphics, x: number, y: number) {
  shadow(g, x + 2, y + 4, 8, 2.5);
  g.rect(x - 6, y - 2, 1.6, 6).fill({ color: 0x6b6560 });
  g.rect(x + 3, y - 2, 1.6, 6).fill({ color: 0x4f4a45 });
  g.roundRect(x - 7, y - 8, 13, 7, 3).fill({ color: 0xf2efe9 });
  g.poly([x + 4, y - 7, x + 10, y - 12, x + 11, y - 9, x + 7, y - 4]).fill({ color: 0xdcd6cc });
  g.moveTo(x + 9, y - 12).quadraticCurveTo(x + 6, y - 17, x + 4, y - 13).stroke({ width: 1.4, color: 0x8f8a85 });
}

const iconCache = new Map<string, Texture>();
/** Carga (una vez) la textura de un icono SVG para usarla en el mapa. */
export async function loadIconTexture(name: string, px = 96): Promise<Texture> {
  const hit = iconCache.get(name);
  if (hit) return hit;
  const img = new Image();
  img.src = iconDataUrl(name, px);
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  cv.getContext('2d')!.drawImage(img, 0, 0, px, px);
  const tex = Texture.from(cv);
  iconCache.set(name, tex);
  return tex;
}
/** Textura ya cargada (o vacía si aún no lo está). */
export const iconTexture = (name: string): Texture => iconCache.get(name) ?? Texture.EMPTY;
