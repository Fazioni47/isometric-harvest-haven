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

describe("lagoa e canteiros emendados", () => {
  it("lagoa ao lado de ponte não faz margem desse lado e ganha água por baixo da ponte", () => {
    const s = floorShapes([tile("lagoa", 2, 2), tile("ponte", 3, 2)]);
    expect(s.tiles.map((t) => `${t.kind}${t.col}`).sort()).toEqual(["lagoa2", "lagoa3"]);
    // Só a lagoa faz margem (a figura da ponte cobre o quadrado dela): 3 lados.
    expect(s.bites).toHaveLength(3);
    expect(s.pads.length).toBeGreaterThan(0);
  });

  it("ponte longe da água continua só com a figura", () => {
    const s = floorShapes([tile("ponte", 5, 5)]);
    expect(s.tiles).toHaveLength(0);
  });

  it("canteiros vizinhos sabem de que lado têm outro canteiro", async () => {
    const { plotJoins } = await import("@/game/worldLook");
    const j = plotJoins([tile("plot", 2, 2), tile("plot", 3, 2), tile("plot", 2, 3)]);
    expect(j.get("plot-2-2")).toEqual([false, true, true, false]);
    expect(j.get("plot-3-2")).toEqual([false, false, false, true]);
  });
});

describe("chão em imagens pequenas (iPhone)", () => {
  it("um quadrado por imagem, sem nada do tamanho do mundo", async () => {
    const { floorPieces } = await import("@/game/floorPaint");
    const objs = Array.from({ length: 30 }, (_, c) => tile("caminho_terra", c, 15));
    const { pieces } = floorPieces(floorShapes(objs));
    expect(pieces).toHaveLength(30);
    for (const p of pieces) {
      expect(p.box.x1 - p.box.x0).toBeLessThan(110);
      expect(p.box.y1 - p.box.y0).toBeLessThan(60);
    }
  });

  it("o total de pixels tem teto, mesmo com a fazenda inteira de chão", async () => {
    const { floorPieces, FLOOR_MAX_PIXELS } = await import("@/game/floorPaint");
    const objs = Array.from({ length: 900 }, (_, i) =>
      tile("piso_pedra", i % 30, Math.floor(i / 30)),
    );
    const { pieces, scale } = floorPieces(floorShapes(objs));
    let px = 0;
    for (const p of pieces) px += (p.box.x1 - p.box.x0) * scale * ((p.box.y1 - p.box.y0) * scale);
    expect(px).toBeLessThanOrEqual(FLOOR_MAX_PIXELS * 1.001);
  });
});

describe("terreiro debaixo das construções", () => {
  it("cada quadrado da construção ganha chão pisado, e bicho ou enfeite não", async () => {
    const { floorShapes: shapes } = await import("@/game/floors");
    const { STRUCTURES } = await import("@/game/data");
    const kind = (Object.keys(STRUCTURES) as (keyof typeof STRUCTURES)[]).find(
      (k) => STRUCTURES[k].tab === "construcoes",
    )!;
    const def = STRUCTURES[kind];
    const s = shapes([
      { id: "c", kind, col: 3, row: 3, flip: false } as never,
      { id: "v", kind: "vaca", col: 9, row: 9, flip: false } as never,
    ]);
    expect(s.tiles.filter((t) => t.kind === "terreiro")).toHaveLength(def.w * def.h);
    expect(s.tiles.some((t) => t.col === 9)).toBe(false);
  });
});
