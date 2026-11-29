// Proyección isométrica 2:1 (tiles en rombo).
export const TILE_W = 96;
export const TILE_H = 48;
export const TILE_DEPTH = 14;

export function toScreen(x: number, y: number): { x: number; y: number } {
  return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
}

/** Inversa: coordenadas del mundo (px) → casilla. */
export function fromScreen(sx: number, sy: number): { x: number; y: number } {
  const a = sx / (TILE_W / 2);
  const b = sy / (TILE_H / 2);
  return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) };
}

export function diamond(cx: number, cy: number, w = TILE_W, h = TILE_H): number[] {
  return [cx, cy - h / 2, cx + w / 2, cy, cx, cy + h / 2, cx - w / 2, cy];
}
