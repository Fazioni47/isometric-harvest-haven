import { ANIMAL_PRODUCTION } from "@/game/data";
import { describe, expect, it } from "vitest";
import {
  CROPS,
  EGGS,
  HELP_EVERY_MS,
  STRUCTURES,
  convertLegacyXp,
  fuelMax,
  levelForXp,
  witherAfterMs,
  xpForLevel,
} from "@/game/data";
import {
  createInitialState,
  helpNeighbor,
  helpsNow,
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

  it("animais e árvores se pagam em 4 coletas", () => {
    for (const def of Object.values(STRUCTURES)) {
      if (!def.produce || ANIMAL_PRODUCTION[def.id]) continue;
      expect(def.produce.coins, def.id).toBe(Math.round(def.cost * 0.25));
    }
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

  it("plantas murcham só depois de 3x o tempo de crescer, e nunca antes de 4 horas", () => {
    expect(witherAfterMs(CROPS.trigo.growMs)).toBe(4 * 60 * 60 * 1000);
    expect(witherAfterMs(2 * 60 * 60 * 1000)).toBe(6 * 60 * 60 * 1000);
  });

  it("ovos misteriosos somam 100% com os prêmios combinados", () => {
    expect(EGGS.reduce((sum, e) => sum + e.chance, 0)).toBeCloseTo(1);
    expect(EGGS.find((e) => e.tier === "platina")).toMatchObject({
      chance: 0.03,
      coins: 500,
      cash: 2,
    });
  });

  it("as ajudas do vizinho voltam 1 a cada 30 segundos", () => {
    expect(HELP_EVERY_MS).toBe(30_000);
    const s = { ...createInitialState(), neighbor: { helps: 0, helpsAt: 0, helpedIds: [] } };
    expect(helpsNow(s, 30_000).helps).toBe(1);
    expect(helpNeighbor(s, "ze-vaca", 29_999).ok).toBe(false);
    expect(helpNeighbor(s, "ze-vaca", 30_000).ok).toBe(true);
  });
});
