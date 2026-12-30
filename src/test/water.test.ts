import { isHouse } from "@/game/houses";
import { describe, expect, it } from "vitest";
import { CROPS, STRUCTURES, WATER_SPEEDUP, WATER_SPEEDUP_TANK, witherAfterMs } from "@/game/data";
import {
  clearWithered,
  collect,
  countReady,
  createInitialState,
  cropProgress,
  harvest,
  isWithered,
  place,
  plant,
  plow,
  revive,
  water,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};

/** Fazenda com um canteiro de trigo plantado no instante 0. */
function wheat(): { s: GameState; id: string } {
  let s = ok(plow(createInitialState(), 0, 0));
  const id = s.objects[0]!.id;
  s = ok(plant(s, id, "trigo", 0));
  return { s, id };
}

const grow = CROPS.trigo.growMs;

describe("regador", () => {
  it("adianta a planta uma vez por plantio e conta para a missão", () => {
    const { s, id } = wheat();
    const watered = ok(water(s, id, 1000));
    const plot = watered.objects[0]!;
    expect(plot.watered).toBe(true);
    expect(plot.plantedAt).toBe(-Math.round(grow * WATER_SPEEDUP));
    expect(watered.stats.watered).toBe(1);
    expect(water(watered, id, 1000).ok).toBe(false);
  });

  it("adianta mais com uma Caixa-d'água", () => {
    const start = wheat();
    const id = start.id;
    let s = { ...start.s, coins: 10_000, xp: 100_000, level: 10 };
    s = ok(place(s, "caixa_dagua", 5, 5, 0));
    const plot = ok(water(s, id, 0)).objects.find((o) => o.id === id)!;
    expect(plot.plantedAt).toBe(-Math.round(grow * WATER_SPEEDUP_TANK));
  });

  it("não rega planta pronta, e a colheita devolve a terra à grama", () => {
    const { s, id } = wheat();
    const watered = ok(water(s, id, 0));
    expect(water(watered, id, grow).ok).toBe(false);
    const after = ok(harvest(watered, id, grow, 1));
    expect(after.objects.some((o) => o.id === id)).toBe(false);
  });
});

describe("plantas murchas", () => {
  it("murcham depois do prazo e não dá para colher", () => {
    const { s, id } = wheat();
    const late = grow + witherAfterMs(grow);
    expect(isWithered(s.objects[0]!, late - 1, s.witherSince)).toBe(false);
    expect(isWithered(s.objects[0]!, late, s.witherSince)).toBe(true);
    expect(harvest(s, id, late, 1).ok).toBe(false);
    expect(countReady(s, late)).toBe(0);
  });

  it("a foice limpa o canteiro e as Notas Verdes revivem a planta", () => {
    const { s, id } = wheat();
    const late = grow + witherAfterMs(grow) + 5;
    // Limpa a planta murcha e a terra volta a ser grama, para arar de novo.
    expect(ok(clearWithered(s, id, late)).objects.some((o) => o.id === id)).toBe(false);
    const alive = ok(revive(s, id, late));
    expect(alive.cash).toBe(s.cash - 1);
    expect(cropProgress(alive.objects[0]!, late)).toBe(1);
    expect(isWithered(alive.objects[0]!, late, alive.witherSince)).toBe(false);
    expect(ok(harvest(alive, id, late, 1)).objects.some((o) => o.id === id)).toBe(false);
  });

  it("fazendas antigas não murcham tudo de uma vez ao abrir", () => {
    const { s } = wheat();
    const old = JSON.parse(serializeSave(s)) as Record<string, unknown>;
    delete old["witherSince"];
    const before = Date.now();
    const loaded = parseSave(JSON.stringify(old))!;
    expect(loaded.witherSince).toBeGreaterThanOrEqual(before);
    expect(isWithered(loaded.objects[0]!, before + 1000, loaded.witherSince)).toBe(false);
    expect(loaded.objects[0]!.watered).toBe(false);
  });

  it("salva e lê a rega e o início da contagem", () => {
    const { s, id } = wheat();
    const watered = ok(water({ ...s, witherSince: 123 }, id, 0));
    const loaded = parseSave(serializeSave(watered))!;
    expect(loaded.objects[0]!.watered).toBe(true);
    expect(loaded.witherSince).toBe(123);
    expect(loaded.stats.watered).toBe(1);
  });
});

describe("construções que produzem", () => {
  it("todas as construções da loja nova dão coleta", () => {
    for (const def of Object.values(STRUCTURES)) {
      // A Estufa do Cruzamento rende pelas plantas híbridas (cross.ts), não por coleta.
      if (
        def.tab === "construcoes" &&
        def.id !== "celeiro" &&
        def.id !== "estufa" &&
        !isHouse(def.id)
      )
        expect(def.produce, def.id).toBeDefined();
    }
  });

  it("o poço enche baldes para coletar", () => {
    let s = { ...createInitialState(), coins: 1000 };
    s = ok(place(s, "poco", 2, 2, 0));
    const id = s.objects[0]!.id;
    const every = STRUCTURES.poco.produce!.everyMs;
    expect(collect(s, id, every - 1).ok).toBe(false);
    const res = collect(s, id, every);
    expect(res.ok && res.coins).toBeGreaterThan(0);
  });
});
