import { describe, expect, it } from "vitest";
import { CASH_PRICE, CROPS, GRID_SIZE, STRUCTURES, type StructureId } from "@/game/data";
import {
  FAZIONI_FARM,
  FAZIONI_LOOKS,
  FAZIONI_MAP,
  FAZIONI_WALK,
  FAZIONI_WALKER,
  fazioniStats,
  frameUrl,
  walkerAt,
} from "@/game/fazioniFarm";
import { SPECIALS } from "@/game/specials";

describe("Fazenda do Fazioni", () => {
  it("tem o mapa no tamanho máximo, sem quadrado sobrando ou faltando", () => {
    expect(FAZIONI_MAP).toHaveLength(GRID_SIZE);
    for (const line of FAZIONI_MAP) expect(line).toHaveLength(GRID_SIZE * 2);
  });

  it("não tem nada um em cima do outro, e cada 2x2 ocupa exatamente seus 4 quadrados", () => {
    const taken = new Map<string, string>();
    for (const p of FAZIONI_FARM) {
      const { w, h } = p.kind === "plot" ? { w: 1, h: 1 } : STRUCTURES[p.kind];
      for (let c = p.col; c < p.col + w; c++)
        for (let r = p.row; r < p.row + h; r++) {
          expect(c).toBeLessThan(GRID_SIZE);
          expect(r).toBeLessThan(GRID_SIZE);
          const key = `${c},${r}`;
          expect(taken.get(key), `${p.id} em cima de ${taken.get(key)}`).toBeUndefined();
          taken.set(key, p.id);
          if (c !== p.col || r !== p.row)
            expect(FAZIONI_MAP[r]!.slice(c * 2, c * 2 + 2)).toBe("##");
        }
    }
    // Todo "##" pertence a alguma construção grande.
    FAZIONI_MAP.forEach((line, r) => {
      for (let c = 0; c < GRID_SIZE; c++)
        if (line.slice(c * 2, c * 2 + 2) === "##") expect(taken.has(`${c},${r}`)).toBe(true);
    });
  });

  it("tem todos os itens da loja, todas as plantações e os bichos de Notas Verdes", () => {
    const kinds = new Set(FAZIONI_FARM.map((p) => p.kind));
    const shop = (Object.keys(STRUCTURES) as StructureId[]).filter((id) => !STRUCTURES[id].hidden);
    for (const id of shop) expect(kinds.has(id), id).toBe(true);
    for (const id of Object.keys(CASH_PRICE)) expect(kinds.has(id as StructureId), id).toBe(true);
    const crops = new Set(FAZIONI_FARM.map((p) => p.crop).filter(Boolean));
    for (const id of Object.keys(CROPS)) expect(crops.has(id as never), id).toBe(true);
  });

  it("liga todos os visuais pagos de construções e bichos", () => {
    const paid = SPECIALS.filter((s) => s.target !== "cenario");
    expect(FAZIONI_LOOKS).toHaveLength(paid.length);
    for (const s of paid)
      expect(
        FAZIONI_FARM.some((p) => p.kind === s.target),
        s.id,
      ).toBe(true);
  });

  it("conta canteiros e bichos para o painel", () => {
    const s = fazioniStats();
    expect(s.plots).toBe(144);
    expect(s.animals).toBeGreaterThanOrEqual(27);
  });

  it("o caminho do bonequinho só passa por caminhos e pela calçada", () => {
    const pts = FAZIONI_WALK.points;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      expect(a.col === b.col || a.row === b.row).toBe(true);
      const steps = Math.abs(b.col - a.col) + Math.abs(b.row - a.row);
      for (let k = 0; k <= steps; k++) {
        const c = a.col + Math.sign(b.col - a.col) * k;
        const r = a.row + Math.sign(b.row - a.row) * k;
        expect(["CT", "PP"]).toContain(FAZIONI_MAP[r]!.slice(c * 2, c * 2 + 2));
      }
    });
  });

  it("o bonequinho começa parado na porteira, anda e volta ao começo", () => {
    expect(walkerAt(FAZIONI_WALK, 0)).toMatchObject({ col: 29, row: 15, frame: 0 });
    const walking = walkerAt(FAZIONI_WALK, 2500 + 1000);
    expect(walking.row).toBe(15);
    expect(walking.col).toBeCloseTo(29 - FAZIONI_WALK.speed, 5);
    expect(walking.flip).toBe(true);
    expect(walking.frame).not.toBe(0);
    // Uma volta inteira depois, está de novo na porteira.
    let total = 0;
    FAZIONI_WALK.points.forEach((a, i) => {
      const b = FAZIONI_WALK.points[(i + 1) % FAZIONI_WALK.points.length]!;
      total +=
        (a.pauseMs ?? 0) +
        ((Math.abs(b.col - a.col) + Math.abs(b.row - a.row)) / FAZIONI_WALK.speed) * 1000;
    });
    expect(walkerAt(FAZIONI_WALK, total + 10)).toMatchObject({ col: 29, row: 15 });
  });

  it("troca os 4 desenhos da caminhada em ordem e volta ao primeiro passo", () => {
    const [parado, p1, p2, p3, p4] = FAZIONI_WALKER.frames;
    expect(frameUrl(FAZIONI_WALKER, 0)).toBe(parado);
    expect([1, 2, 3, 4, 5].map((f) => frameUrl(FAZIONI_WALKER, f))).toEqual([p1, p2, p3, p4, p1]);
  });
});
