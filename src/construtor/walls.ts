import type { ArestaId, Grade } from "./types";

// Paredes ficam nas arestas entre as células, nunca dentro delas.
export const arestaH = (x: number, y: number): ArestaId => `h:${x},${y}`;
export const arestaV = (x: number, y: number): ArestaId => `v:${x},${y}`;

export interface ArestaLida {
  tipo: "h" | "v";
  x: number;
  y: number;
}

export function lerAresta(id: ArestaId): ArestaLida {
  const [tipo, resto] = id.split(":") as ["h" | "v", string];
  const [x, y] = resto.split(",").map(Number) as [number, number];
  return { tipo, x, y };
}

/** Aresta entre duas células vizinhas (4 direções). */
export function arestaEntre(ax: number, ay: number, bx: number, by: number): ArestaId {
  if (ax !== bx && ay !== by) throw new Error("Células não são vizinhas");
  if (ay === by) return arestaV(Math.max(ax, bx), ay);
  return arestaH(ax, Math.max(ay, by));
}

/** A aresta existe na grade (inclui as da borda)? */
export function arestaValida(g: Grade, id: ArestaId): boolean {
  const { tipo, x, y } = lerAresta(id);
  if (tipo === "h") return x >= 0 && x < g.largura && y >= 0 && y <= g.altura;
  return x >= 0 && x <= g.largura && y >= 0 && y < g.altura;
}

/**
 * Arestas de um traço reto entre dois cantos da grade (pontos de 0 a largura/altura).
 * O traço fica no eixo que mais andou, como arrastar uma régua.
 */
export function arestasDoTraco(a: [number, number], b: [number, number]): ArestaId[] {
  const [ax, ay] = a;
  const [bx, by] = b;
  const out: ArestaId[] = [];
  if (Math.abs(bx - ax) >= Math.abs(by - ay)) {
    for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x++) out.push(arestaH(x, ay));
  } else {
    for (let y = Math.min(ay, by); y < Math.max(ay, by); y++) out.push(arestaV(ax, y));
  }
  return out;
}

/** Ponto final do traço, preso no eixo dominante (para o desenho do traço). */
export function fimDoTraco(a: [number, number], b: [number, number]): [number, number] {
  return Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? [b[0], a[1]] : [a[0], b[1]];
}

export const temParede = (paredes: Set<ArestaId>, id: ArestaId) => paredes.has(id);
