import { describe, expect, it } from "vitest";
import { floorShapes, wobble } from "@/game/floors";
import { tileTop } from "@/game/iso";
import type { FarmObject } from "@/game/logic";

const tile = (kind: FarmObject["kind"], col: number, row: number): FarmObject =>
  ({ id: `${kind}-${col}-${row}`, kind, col, row, flip: false }) as FarmObject;

describe("chão emendado (caminhos e pisos)", () => {
  it("um quadrado sozinho tem borda de grama nos 4 lados e 4 cantos redondos", () => {
    const s = floorShapes([tile("caminho_terra", 2, 2)]);
    expect(s.tiles).toHaveLength(1);
    expect(s.bites).toHaveLength(4);
    expect(s.corners).toHaveLength(4);
  });

  it("dois vizinhos do mesmo tipo não têm borda entre eles", () => {
    const s = floorShapes([tile("caminho_terra", 2, 2), tile("caminho_terra", 3, 2)]);
    // 8 lados no total, 2 encostados: 6 bordas.
    expect(s.bites).toHaveLength(6);
  });

  it("terra encostada em pedra ganha borda dos dois lados", () => {
    const s = floorShapes([tile("caminho_terra", 2, 2), tile("piso_pedra", 3, 2)]);
    expect(s.bites).toHaveLength(8);
  });

  it("ignora o que não é chão", () => {
    const s = floorShapes([tile("plot", 1, 1), tile("vaca", 4, 4)]);
    expect(s.tiles).toHaveLength(0);
  });

  it("a ondulação é a mesma no mesmo ponto (os dois quadrados emendam)", () => {
    expect(wobble(120.5, 300)).toBe(wobble(120.5, 300));
    expect(Math.abs(wobble(10, 20))).toBeLessThanOrEqual(1);
  });

  it("canto de dentro de um L é arredondado", () => {
    const s = floorShapes([
      tile("caminho_terra", 0, 0),
      tile("caminho_terra", 1, 0),
      tile("caminho_terra", 0, 1),
    ]);
    // Vértice (1,1) tem 3 dos 4 quadrados em volta.
    const v = tileTop(1, 1);
    expect(s.corners.some((c) => c.x === v.x && c.y === v.y)).toBe(true);
  });
});
