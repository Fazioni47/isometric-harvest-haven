import { describe, expect, it } from "vitest";
import { ASSETS } from "@/config/assetsConfig";
import { STRUCTURES } from "@/game/data";
import { capacity } from "@/game/houses";
import {
  ART_LEVELS,
  LEVELED,
  MAX_LEVEL,
  finishWorkCost,
  levelArt,
  levelOf,
  nextLevel,
  upgradeBlock,
  upgradeNeeds,
} from "@/game/levels";
import {
  createInitialState,
  finishWork,
  newGame,
  place,
  settleWorks,
  upgrade,
  waterSpeedup,
  yieldOf,
  type FarmObject,
  type GameState,
  type Result,
} from "@/game/logic";
import { assetFor } from "@/game/worldLook";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const HOUR = 3_600_000;
const END = Number.MAX_SAFE_INTEGER;
const barn = (up: number): FarmObject => ({
  id: "barn",
  kind: "celeiro",
  col: 20,
  row: 20,
  flip: false,
  crop: null,
  plantedAt: null,
  lastCollect: null,
  watered: false,
  ...(up ? { up } : {}),
});
/** Sítio rico, num nível de jogador alto, com o Celeiro no nível pedido. */
const rich = (barnLevel = MAX_LEVEL, level = 40): GameState => ({
  ...createInitialState(),
  coins: 10_000_000,
  cash: 100,
  level,
  xp: (100 * (level - 1) * level) / 2,
  size: 30,
  objects: barnLevel ? [barn(barnLevel - 1)] : [],
});
const idOf = (s: GameState, kind: string) => s.objects.find((o) => o.kind === kind)!.id;
const objOf = (s: GameState, id: string) => s.objects.find((o) => o.id === id)!;
const evolve = (s: GameState, id: string) => settleWorks(ok(upgrade(s, id, 0)), END);

describe("níveis das construções", () => {
  it("vão até o nível 10, com obra mais longa e preço 1,6 vez maior a cada nível", () => {
    expect(MAX_LEVEL).toBe(10);
    let prev = 0;
    let prevMs = 0;
    for (let up = 0; up < MAX_LEVEL - 1; up++) {
      const n = nextLevel({ kind: "silo", up })!;
      expect(n.level).toBe(up + 2);
      expect(n.cost).toBeGreaterThan(prev);
      expect(n.ms).toBeGreaterThan(prevMs);
      if (prev) expect(n.cost / prev).toBeCloseTo(1.6, 1);
      prev = n.cost;
      prevMs = n.ms;
    }
    expect(nextLevel({ kind: "silo", up: 0 })!.ms).toBeLessThanOrEqual(HOUR);
    expect(nextLevel({ kind: "silo", up: 3 })!.ms).toBeGreaterThanOrEqual(3 * HOUR);
    expect(nextLevel({ kind: "silo", up: 8 })!.ms).toBe(3 * 24 * HOUR);
    expect(nextLevel({ kind: "silo", up: 9 })).toBeNull();
  });

  it("toda construção com níveis tem arte nos níveis com arte própria", () => {
    for (const kind of LEVELED) {
      for (const lvl of ART_LEVELS) expect(ASSETS[levelArt(kind, lvl)]?.imageUrl).toMatch(/niveis/);
      expect(levelArt(kind, 1)).toBe(STRUCTURES[kind].asset);
      // Os níveis sem arte própria usam a do nível de arte abaixo.
      const below = Math.max(...ART_LEVELS.filter((l) => l <= 6));
      expect(levelArt(kind, 6)).toBe(levelArt(kind, below));
    }
  });

  it("evoluir custa moedas, leva o tempo de obra e a construção rende mais depois", () => {
    let s = ok(place(rich(), "silo", 0, 0, 0));
    const id = idOf(s, "silo");
    const base = yieldOf(objOf(s, id)).coins;
    const next = nextLevel(objOf(s, id))!;
    expect(next).toMatchObject({ level: 2, cost: STRUCTURES.silo.cost / 2 });
    const before = s.coins;
    s = ok(upgrade(s, id, 0));
    expect(s.coins).toBe(before - next.cost);
    expect(parseSave(serializeSave(s))?.objects.find((o) => o.id === id)?.obra).toBe(next.ms);
    // Durante a obra continua no nível 1 e não dá para começar outra.
    expect(levelOf(objOf(s, id))).toBe(1);
    expect(upgrade(s, id, 1).ok).toBe(false);
    expect(settleWorks(s, next.ms - 1)).toBe(s);
    s = settleWorks(s, next.ms);
    expect(levelOf(objOf(s, id))).toBe(2);
    expect(objOf(s, id).obra).toBeUndefined();
    expect(yieldOf(objOf(s, id)).coins).toBe(Math.round(base * 1.5));
    expect(assetFor(objOf(s, id), next.ms)).toBe("silo_n2");
    const back = parseSave(serializeSave(s));
    expect(back && levelOf(back.objects.find((o) => o.id === id)!)).toBe(2);
  });

  it("nenhuma construção passa do nível do Celeiro, e sem Celeiro nada evolui", () => {
    let s = ok(place(rich(0), "poco", 0, 0, 0));
    const id = idOf(s, "poco");
    expect(upgradeBlock(s, objOf(s, id), 0)).toMatch(/Celeiro/);
    s = { ...s, objects: [...s.objects, barn(1)] };
    s = evolve(s, id);
    expect(levelOf(objOf(s, id))).toBe(2);
    expect(upgrade(s, id, 0).ok).toBe(false);
    expect(upgradeBlock(s, objOf(s, id), 0)).toMatch(/Celeiro para o nível 3/);
  });

  it("o Celeiro só pede nível do jogador, e cada sítio tem só 1", () => {
    let s = rich(1, 3);
    s = evolve(s, "barn");
    expect(levelOf(objOf(s, "barn"))).toBe(2);
    expect(upgradeBlock(s, objOf(s, "barn"), 0)).toMatch(/seu nível/);
    expect(place({ ...s, level: 40 }, "celeiro", 0, 0, 0).ok).toBe(false);
  });

  it("algumas evoluções pedem outra construção", () => {
    let s = ok(place(rich(), "moinho", 0, 0, 0));
    const id = idOf(s, "moinho");
    s = evolve(evolve(s, id), id);
    expect(upgradeBlock(s, objOf(s, id), 0)).toMatch(/Silo no nível 3/);
    s = ok(place(s, "silo", 5, 5, 0));
    const silo = idOf(s, "silo");
    s = evolve(evolve(s, silo), silo);
    s = evolve(s, id);
    expect(levelOf(objOf(s, id))).toBe(4);
  });

  it("a lista de necessidades mostra o que falta e bate com o que o jogo aceita", () => {
    let s = ok(place(rich(1), "moinho", 0, 0, 0));
    const id = idOf(s, "moinho");
    const faltam = (st: GameState) =>
      upgradeNeeds(st, objOf(st, id), 0)
        .filter((n) => !n.ok)
        .map((n) => n.id);
    expect(faltam(s)).toEqual(["celeiro"]);
    expect(upgradeNeeds(s, objOf(s, id), 0).find((n) => n.id === "celeiro")).toMatchObject({
      label: "Celeiro no nível 2",
      have: "o seu está no nível 1",
      goTo: "celeiro",
    });
    expect(upgrade(s, id, 0).ok).toBe(false);
    s = { ...s, objects: s.objects.map((o) => (o.kind === "celeiro" ? barn(MAX_LEVEL - 1) : o)) };
    expect(faltam(s)).toEqual([]);
    s = evolve(evolve(s, id), id);
    expect(faltam(s)).toEqual(["outra"]);
    expect(upgradeNeeds(s, objOf(s, id), 0).find((n) => n.id === "outra")!.have).toBe(
      "você ainda não tem Silo",
    );
    expect(faltam({ ...s, coins: 0, level: 1 })).toEqual(["nivel", "outra", "moedas"]);
    expect(upgradeNeeds(s, { ...objOf(s, id), obra: 10 }, 0)).toEqual([]);
  });

  it("só 2 obras ao mesmo tempo", () => {
    let s = ok(place(rich(), "poco", 0, 0, 0));
    s = ok(place(s, "silo", 3, 0, 0));
    s = ok(place(s, "casa", 6, 0, 0));
    s = ok(upgrade(s, idOf(s, "poco"), 0));
    s = ok(upgrade(s, idOf(s, "silo"), 0));
    const r = upgrade(s, idOf(s, "casa"), 0);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/construtores/);
  });

  it("Notas Verdes terminam a obra na hora: 1 a cada 4 horas que faltam", () => {
    let s = ok(place(rich(), "caixa_dagua", 0, 0, 0));
    const id = idOf(s, "caixa_dagua");
    const slow = waterSpeedup(s);
    s = ok(upgrade(s, id, 0));
    expect(finishWorkCost(objOf(s, id), 0)).toBe(1);
    s = ok(finishWork(s, id, 10));
    expect(s.cash).toBe(99);
    expect(levelOf(objOf(s, id))).toBe(2);
    expect(waterSpeedup(s)).toBeGreaterThan(slow);
    expect(finishWorkCost({ obra: 3 * 24 * HOUR }, 0)).toBe(18);
  });

  it("casas de bichos ganham vagas por nível", () => {
    let s = ok(place(rich(), "curral", 0, 0, 0));
    const id = idOf(s, "curral");
    const cap = capacity(s, "curral");
    s = evolve(evolve(s, id), id);
    expect(capacity(s, "curral")).toBe(cap + 4);
    s = evolve(s, id);
    expect(capacity(s, "curral")).toBe(cap + 5);
  });

  it("toda fazenda nova começa com o Celeiro", () => {
    expect(newGame(0).objects.some((o) => o.kind === "celeiro")).toBe(true);
  });
});
