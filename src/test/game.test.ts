import { describe, expect, it } from "vitest";
import { CROPS, type CropId } from "@/game/data";
import { parseSave, serializeSave } from "@/game/storage";
import {
  canOccupy,
  createInitialState,
  cropProgress,
  harvest,
  objectAt,
  place,
  plant,
  plow,
  stageOf,
  tutorialStep,
  type GameState,
} from "@/game/logic";

function must(res: ReturnType<typeof plow>): GameState {
  if (!res.ok) throw new Error(res.reason);
  return res.state;
}

describe("regras da fazenda", () => {
  it("começa com 200 moedas, 5 Notas Verdes e nível 1", () => {
    const s = createInitialState();
    expect([s.coins, s.cash, s.level]).toEqual([200, 5, 1]);
  });

  it("arar custa 5 moedas e ocupa o quadrado", () => {
    const s = must(plow(createInitialState(), 3, 4));
    expect(s.coins).toBe(195);
    expect(objectAt(s, 3, 4)?.kind).toBe("plot");
    expect(plow(s, 3, 4).ok).toBe(false);
  });

  const H = 3_600_000;
  const table: [CropId, number, number, number, number][] = [
    ["trigo", 8 * H, 10, 40, 5],
    ["morango", 2 * H, 25, 45, 12],
    ["milho", 24 * H, 50, 160, 25],
    ["tomate", 16 * H, 100, 250, 50],
    ["abobora", 12 * H, 200, 400, 100],
  ];
  it.each(table)("%s: tempo, custo e rendimento", (crop, ms, cost, coins, xp) => {
    expect(CROPS[crop].growMs).toBe(ms);
    const base: GameState = { ...createInitialState(), coins: 1000, xp: 50_000, level: 20 };
    const plowed = must(plow(base, 0, 0));
    const plot = objectAt(plowed, 0, 0);
    if (!plot) throw new Error("sem canteiro");
    const planted = must(plant(plowed, plot.id, crop, 1_000));
    expect(plowed.coins - planted.coins).toBe(cost);
    expect(harvest(planted, plot.id, 1_000 + ms - 1).ok).toBe(false);
    const res = harvest(planted, plot.id, 1_000 + ms);
    if (!res.ok) throw new Error(res.reason);
    expect(res.coins).toBe(coins);
    expect(res.xp).toBe(xp);
    expect(res.state.coins - planted.coins).toBe(coins);
    // A terra volta a ser grama: é preciso arar de novo para o próximo ciclo.
    expect(objectAt(res.state, 0, 0)).toBeNull();
  });

  it("a planta cresce pelo horário de plantio e passa por 4 estágios", () => {
    const plowed = must(plow(createInitialState(), 0, 0));
    const plot = objectAt(plowed, 0, 0);
    if (!plot) throw new Error("sem canteiro");
    const planted = objectAt(must(plant(plowed, plot.id, "trigo", 0)), 0, 0);
    if (!planted) throw new Error("sem canteiro");
    const h = 3_600_000;
    expect(stageOf(cropProgress(planted, 0.5 * h))).toBe(1);
    expect(stageOf(cropProgress(planted, 3 * h))).toBe(2);
    expect(stageOf(cropProgress(planted, 6 * h))).toBe(3);
    expect(stageOf(cropProgress(planted, 8 * h))).toBe(4);
  });

  it("semente bloqueada por nível não pode ser plantada", () => {
    const plowed = must(plow(createInitialState(), 0, 0));
    const plot = objectAt(plowed, 0, 0);
    if (!plot) throw new Error("sem canteiro");
    expect(plant(plowed, plot.id, "abobora", 0).ok).toBe(false);
  });

  it("objeto 2x2 ocupa as 4 casas e não passa da borda", () => {
    const rich: GameState = {
      ...createInitialState(),
      size: 12,
      coins: 5000,
      xp: 50_000,
      level: 20,
    };
    const s = must(place(rich, "galinheiro", 4, 6, 0));
    for (const [c, r] of [
      [4, 6],
      [5, 6],
      [4, 7],
      [5, 7],
    ] as const) {
      expect(objectAt(s, c, r)?.kind).toBe("galinheiro");
    }
    expect(objectAt(s, 6, 6)).toBeNull();
    expect(canOccupy(s, 5, 7, 1, 1)).toBe(false);
    expect(place(s, "celeiro", 3, 5, 0).ok).toBe(false);
    expect(place(s, "celeiro", 11, 11, 0).ok).toBe(false);
    expect(place(s, "celeiro", 10, 10, 0).ok).toBe(true);
  });

  it("primeiros passos seguem arar, plantar, colher e somem após a primeira colheita", () => {
    const start = createInitialState();
    expect(tutorialStep(start)).toBe("arar");
    const plowed = must(plow(start, 0, 0));
    expect(tutorialStep(plowed)).toBe("plantar");
    const plot = objectAt(plowed, 0, 0);
    if (!plot) throw new Error("sem canteiro");
    const planted = must(plant(plowed, plot.id, "trigo", 0));
    expect(tutorialStep(planted)).toBe("colher");
    expect(tutorialStep(must(harvest(planted, plot.id, 8 * 3_600_000)))).toBeNull();
    expect(tutorialStep({ ...start, tutorialDone: true })).toBeNull();
  });

  it("a cópia de segurança devolve a mesma fazenda e recusa arquivos inválidos", () => {
    const plowed = must(plow(createInitialState(), 2, 3));
    const plot = objectAt(plowed, 2, 3);
    if (!plot) throw new Error("sem canteiro");
    const farm = must(plant(plowed, plot.id, "trigo", 1234));
    expect(parseSave(serializeSave(farm))).toEqual(farm);
    expect(parseSave("não é uma fazenda")).toBeNull();
    expect(parseSave(JSON.stringify({ version: 999 }))).toBeNull();
  });
});
