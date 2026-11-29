// Arte low-poly procedural (colores planos y sombras simples) para el mapa.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { diamond, TILE_DEPTH, TILE_H, TILE_W } from './iso';
import type { Terrain } from '../world/mapgen';
import { pieceSvg, type PieceType } from '../assets/pieces';

export function shade(color: number, f: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * f));
  const b = Math.min(255, Math.round((color & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const TOP: Record<Terrain, number> = { grass: 0x95dc5e, forest: 0x7cc64e, mountain: 0xa7d36c, water: 0x3aa7e0 };

export function drawTile(t: Terrain, cx: number, cy: number, variant: number, shallow = false): Graphics {
  const g = new Graphics();
  if (t === 'water') {
    g.poly(diamond(cx, cy + 6)).fill({ color: shallow ? shade(0x6fd6f5, 0.97 + variant * 0.06) : shade(0x2f92d6, 0.95 + variant * 0.1) });
    return g;
  }
  const top = shade(TOP[t], 0.94 + variant * 0.12);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  // Caras laterales (tierra)
  g.poly([cx - hw, cy, cx, cy + hh, cx, cy + hh + TILE_DEPTH, cx - hw, cy + TILE_DEPTH]).fill({ color: 0xb7834f });
  g.poly([cx, cy + hh, cx + hw, cy, cx + hw, cy + TILE_DEPTH, cx, cy + hh + TILE_DEPTH]).fill({ color: 0x8f6237 });
  g.poly([cx - hw, cy, cx, cy + hh, cx, cy + hh + 4, cx - hw, cy + 4]).fill({ color: shade(top, 0.75) });
  g.poly([cx, cy + hh, cx + hw, cy, cx + hw, cy + 4, cx, cy + hh + 4]).fill({ color: shade(top, 0.62) });
  g.poly(diamond(cx, cy)).fill({ color: top });
  return g;
}

/** Olitas animadas sobre el agua. */
export function drawWaves(cx: number, cy: number): Graphics {
  const g = new Graphics();
  g.moveTo(cx - 18, cy + 4).quadraticCurveTo(cx - 10, cy - 2, cx - 2, cy + 4).stroke({ width: 2, color: 0xffffff, alpha: 0.7 });
  g.moveTo(cx + 4, cy + 12).quadraticCurveTo(cx + 12, cy + 6, cx + 20, cy + 12).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
  return g;
}

export function drawTree(g: Graphics, x: number, y: number, s = 1) {
  g.rect(x - 2 * s, y - 6 * s, 4 * s, 8 * s).fill({ color: 0x7b4f2c });
  g.poly([x, y - 34 * s, x - 12 * s, y - 4 * s, x, y - 4 * s]).fill({ color: 0x2f855a });
  g.poly([x, y - 34 * s, x + 12 * s, y - 4 * s, x, y - 4 * s]).fill({ color: 0x276749 });
  g.poly([x, y - 40 * s, x - 9 * s, y - 18 * s, x, y - 18 * s]).fill({ color: 0x38a169 });
  g.poly([x, y - 40 * s, x + 9 * s, y - 18 * s, x, y - 18 * s]).fill({ color: 0x2f855a });
}

export function drawForest(cx: number, cy: number): Graphics {
  const g = new Graphics();
  drawTree(g, cx - 18, cy - 2, 0.9);
  drawTree(g, cx + 16, cy - 4, 1);
  drawTree(g, cx - 2, cy + 10, 1.1);
  return g;
}

export function drawMountain(cx: number, cy: number): Graphics {
  const g = new Graphics();
  g.poly([cx - 6, cy - 52, cx - 36, cy + 10, cx - 6, cy + 14]).fill({ color: 0x9aa5b1 });
  g.poly([cx - 6, cy - 52, cx + 30, cy + 8, cx - 6, cy + 14]).fill({ color: 0x718096 });
  g.poly([cx - 6, cy - 52, cx - 16, cy - 32, cx - 6, cy - 28]).fill({ color: 0xffffff });
  g.poly([cx - 6, cy - 52, cx + 6, cy - 32, cx - 6, cy - 28]).fill({ color: 0xe2e8f0 });
  g.poly([cx + 18, cy - 26, cx + 4, cy + 6, cx + 18, cy + 10]).fill({ color: 0xa0aec0 });
  g.poly([cx + 18, cy - 26, cx + 38, cy + 4, cx + 18, cy + 10]).fill({ color: 0x8795a8 });
  return g;
}

/** Casita isométrica (cubo + tejado). */
function house(g: Graphics, x: number, y: number, roof: number, s = 1) {
  const w = 12 * s;
  const h = 6 * s;
  const H = 12 * s;
  g.poly([x - w, y - H, x, y - H + h, x, y + h, x - w, y]).fill({ color: 0xf7efe0 });
  g.poly([x, y - H + h, x + w, y - H, x + w, y, x, y + h]).fill({ color: 0xd9c8a9 });
  g.poly([x - w - 2, y - H, x, y - H - 12 * s, x, y - H + h + 2]).fill({ color: roof });
  g.poly([x, y - H - 12 * s, x + w + 2, y - H, x, y - H + h + 2]).fill({ color: shade(roof, 0.75) });
  g.rect(x - w / 2 - 1, y - 6 * s, 3 * s, 5 * s).fill({ color: 0x5a3e2b });
}

function flag(g: Graphics, x: number, y: number, color: number, h = 26) {
  g.rect(x - 1, y - h, 2, h).fill({ color: 0x4a3426 });
  g.poly([x + 1, y - h, x + 16, y - h + 5, x + 1, y - h + 10]).fill({ color });
}

export function drawCity(cx: number, cy: number, level: number, color: number, capital: boolean, neutral: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  const roof = neutral ? 0xa0785a : color;
  if (!neutral) {
    // Base de ciudad: plaza de piedra con el color de la tribu
    g.poly(diamond(cx, cy, TILE_W * 0.86, TILE_H * 0.86)).fill({ color: 0xe9e2cf });
    g.poly(diamond(cx, cy, TILE_W * 0.86, TILE_H * 0.86)).stroke({ width: 3, color, alpha: 0.9 });
  }
  const spots: [number, number][] = [
    [-16, -2],
    [14, -6],
    [-2, 10],
    [20, 8],
    [-24, 8],
    [0, -12],
  ];
  const n = neutral ? 2 : Math.min(spots.length, level + 1);
  const order = spots.slice(0, n).sort((a, b) => a[1] - b[1]);
  for (const [dx, dy] of order) house(g, cx + dx, cy + dy, roof, neutral ? 0.85 : 1);
  if (capital) {
    // Torre de la capital
    const x = cx + 2;
    const y = cy - 2;
    g.poly([x - 12, y - 40, x, y - 34, x, y + 4, x - 12, y - 2]).fill({ color: 0xcbd5e0 });
    g.poly([x, y - 34, x + 12, y - 40, x + 12, y - 2, x, y + 4]).fill({ color: 0xa0aec0 });
    for (let i = 0; i < 3; i++) g.rect(x - 12 + i * 9, y - 46, 5, 7).fill({ color: 0xe2e8f0 });
    flag(g, x, y - 46, color, 22);
  } else if (!neutral) flag(g, cx + 30, cy - 4, color);
  if (level >= 5 && !neutral) {
    // Monumento dorado
    g.poly([cx - 34, cy - 4, cx - 30, cy - 30, cx - 26, cy - 4]).fill({ color: 0xf6e05e });
  }
  return c;
}

export function drawRuin(cx: number, cy: number): Graphics {
  const g = new Graphics();
  const pillar = (x: number, y: number, h: number) => {
    g.rect(x - 4, y - h, 4, h).fill({ color: 0xcbd5e0 });
    g.rect(x, y - h, 4, h).fill({ color: 0xa0aec0 });
  };
  g.poly(diamond(cx, cy, 60, 30)).fill({ color: 0xbfb6a0 });
  pillar(cx - 16, cy, 24);
  pillar(cx + 2, cy - 6, 14);
  pillar(cx + 16, cy + 2, 30);
  g.rect(cx - 22, cy - 30, 44, 6).fill({ color: 0xe2e8f0 });
  g.circle(cx + 4, cy + 8, 5).fill({ color: 0xf6e05e });
  return g;
}

export function drawTower(cx: number, cy: number): Graphics {
  const g = new Graphics();
  g.poly([cx - 10, cy - 54, cx, cy - 50, cx, cy + 6, cx - 10, cy]).fill({ color: 0xe9d8fd });
  g.poly([cx, cy - 50, cx + 10, cy - 54, cx + 10, cy, cx, cy + 6]).fill({ color: 0xb794f4 });
  g.poly([cx - 13, cy - 54, cx, cy - 78, cx, cy - 48]).fill({ color: 0x6b46c1 });
  g.poly([cx, cy - 78, cx + 13, cy - 54, cx, cy - 48]).fill({ color: 0x553c9a });
  g.circle(cx, cy - 82, 4).fill({ color: 0xf6e05e });
  g.rect(cx - 3, cy - 30, 4, 7).fill({ color: 0x322659 });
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
  const key = type + flagColor;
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

/** Detalles pequeños: flores, arbustos, piedras (tierra) y peces (agua). */
export function drawDecoration(g: Graphics, kind: number, cx: number, cy: number) {
  switch (kind) {
    case 0: // flores
      for (const [dx, dy, c] of [[-14, 2, 0xfff27a], [-8, 6, 0xff8fb1], [10, -4, 0xffffff], [16, 2, 0xfff27a]] as const) {
        g.circle(cx + dx, cy + dy, 2.6).fill({ color: c });
      }
      break;
    case 1: // arbusto
      g.circle(cx + 12, cy + 2, 7).fill({ color: 0x5fae3c });
      g.circle(cx + 17, cy + 4, 5).fill({ color: 0x4e9a30 });
      g.circle(cx + 8, cy + 5, 4).fill({ color: 0x6fbe48 });
      break;
    case 2: // piedras
      g.poly([cx - 16, cy + 4, cx - 12, cy - 2, cx - 6, cy + 1, cx - 8, cy + 6]).fill({ color: 0xbfc6cf });
      g.poly([cx - 12, cy - 2, cx - 6, cy + 1, cx - 8, cy + 6]).fill({ color: 0x98a1ad });
      break;
    case 3: // pez
      g.ellipse(cx - 6, cy + 4, 7, 3.2).fill({ color: 0xffffff, alpha: 0.75 });
      g.poly([cx + 1, cy + 4, cx + 6, cy, cx + 6, cy + 8]).fill({ color: 0xffffff, alpha: 0.75 });
      break;
  }
}
