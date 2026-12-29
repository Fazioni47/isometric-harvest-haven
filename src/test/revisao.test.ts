import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CROPS, FUEL_EVERY_MS, levelForXp } from "@/game/data";
import { emptyExtras, setItemFx } from "@/game/fx";
import {
  boost,
  boostCost,
  canCollect,
  countReady,
  createInitialState,
  revive,
  reviveCost,
  runMachine,
  type FarmObject,
  type GameState,
} from "@/game/logic";

// Revisão de 29/12/2026: combustível explicado, Casa e Poço só prontos quando dá para usar,
// Espinafre com menos XP e adubo/reviver pelo tempo da planta.
const NOW = 1_000_000_000;
const HOUR = 3_600_000;
let n = 0;
function obj(kind: FarmObject["kind"], col: number, row: number, extra: Partial<FarmObject> = {}) {
  return {
    id: `r${++n}`,
    kind,
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: null,
    watered: false,
    ...extra,
  } as FarmObject;
}
function farm(objects: FarmObject[], patch: Partial<GameState> = {}): GameState {
  return {
    ...createInitialState(),
    coins: 5000,
    cash: 20,
    level: levelForXp(100_000),
    xp: 100_000,
    witherSince: NOW - 1000,
    objects,
    nextId: 999,
    extras: emptyExtras(NOW),
    ...patch,
  };
}

describe("revisão do Sítio", () => {
  beforeEach(() => setItemFx(true));
  afterEach(() => setItemFx(false));

  it("Casa do Sítio só fica pronta com 1 farinha e 3 ovos", () => {
    const casa = obj("casa", 2, 2, { lastCollect: NOW - 9 * HOUR });
    const s = farm([casa]);
    expect(canCollect(s, casa, NOW)).toBe(false);
    expect(countReady(s, NOW)).toBe(0);
    const stocked = farm([casa], {
      extras: { ...emptyExtras(NOW), pantry: { ...emptyExtras(NOW).pantry, farinha: 1, ovo: 3 } },
    });
    expect(canCollect(stocked, casa, NOW)).toBe(true);
    expect(countReady(stocked, NOW)).toBe(1);
  });

  it("Poço só fica pronto com canteiro seco por perto", () => {
    const poco = obj("poco", 5, 5, { lastCollect: NOW - HOUR });
    expect(canCollect(farm([poco]), poco, NOW)).toBe(false);
    const dry = obj("plot", 6, 6, { crop: "milho", plantedAt: NOW - 1000 });
    expect(canCollect(farm([poco, dry]), poco, NOW)).toBe(true);
    const far = obj("plot", 12, 12, { crop: "milho", plantedAt: NOW - 1000 });
    expect(canCollect(farm([poco, far]), poco, NOW)).toBe(false);
  });

  it("Espinafre dá 1 de XP", () => {
    expect(CROPS.espinafre.xp).toBe(1);
  });

  it("adubar custa 1 Nota Verde a cada 4 horas que faltam", () => {
    const plot = (crop: keyof typeof CROPS) => obj("plot", 1, 1, { crop, plantedAt: NOW });
    expect(boostCost(plot("espinafre"), NOW)).toBe(1);
    expect(boostCost(plot("trigo"), NOW)).toBe(1);
    expect(boostCost(plot("milho"), NOW)).toBe(1);
    expect(boostCost(plot("girassol"), NOW)).toBe(3);
    expect(boostCost(plot("melancia"), NOW)).toBe(6);
    const m = plot("melancia");
    const s = farm([m]);
    const res = boost(s, m.id, NOW);
    expect(res.ok && res.state.cash).toBe(s.cash - 6);
    const poor = boost(farm([m], { cash: 2 }), m.id, NOW);
    expect(poor.ok).toBe(false);
    expect(!poor.ok && poor.reason).toBe("Faltam 4 Notas Verdes.");
  });

  it("reviver custa conforme o tempo de crescer", () => {
    const dead = (crop: keyof typeof CROPS) =>
      obj("plot", 1, 1, { crop, plantedAt: NOW - CROPS[crop].growMs * 3 });
    expect(reviveCost(dead("espinafre"))).toBe(1);
    expect(reviveCost(dead("tomate"))).toBe(1);
    expect(reviveCost(dead("abobora"))).toBe(2);
    expect(reviveCost(dead("melancia"))).toBe(6);
    const t = dead("abobora");
    const s = farm([t], { witherSince: 0 });
    const res = revive(s, t.id, NOW);
    expect(res.ok && res.state.cash).toBe(s.cash - 2);
  });

  it("sem combustível, a mensagem diz que ele enche sozinho", () => {
    const s = farm([], { fuel: 0, fuelAt: NOW });
    const res = runMachine(s, "trator", 0, 0, NOW);
    expect(!res.ok && res.reason).toBe(
      `Sem combustível. Ele enche sozinho: +1 a cada ${FUEL_EVERY_MS / 1000} segundos.`,
    );
  });
});
