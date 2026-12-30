import { ANIMAL_PRODUCTION, CASH_PRICE } from "@/game/data";
import { describe, expect, it } from "vitest";
import {
  CROPS,
  CROP_ORDER,
  type CropId,
  EGGS,
  PLOW_COST,
  PLOW_XP,
  HELP_EVERY_MS,
  STRUCTURES,
  TREE_HOURS,
  convertLegacyXp,
  fuelMax,
  levelForXp,
  witherAfterMs,
  xpForLevel,
} from "@/game/data";
import {
  comboBonus,
  createInitialState,
  helpNeighbor,
  helpsNow,
  orderCrops,
  popBalloon,
  type GameState,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

describe("revisão de equilíbrio", () => {
  it("cada nível pede nível x 100 de XP", () => {
    for (let level = 1; level < 30; level++) {
      expect(xpForLevel(level + 1) - xpForLevel(level)).toBe(level * 100);
    }
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(300)).toBe(3);
  });

  it("fazendas antigas mantêm o nível na curva nova", () => {
    const old = [0, 39, 40, 109, 450, 1099, 3399, 3400, 4899, 4900, 12_000];
    const legacyLevel = [1, 1, 2, 2, 5, 6, 9, 10, 10, 11, 15];
    old.forEach((xp, i) => expect(levelForXp(convertLegacyXp(xp))).toBe(legacyLevel[i]));
    const raw = JSON.parse(serializeSave(createInitialState())) as Record<string, unknown>;
    raw["xp"] = 450;
    delete raw["xpCurve"];
    const loaded = parseSave(JSON.stringify(raw))!;
    expect(loaded.level).toBe(5);
    expect(parseSave(serializeSave(loaded))!.xp).toBe(loaded.xp);
  });

  it("subir de nível aumenta e enche o tanque e as ajudas", () => {
    const s: GameState = {
      ...createInitialState(),
      xp: 98,
      fuel: 0,
      fuelAt: 0,
      neighbor: { helps: 0, helpsAt: 0, helpedIds: [] },
    };
    const res = popBalloon(s);
    expect(res.ok && res.leveledTo).toBe(2);
    if (!res.ok) return;
    expect(res.state.fuel).toBe(fuelMax(2));
    expect(fuelMax(2)).toBe(22);
    expect(res.state.neighbor.helps).toBe(5);
  });

  it("construções se pagam em 4 coletas, uma por dia (o Moinho a cada 8h)", () => {
    for (const def of Object.values(STRUCTURES)) {
      if (!def.produce || ANIMAL_PRODUCTION[def.id] || TREE_HOURS[def.id]) continue;
      expect(def.produce.coins, def.id).toBe(Math.round(def.cost * 0.25));
      expect(def.produce.everyMs, def.id).toBeGreaterThanOrEqual(8 * 3_600_000);
    }
    expect(STRUCTURES.poco.produce!.everyMs).toBe(24 * 3_600_000);
  });

  it("árvores dão frutos a cada 48h a 72h e se pagam em 4 dias", () => {
    for (const [id, hours] of Object.entries(TREE_HOURS)) {
      const def = STRUCTURES[id as keyof typeof STRUCTURES];
      if (CASH_PRICE[def.id]) continue;
      expect(def.produce!.everyMs, id).toBe(hours! * 3_600_000);
      expect(hours, id).toBeGreaterThanOrEqual(48);
      expect(hours, id).toBeLessThanOrEqual(72);
      expect(def.produce!.coins, id).toBe(Math.round((def.cost * hours!) / 96));
    }
    expect(STRUCTURES.laranjeira.produce).toMatchObject({ everyMs: 48 * 3_600_000, coins: 110 });
  });

  it("animais de produção têm ciclos de 24h a 72h e pagam o Valor de Venda + XP", () => {
    for (const [id, a] of Object.entries(ANIMAL_PRODUCTION)) {
      const p = STRUCTURES[id as keyof typeof STRUCTURES].produce!;
      expect(p.everyMs, id).toBeGreaterThanOrEqual(24 * 3_600_000);
      expect(p.everyMs, id).toBeLessThanOrEqual(72 * 3_600_000);
      expect(p.coins, id).toBe(a!.coins);
      expect(p.xp, id).toBe(a!.xp);
    }
  });

  it("plantas prontas murcham depois do mesmo tempo que levaram para crescer", () => {
    expect(witherAfterMs(CROPS.trigo.growMs)).toBe(20 * 60 * 1000);
    expect(witherAfterMs(CROPS.morango.growMs)).toBe(30 * 60 * 1000);
  });

  it("a sequência de colheitas dá no máximo +10%", () => {
    expect(comboBonus(1)).toBe(0);
    expect(comboBonus(2)).toBeCloseTo(0.01);
    expect(comboBonus(11)).toBeCloseTo(0.1);
    expect(comboBonus(50)).toBeCloseTo(0.1);
  });

  it("ovos misteriosos somam 100% com os prêmios combinados", () => {
    expect(EGGS.reduce((sum, e) => sum + e.chance, 0)).toBeCloseTo(1);
    expect(EGGS.find((e) => e.tier === "platina")).toMatchObject({
      chance: 0.03,
      coins: 500,
      cash: 2,
    });
  });

  it("as ajudas do vizinho voltam 1 a cada hora", () => {
    expect(HELP_EVERY_MS).toBe(3_600_000);
    const s = { ...createInitialState(), neighbor: { helps: 0, helpsAt: 0, helpedIds: [] } };
    expect(helpsNow(s, 3_600_000).helps).toBe(1);
    expect(helpNeighbor(s, "ze-vaca", 3_599_999).ok).toBe(false);
    expect(helpNeighbor(s, "ze-vaca", 3_600_000).ok).toBe(true);
  });
});

describe("escada de plantações (29/12/2026)", () => {
  const order = [...CROP_ORDER].sort((a, b) => CROPS[a].level - CROPS[b].level);
  const xpPerHour = (c: CropId) => ((CROPS[c].xp + PLOW_XP) * 3_600_000) / CROPS[c].growMs;

  it("as do começo levam de 20 a 30 minutos e as demais sobem com o nível", () => {
    expect(CROPS.trigo.growMs).toBe(20 * 60_000);
    expect(CROPS.morango.growMs).toBe(30 * 60_000);
    const times = order.map((c) => CROPS[c].growMs);
    for (let i = 2; i < times.length; i++) {
      expect(times[i], order[i]).toBeGreaterThan(times[i - 1] ?? 0);
    }
  });

  // Lucro de moedas por hora de canteiro, contando o preço de arar a cada plantio.
  const coinsPerHour = (c: CropId) =>
    ((CROPS[c].coins - CROPS[c].cost - PLOW_COST) * 3_600_000) / CROPS[c].growMs;

  it("as mais demoradas pagam mais moedas e XP por colheita, e menos XP por hora", () => {
    const paid = order.filter((c) => c !== "espinafre").map((c) => CROPS[c]);
    // O XP por hora tem o pico no Morango; dali para frente, cada planta mais demorada rende menos.
    const peak = paid.findIndex((c) => c.id === "morango");
    for (let i = 1; i < paid.length; i++) {
      const [a, b] = [paid[i - 1], paid[i]];
      if (!a || !b) throw new Error("sem planta");
      expect(b.xp, b.id).toBeGreaterThan(a.xp);
      expect(b.coins - b.cost, b.id).toBeGreaterThan(a.coins - a.cost);
      if (i > peak) expect(xpPerHour(b.id), b.id).toBeLessThan(xpPerHour(a.id));
      if (i > peak) expect(coinsPerHour(b.id), b.id).toBeLessThan(coinsPerHour(a.id));
    }
  });

  it("Espinafre e Alface não são o jeito mais rápido de subir de nível", () => {
    for (const quick of ["espinafre", "alface"] as CropId[]) {
      for (const c of ["trigo", "morango", "trevo_da_sorte", "milho"] as CropId[]) {
        expect(xpPerHour(c), `${quick} x ${c}`).toBeGreaterThan(xpPerHour(quick));
      }
    }
  });

  it("as plantas de 30/12 entram sem mudar a escada de 29/12", () => {
    const ladder: [CropId, number, number][] = [
      ["espinafre", 5, 1],
      ["trigo", 20, 1],
      ["morango", 30, 2],
      ["milho", 60, 3],
      ["cenoura", 120, 4],
      ["tomate", 240, 5],
      ["abobora", 480, 7],
      ["girassol", 720, 9],
      ["melancia", 1440, 11],
    ];
    for (const [id, minutes, level] of ladder) {
      expect(CROPS[id].growMs, id).toBe(minutes * 60_000);
      expect(CROPS[id].level, id).toBe(level);
    }
    expect(CROP_ORDER).toHaveLength(23);
    expect(CROPS.orquidea).toMatchObject({ growMs: 96 * 3_600_000, level: 18 });
  });

  it("pedidos não pedem plantas de mais de 1 dia", () => {
    expect(orderCrops(20)).toEqual(["girassol", "cebola", "rosa_vermelha", "melancia"]);
    for (const c of orderCrops(20)) expect(CROPS[c].growMs, c).toBeLessThanOrEqual(24 * 3_600_000);
  });

  it("Macieira e Jabuticabeira entram nas árvores, a Jabuticabeira paga em Notas Verdes", () => {
    expect(STRUCTURES.macieira).toMatchObject({ level: 1, cost: 180, tab: "arvores" });
    expect(STRUCTURES.macieira.produce).toMatchObject({ everyMs: 48 * 3_600_000, coins: 90 });
    expect(CASH_PRICE.jabuticabeira).toBe(10);
    expect(STRUCTURES.jabuticabeira.produce).toMatchObject({ everyMs: 48 * 3_600_000, coins: 450 });
  });
});
