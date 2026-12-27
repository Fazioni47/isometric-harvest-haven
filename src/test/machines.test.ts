import { describe, expect, it } from "vitest";
import { CROPS, FUEL_EVERY_MS, FUEL_MAX, PLOW_COST, fuelMax, xpForLevel } from "@/game/data";
import {
  createInitialState,
  fuelNow,
  machineCells,
  machineTargets,
  runMachine,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const farm = (): GameState => ({
  ...createInitialState(),
  coins: 5000,
  xp: xpForLevel(10),
  level: 10,
});

describe("máquinas 2x2", () => {
  it("o trator ara os 4 quadrados por 1 de combustível", () => {
    const s = farm();
    const res = runMachine(s, "trator", 3, 3, 1000);
    const after = ok(res);
    expect(after.objects.filter((o) => o.kind === "plot")).toHaveLength(4);
    expect(after.coins).toBe(s.coins - 4 * PLOW_COST);
    expect(after.fuel).toBe(FUEL_MAX - 1);
    expect(res.ok && res.count).toBe(4);
  });

  it("a semeadeira planta a semente escolhida e a colheitadeira colhe", () => {
    let s = ok(runMachine(farm(), "trator", 0, 0, 0));
    expect(runMachine(s, "semeadeira", 0, 0, 0).ok).toBe(false);
    s = ok(runMachine(s, "semeadeira", 0, 0, 0, { crop: "trigo" }));
    expect(s.objects.every((o) => o.crop === "trigo")).toBe(true);
    const ready = CROPS.trigo.growMs;
    expect(machineTargets(s, "colheitadeira", 0, 0, ready - 1)).toHaveLength(0);
    const res = runMachine(s, "colheitadeira", 0, 0, ready);
    const done = ok(res);
    expect(done.stats.harvested.trigo).toBe(4);
    expect(done.objects.every((o) => o.crop === null)).toBe(true);
    expect(res.ok && res.coins).toBeGreaterThan(0);
  });

  it("não sai do mapa e não trabalha onde não há o que fazer", () => {
    expect(machineCells(11, 11, 12)[0]).toEqual({ col: 10, row: 10 });
    const s = farm();
    expect(runMachine(s, "colheitadeira", 0, 0, 0).ok).toBe(false);
  });

  it("respeita o nível de cada máquina", () => {
    const s = createInitialState();
    expect(runMachine(s, "trator", 0, 0, 0).ok).toBe(false);
    expect(runMachine({ ...s, level: 2 }, "trator", 0, 0, 0).ok).toBe(true);
  });

  it("gasta e recarrega 1 a cada 6 segundos, até 20", () => {
    let s = { ...farm(), fuel: 1, fuelAt: 0 };
    s = ok(runMachine(s, "trator", 0, 0, 0));
    expect(s.fuel).toBe(0);
    expect(runMachine(s, "trator", 4, 4, FUEL_EVERY_MS - 1).ok).toBe(false);
    expect(fuelNow(s, FUEL_EVERY_MS * 3).fuel).toBe(3);
    expect(fuelNow(s, FUEL_EVERY_MS * 100).fuel).toBe(fuelMax(s.level));
    s = ok(runMachine(s, "trator", 4, 4, FUEL_EVERY_MS));
    expect(s.fuel).toBe(0);
  });

  it("salva o combustível, e fazendas antigas começam de tanque cheio", () => {
    const s = { ...farm(), fuel: 7, fuelAt: 1234 };
    const loaded = parseSave(serializeSave(s))!;
    expect(loaded.fuel).toBe(7);
    expect(loaded.fuelAt).toBe(1234);
    const old = JSON.parse(serializeSave(s)) as Record<string, unknown>;
    delete old["fuel"];
    delete old["fuelAt"];
    expect(parseSave(JSON.stringify(old))!.fuel).toBe(FUEL_MAX);
  });
});
