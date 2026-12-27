import { GRID_SIZE } from "./data";

export const GRID = GRID_SIZE;
export const TILE_W = 96;
export const TILE_H = 48;
export const HW = TILE_W / 2;
export const HH = TILE_H / 2;
export const ORIGIN_X = GRID * HW + 60;
export const ORIGIN_Y = 190;
export const WORLD_W = GRID * TILE_W + 120;
export const WORLD_H = GRID * TILE_H + ORIGIN_Y + 80;
export const MAP_CENTER = { x: ORIGIN_X, y: ORIGIN_Y + (GRID * TILE_H) / 2 };
/** Centro do terreno atual (ele cresce a partir do canto de cima). */
export const farmCenter = (size: number) => ({ x: ORIGIN_X, y: ORIGIN_Y + (size * TILE_H) / 2 });

/** Ponta de cima do losango (col, row), em coordenadas do mundo. */
export function tileTop(col: number, row: number): { x: number; y: number } {
  return { x: ORIGIN_X + (col - row) * HW, y: ORIGIN_Y + (col + row) * HH };
}

export function diamondPoints(col: number, row: number, w = 1, h = 1, inset = 0): string {
  const t = tileTop(col, row);
  const r = tileTop(col + w, row);
  const b = tileTop(col + w, row + h);
  const l = tileTop(col, row + h);
  return [
    `${t.x},${t.y + inset}`,
    `${r.x - inset * 2},${r.y}`,
    `${b.x},${b.y - inset}`,
    `${l.x + inset * 2},${l.y}`,
  ].join(" ");
}

export function worldToTile(wx: number, wy: number): { col: number; row: number } {
  const a = (wx - ORIGIN_X) / HW;
  const b = (wy - ORIGIN_Y) / HH;
  return { col: Math.floor((a + b) / 2), row: Math.floor((b - a) / 2) };
}

export const inBounds = (col: number, row: number, size = GRID) =>
  col >= 0 && row >= 0 && col < size && row < size;
