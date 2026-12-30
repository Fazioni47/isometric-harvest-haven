/**
 * Chão emendado (autotile), 30/12/2026: caminho de terra e piso de pedra deixam de ser uma figura
 * por quadrado. O jogo pinta uma textura contínua (sem emendas entre quadrados vizinhos) e só onde
 * o caminho acaba a grama "morde" a borda, com uma linha ondulada. É a ideia do Rule Tile da Unity:
 * a borda de cada quadrado depende dos vizinhos.
 */
import { tileTop } from "./iso";
import type { FarmObject, ObjKind } from "./logic";

export type FloorKind = "caminho_terra" | "piso_pedra";

export const FLOOR_STYLE: Record<
  FloorKind,
  { texture: string; edge: string; edgeAlpha: number; edgeWidth: number; depth: number }
> = {
  caminho_terra: {
    texture: "/sitio-arte/v2/chao/terra.webp",
    edge: "#5a3e1c",
    edgeAlpha: 0.42,
    edgeWidth: 2.4,
    depth: 4.5,
  },
  piso_pedra: {
    texture: "/sitio-arte/v2/chao/pedra.webp",
    edge: "#3f3a2a",
    edgeAlpha: 0.5,
    edgeWidth: 2.2,
    depth: 3.2,
  },
};

/** Lado da textura em pontos no "chão visto de cima" e quantos quadrados ela cobre. */
export const FLOOR_TEX_PX = 384;
export const FLOOR_TEX_TILES = 3;

export const isFloor = (kind: ObjKind): kind is FloorKind => kind in FLOOR_STYLE;

type Pt = { x: number; y: number };

/** Ondulação contínua no mundo: o mesmo ponto dá sempre o mesmo valor, nos dois quadrados. */
export function wobble(x: number, y: number): number {
  return (
    0.5 * Math.sin(x * 0.21 + y * 0.13) +
    0.3 * Math.sin(x * 0.47 - y * 0.31 + 1.7) +
    0.2 * Math.sin(x * 0.93 + y * 0.71 + 4.1)
  );
}

/** Lados do losango (col,row): vértices em ordem e o vizinho do outro lado. */
const SIDES: { a: [number, number]; b: [number, number]; n: [number, number] }[] = [
  { a: [0, 0], b: [1, 0], n: [0, -1] }, // cima -> direita: vizinho (col, row-1)
  { a: [1, 0], b: [1, 1], n: [1, 0] }, // direita -> baixo: vizinho (col+1, row)
  { a: [1, 1], b: [0, 1], n: [0, 1] }, // baixo -> esquerda: vizinho (col, row+1)
  { a: [0, 1], b: [0, 0], n: [-1, 0] }, // esquerda -> cima: vizinho (col-1, row)
];

export interface FloorShapes {
  /** Quadrados de cada tipo (a textura vai por baixo de todos). */
  tiles: { kind: FloorKind; col: number; row: number }[];
  /** Faixas onduladas onde a grama come a borda (ficam de fora da textura). */
  bites: { kind: FloorKind; pts: Pt[] }[];
  /** Linha ondulada da borda (sombra da grama no caminho). */
  lines: { kind: FloorKind; pts: Pt[] }[];
  /** Cantos arredondados (círculos tirados da textura). */
  corners: { kind: FloorKind; x: number; y: number; r: number }[];
  /** Capim na beirada. */
  tufts: { x: number; y: number; dx: number; dy: number; s: number }[];
}

const SAMPLES = 10;

export function floorShapes(objects: FarmObject[]): FloorShapes {
  const at = new Map<string, FloorKind>();
  for (const o of objects) if (isFloor(o.kind)) at.set(`${o.col},${o.row}`, o.kind);
  const kindAt = (c: number, r: number) => at.get(`${c},${r}`);
  const out: FloorShapes = { tiles: [], bites: [], lines: [], corners: [], tufts: [] };
  const seenCorner = new Set<string>();
  for (const [key, kind] of at) {
    const [col, row] = key.split(",").map(Number) as [number, number];
    out.tiles.push({ kind, col, row });
    const depth = FLOOR_STYLE[kind].depth;
    const center = tileTop(col + 0.5, row + 0.5);
    for (const s of SIDES) {
      if (kindAt(col + s.n[0], row + s.n[1]) === kind) continue;
      const A = tileTop(col + s.a[0], row + s.a[1]);
      const B = tileTop(col + s.b[0], row + s.b[1]);
      // Para dentro do quadrado, perpendicular ao lado.
      let nx = -(B.y - A.y);
      let ny = B.x - A.x;
      const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      if (nx * (center.x - mid.x) + ny * (center.y - mid.y) < 0) {
        nx = -nx;
        ny = -ny;
      }
      const len = Math.hypot(nx, ny);
      nx /= len;
      ny /= len;
      const outer: Pt[] = [];
      const inner: Pt[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const t = i / SAMPLES;
        const p = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
        const d = depth * (1 + 0.45 * wobble(p.x, p.y));
        outer.push({ x: p.x - nx * 1.5, y: p.y - ny * 1.5 });
        inner.push({ x: p.x + nx * d, y: p.y + ny * d });
      }
      out.bites.push({ kind, pts: [...outer, ...inner.reverse()] });
      out.lines.push({ kind, pts: [...inner].reverse() });
      // Capim que avança um pouco sobre a beirada, em pontos fixos.
      for (const t of [0.2, 0.55, 0.85]) {
        const p = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
        const w = wobble(p.x * 1.7, p.y * 1.3);
        if (w < -0.1) continue;
        const d = depth * (1 + 0.45 * wobble(p.x, p.y));
        out.tufts.push({ x: p.x + nx * d, y: p.y + ny * d, dx: nx, dy: ny, s: w });
      }
    }
    // Cantos: onde a borda vira (1 ou 3 vizinhos do mesmo tipo em volta do vértice) ou onde só
    // as pontas se tocam, um círculo arredonda o recorte.
    for (const [vc, vr] of [
      [col, row],
      [col + 1, row],
      [col + 1, row + 1],
      [col, row + 1],
    ] as const) {
      const ck = `${kind}:${vc},${vr}`;
      if (seenCorner.has(ck)) continue;
      seenCorner.add(ck);
      const around = [
        kindAt(vc - 1, vr - 1),
        kindAt(vc, vr - 1),
        kindAt(vc - 1, vr),
        kindAt(vc, vr),
      ].map((k) => k === kind);
      const n = around.filter(Boolean).length;
      const diagonal = n === 2 && around[0] === around[3];
      if (n === 1 || n === 3 || diagonal) {
        const p = tileTop(vc, vr);
        out.corners.push({ kind, x: p.x, y: p.y, r: depth * 1.5 });
      }
    }
  }
  return out;
}
