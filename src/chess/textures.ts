// Texturas procedurales para las casillas (canvas + ruido): veta de madera con nudos, mármol,
// roca, arena, agua, lava, nebulosas… Cada color tiene varias variantes para que ninguna casilla
// se repita. Se generan una vez y se guardan en memoria.
import type { Pattern } from '../progression/cosmetics';

type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: RGB, f: number): RGB => [a[0] * f, a[1] * f, a[2] * f];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Ruido de valor 2D con semilla (suave) y fbm. */
function makeNoise(seed: number) {
  const perm = new Uint8Array(512);
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const vals = Float32Array.from({ length: 256 }, () => rnd());
  const at = (x: number, y: number) => vals[perm[(x & 255) + perm[y & 255]]];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const a = at(xi, yi);
    const b = at(xi + 1, yi);
    const c = at(xi, yi + 1);
    const d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, oct = 4) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < oct; i++) {
      sum += noise(x * f, y * f) * amp;
      f *= 2;
      amp *= 0.5;
    }
    return sum / (1 - 0.5 ** oct);
  };
  return { noise, fbm, rnd };
}

const cache = new Map<string, string>();

/** Textura (data URL) de una casilla. */
export function squareTexture(pattern: Pattern, color: string, dark: boolean, variant: number, size = 160): string {
  const key = `${pattern}|${color}|${dark}|${variant}|${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const base = hex(color);
  const { fbm, noise, rnd } = makeNoise(1000 + variant * 7919 + (dark ? 131 : 0) + pattern.length * 17);
  const k = 160 / size; // las escalas están pensadas para 160 px
  // Nudo de la madera (solo en algunas casillas)
  const knot = variant % 3 === 1 ? { x: size * (0.25 + rnd() * 0.5), y: size * (0.25 + rnd() * 0.5) } : null;
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = px * k;
      const y = py * k;
      let c: RGB = base;
      switch (pattern) {
        case 'facets': {
          // Casilla facetada: rejilla 2×2, cada celda partida en dos triángulos con su propio tono
          const cx = Math.min(1, Math.floor((px / size) * 2));
          const cy = Math.min(1, Math.floor((py / size) * 2));
          const fx = (px / size) * 2 - cx;
          const fy = (py / size) * 2 - cy;
          const flip = ((cx * 3 + cy * 5 + variant) & 1) === 1;
          const tri = flip ? (fx + fy < 1 ? 0 : 1) : fx > fy ? 0 : 1;
          const h = ((cx * 7 + cy * 13 + tri * 5 + variant * 11) * 2654435761) >>> 0;
          const r = (h % 1000) / 1000;
          // Más luz en las caras de arriba-izquierda
          const lit = tri === 0 ? (flip ? 0.06 : 0.02) : flip ? -0.05 : -0.02;
          c = mul(base, 0.95 + r * 0.1 + lit - (cx + cy) * 0.015);
          break;
        }
        case 'grain': {
          // Veta: líneas casi paralelas deformadas por ruido, más fibras finas
          let ny = y + fbm(x * 0.012, y * 0.05) * 38;
          if (knot) {
            const dx = px - knot.x;
            const dy = (py - knot.y) * 1.6;
            const d = Math.hypot(dx, dy);
            ny += 40 * Math.exp(-d / (size * 0.12));
          }
          const ring = 0.5 + 0.5 * Math.sin(ny * 0.42 + fbm(x * 0.03, y * 0.03) * 4);
          const fiber = noise(x * 0.9, y * 0.06);
          c = mix(mul(base, 1.08), mul(base, dark ? 0.72 : 0.82), ring * 0.75 + fiber * 0.25);
          break;
        }
        case 'veins': {
          const t = fbm(x * 0.009, y * 0.009, 5);
          const v = Math.abs(Math.sin(x * 0.014 + y * 0.01 + t * 6));
          const vein = Math.pow(1 - v, 7) * 0.8 + Math.pow(1 - Math.abs(Math.sin(x * 0.03 - y * 0.02 + t * 11)), 14) * 0.4;
          const cloud = (fbm(x * 0.01 + 50, y * 0.01) - 0.5) * 0.12;
          c = mul(base, 1 + cloud);
          c = mix(c, dark ? [235, 238, 245] : [110, 118, 135], vein * (dark ? 0.55 : 0.5));
          break;
        }
        case 'cracks': {
          const m = fbm(x * 0.03, y * 0.03);
          const r = 1 - Math.abs(noise(x * 0.05, y * 0.05) * 2 - 1);
          c = mul(base, 0.9 + m * 0.2 - Math.pow(r, 18) * 0.25);
          if (noise(x * 0.8, y * 0.8) > 0.93) c = mul(c, 0.85);
          break;
        }
        case 'dunes': {
          const w = Math.sin(y * 0.22 + fbm(x * 0.02, y * 0.02) * 6 + x * 0.03);
          c = mul(base, 0.97 + w * 0.05 + (noise(x * 1.2, y * 1.2) - 0.5) * 0.08);
          break;
        }
        case 'waves': {
          const r = 1 - Math.abs(fbm(x * 0.025, y * 0.025) * 2 - 1);
          c = mix(mul(base, 0.96), [255, 255, 255], Math.pow(r, 6) * 0.45);
          break;
        }
        case 'snow': {
          c = mul(base, 0.97 + (fbm(x * 0.02, y * 0.02) - 0.5) * 0.08);
          if (noise(x * 1.5, y * 1.5) > 0.965) c = [255, 255, 255];
          break;
        }
        case 'grass':
        case 'leaves': {
          const m = fbm(x * 0.025, y * 0.025);
          const blade = noise(x * 0.35, y * 1.4);
          c = mul(base, 0.9 + m * 0.18 + (blade - 0.5) * 0.1);
          break;
        }
        case 'lava': {
          const m = fbm(x * 0.03, y * 0.03);
          c = mul(base, 0.85 + m * 0.3);
          if (dark) {
            const r = 1 - Math.abs(fbm(x * 0.018 + 9, y * 0.018, 5) * 2 - 1);
            const glow = clamp01((Math.pow(r, 22) - 0.2) * 2.4);
            c = mix(c, glow > 0.75 ? [255, 190, 90] : [240, 90, 25], glow * 0.85);
          } else if (noise(x * 0.6, y * 0.6) > 0.94) c = mix(c, [255, 140, 60], 0.6);
          break;
        }
        case 'stars': {
          const n1 = fbm(x * 0.015, y * 0.015, 5);
          const n2 = fbm(x * 0.02 + 30, y * 0.02, 4);
          c = mix(base, dark ? [120, 60, 170] : [90, 120, 220], clamp01(n1 - 0.45) * 1.6);
          c = mix(c, [220, 90, 160], clamp01(n2 - 0.6) * 1.2);
          const st = noise(x * 2.1, y * 2.1);
          if (st > 0.975) c = mix(c, [255, 255, 255], (st - 0.975) * 40);
          break;
        }
        case 'sprinkles': {
          c = mul(base, 0.98 + (fbm(x * 0.02, y * 0.02) - 0.5) * 0.06 + (1 - py / size) * 0.04);
          break;
        }
        case 'lattice': {
          if (dark) c = mul(base, 0.85 + fbm(x * 0.05, y * 0.05) * 0.25 + noise(x * 1.5, y * 1.5) * 0.05);
          else {
            // Oro cepillado con un reflejo diagonal
            const sheen = Math.pow(Math.max(0, Math.sin((px + py) / size * Math.PI)), 3);
            c = mul(base, 0.88 + sheen * 0.22 + (noise(x * 0.08, y * 2) - 0.5) * 0.08);
          }
          break;
        }
      }
      // Luz suave: más clara arriba a la izquierda
      const light = 1.04 - ((px + py) / (2 * size)) * 0.08;
      const o = (py * size + px) * 4;
      img.data[o] = Math.min(255, c[0] * light);
      img.data[o + 1] = Math.min(255, c[1] * light);
      img.data[o + 2] = Math.min(255, c[2] * light);
      img.data[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/** Patrones que mantienen además su dibujo vectorial encima de la textura. */
export const KEEP_OVERLAY: Partial<Record<Pattern, true>> = { grass: true, leaves: true, snow: true, sprinkles: true, lattice: true };
