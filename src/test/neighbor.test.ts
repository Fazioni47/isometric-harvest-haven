import { describe, expect, it } from "vitest";
import {
  HELPS_MAX,
  HELP_BONUS,
  HELP_COINS,
  HELP_EVERY_MS,
  HELP_XP,
  MISSIONS,
  NEIGHBOR_FARM,
  STRUCTURES,
} from "@/game/data";
import {
  canHelp,
  createInitialState,
  helpNeighbor,
  helpsNow,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const targets = NEIGHBOR_FARM.filter(canHelp).map((p) => p.id);

describe("visita ao Fazendeiro Zé", () => {
  it("tem plantações e animais para ajudar", () => {
    expect(targets.length).toBeGreaterThanOrEqual(HELPS_MAX);
    for (const p of NEIGHBOR_FARM) if (p.kind !== "plot") expect(STRUCTURES[p.kind]).toBeDefined();
  });

  it("cada ajuda rende moedas e XP, e a quinta traz o bônus", () => {
    let s = createInitialState();
    const coins0 = s.coins;
    for (let i = 0; i < HELPS_MAX - 1; i++) {
      const res = helpNeighbor(s, targets[i]!, 0);
      expect(res.ok && res.coins).toBe(HELP_COINS);
      expect(res.ok && res.xp).toBe(HELP_XP);
      s = ok(res);
    }
    expect(helpNeighbor(s, targets[0]!, 0).ok).toBe(false);
    const last = helpNeighbor(s, targets[HELPS_MAX - 1]!, 0);
    expect(last.ok && last.bonus).toBe(true);
    s = ok(last);
    expect(s.coins).toBe(coins0 + HELPS_MAX * HELP_COINS + HELP_BONUS.coins);
    expect(s.neighbor.helpedIds).toEqual([]);
    expect(s.stats.helped).toBe(HELPS_MAX);
    expect(helpNeighbor(s, targets[0]!, 0).ok).toBe(false);
    expect(helpsNow(s, HELP_EVERY_MS).helps).toBe(1);
    expect(helpNeighbor(s, targets[0]!, HELP_EVERY_MS).ok).toBe(true);
  });

  it("não ajuda enfeites", () => {
    const decor = NEIGHBOR_FARM.find((p) => !canHelp(p))!;
    expect(helpNeighbor(createInitialState(), decor.id, 0).ok).toBe(false);
  });

  it("salva as ajudas, e fazendas antigas chegam com as 5 prontas", () => {
    const s = ok(helpNeighbor(createInitialState(), targets[0]!, 0));
    const loaded = parseSave(serializeSave(s))!;
    expect(loaded.neighbor.helpedIds).toEqual([targets[0]]);
    expect(loaded.neighbor.helps).toBe(HELPS_MAX - 1);
    const old = JSON.parse(serializeSave(createInitialState())) as Record<string, unknown>;
    delete old["neighbor"];
    expect(parseSave(JSON.stringify(old))!.neighbor.helps).toBe(HELPS_MAX);
  });

  it("missão de ajudar o vizinho e de comprar um animal contam", () => {
    const stats = createInitialState().stats;
    const animal = MISSIONS.find((m) => m.id === "animal1")!;
    expect(animal.progress({ ...stats, bought: { ...stats.bought, galinha: 1 } })).toBe(1);
    const ze = MISSIONS.find((m) => m.id === "ze5")!;
    expect(ze.progress({ ...stats, helped: 5 })).toBe(5);
  });
});

describe("itens do visual antigo", () => {
  it("viram o equivalente novo ao abrir a fazenda", () => {
    const s = createInitialState();
    const raw = JSON.parse(serializeSave(s)) as Record<string, unknown>;
    raw["objects"] = [
      { id: "o1", kind: "arvore", col: 0, row: 0, lastCollect: 5 },
      { id: "o2", kind: "pinheiro", col: 1, row: 0 },
      { id: "o3", kind: "cogumelos", col: 2, row: 0 },
    ];
    const loaded = parseSave(JSON.stringify(raw))!;
    expect(loaded.objects.map((o) => o.kind)).toEqual(["laranjeira", "cerejeira_flor", "rosas"]);
    expect(STRUCTURES.arvore.hidden).toBe(true);
  });
});

describe("cercas soltas do visual antigo", () => {
  it("saem uma vez só e o preço volta em moedas", () => {
    const raw = JSON.parse(serializeSave(createInitialState())) as Record<string, unknown>;
    raw["coins"] = 100;
    raw["objects"] = [
      { id: "o1", kind: "cerca", col: 3, row: 3 },
      { id: "o2", kind: "cerca", col: 4, row: 3 },
      { id: "o3", kind: "porteira", col: 5, row: 3 },
    ];
    delete raw["fencesCleared"];
    const loaded = parseSave(JSON.stringify(raw))!;
    expect(loaded.objects.map((o) => o.kind)).toEqual(["porteira"]);
    expect(loaded.coins).toBe(100 + 2 * STRUCTURES.cerca.cost);
    const again = parseSave(serializeSave(loaded))!;
    expect(again.coins).toBe(loaded.coins);
    expect(STRUCTURES.cerca.hidden).toBe(true);
  });
});
