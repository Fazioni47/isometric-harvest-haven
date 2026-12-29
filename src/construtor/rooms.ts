import { dentro, indice } from "./grid";
import { arestaEntre, arestaH, arestaV } from "./walls";
import type { ArestaId, Grade, Zona } from "./types";

export interface Comodo {
  id: number;
  celulas: number[];
  /** Fechado: nenhuma célula do cômodo chega à borda da grade sem cruzar parede. */
  fechado: boolean;
  zona: Zona;
}

/**
 * Detecção de cômodos: espalha de célula em célula sem cruzar paredes.
 * Um grupo que encosta na borda sem parede no limite do terreno é área externa.
 * Entre os cômodos fechados, o maior é o Salão Principal e os outros são Câmara Fria.
 */
export function detectarComodos(g: Grade, paredes: Iterable<ArestaId>): Comodo[] {
  const P = new Set(paredes);
  const grupo = new Int32Array(g.largura * g.altura).fill(-1);
  const comodos: Comodo[] = [];
  for (let y0 = 0; y0 < g.altura; y0++)
    for (let x0 = 0; x0 < g.largura; x0++) {
      if (grupo[indice(g, x0, y0)] !== -1) continue;
      const id = comodos.length;
      const fila: [number, number][] = [[x0, y0]];
      grupo[indice(g, x0, y0)] = id;
      const celulas: number[] = [];
      let fechado = true;
      while (fila.length) {
        const [x, y] = fila.pop()!;
        celulas.push(indice(g, x, y));
        // borda do terreno sem parede: o grupo vaza para fora
        if (x === 0 && !P.has(arestaV(0, y))) fechado = false;
        if (y === 0 && !P.has(arestaH(x, 0))) fechado = false;
        if (x === g.largura - 1 && !P.has(arestaV(g.largura, y))) fechado = false;
        if (y === g.altura - 1 && !P.has(arestaH(x, g.altura))) fechado = false;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const nx = x + dx,
            ny = y + dy;
          if (!dentro(g, nx, ny) || grupo[indice(g, nx, ny)] !== -1) continue;
          if (P.has(arestaEntre(x, y, nx, ny))) continue;
          grupo[indice(g, nx, ny)] = id;
          fila.push([nx, ny]);
        }
      }
      comodos.push({ id, celulas, fechado, zona: "externo" });
    }
  const fechados = comodos
    .filter((c) => c.fechado)
    .sort((a, b) => b.celulas.length - a.celulas.length);
  fechados.forEach((c, i) => (c.zona = i === 0 ? "salao" : "camara_fria"));
  return comodos;
}

/** Grade com a zona de cada célula atualizada pelos cômodos. */
export function aplicarZonas(g: Grade, paredes: Iterable<ArestaId>): Grade {
  const celulas = g.celulas.map((c) => ({ ...c, zona: "externo" as Zona }));
  for (const c of detectarComodos(g, paredes)) for (const i of c.celulas) celulas[i]!.zona = c.zona;
  return { ...g, celulas };
}

export const NOME_ZONA: Record<Zona, string> = {
  externo: "Área externa",
  salao: "Salão principal",
  camara_fria: "Câmara fria",
};
