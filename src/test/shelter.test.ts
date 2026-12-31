import { describe, expect, it } from "vitest";
import { EGGS, FOAL_CHANCE, SHELTERS, STRUCTURES } from "@/game/data";
import {
  collect,
  cycleMs,
  createInitialState,
  eggFor,
  settleWorks,
  upgrade,
  houseAnimal,
  place,
  produceProgress,
  releaseAnimal,
  type FarmObject,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
/** Evolui e termina a obra na hora (com um Celeiro no máximo, que libera qualquer nível). */
const evolve = (s: GameState, id: string): Result => {
  const barn: FarmObject = {
    id: "celeiro-teste",
    kind: "celeiro",
    col: 90,
    row: 90,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: null,
    watered: false,
    up: 9,
  };
  const withBarn = s.objects.some((o) => o.kind === "celeiro")
    ? s
    : { ...s, objects: [...s.objects, barn] };
  const r = upgrade(withBarn, id, 0);
  if (!r.ok) return r;
  const done = settleWorks(r.state, Number.MAX_SAFE_INTEGER);
  return { ...r, state: { ...done, objects: done.objects.filter((o) => o.id !== barn.id) } };
};
const rich = (): GameState => ({
  ...createInitialState(),
  coins: 50_000,
  xp: 1_000_000,
  level: 20,
});
const idOf = (s: GameState, kind: string) => s.objects.find((o) => o.kind === kind)!.id;

describe("galinheiro e estábulo", () => {
  it("recolhe aves, libera o quadrado e solta de volta", () => {
    let s = ok(place(rich(), "galinheiro", 0, 0, 0));
    s = ok(place(s, "galinha", 5, 5, 0));
    s = ok(place(s, "curral", 2, 2, 0));
    s = ok(place(s, "vaca", 6, 6, 0));
    const coop = idOf(s, "galinheiro");
    expect(houseAnimal(s, coop, idOf(s, "vaca"), 0).ok).toBe(false);
    s = ok(houseAnimal(s, coop, idOf(s, "galinha"), 0));
    expect(s.objects.some((o) => o.kind === "galinha")).toBe(false);
    expect(s.objects.find((o) => o.id === coop)!.housed).toEqual(["galinha"]);
    s = ok(releaseAnimal(s, coop, 0, 10));
    expect(s.objects.find((o) => o.id === coop)!.housed).toEqual([]);
    expect(s.objects.filter((o) => o.kind === "galinha")).toHaveLength(1);
  });

  it("respeita as vagas", () => {
    let s = ok(place(rich(), "estabulo", 0, 0, 0));
    const stable = idOf(s, "estabulo");
    s = ok(evolve(s, stable));
    for (let i = 0; i < SHELTERS.estabulo!.slots + 1; i++) s = ok(place(s, "cavalo", 3 + i, 5, 0));
    const horses = s.objects.filter((o) => o.kind === "cavalo").map((o) => o.id);
    for (const id of horses.slice(0, 4)) s = ok(houseAnimal(s, stable, id, 0));
    expect(houseAnimal(s, stable, horses[4]!, 0).ok).toBe(false);
  });

  it("coleta soma os bichos e sorteia o Ovo Misterioso", () => {
    let s = ok(place(rich(), "galinheiro", 0, 0, 0));
    s = ok(place(s, "galinha", 5, 5, 0));
    s = ok(place(s, "pato", 6, 5, 0));
    const coop = idOf(s, "galinheiro");
    s = ok(houseAnimal(s, coop, idOf(s, "galinha"), 0));
    s = ok(houseAnimal(s, coop, idOf(s, "pato"), 0));
    const every = cycleMs(s.objects.find((o) => o.id === coop)!);
    expect(
      produceProgress(
        s.objects.find((o) => o.id === coop)!,
        every - 1,
      ),
    ).toBeLessThan(1);
    const res = collect(s, coop, every, 0.999);
    const base =
      STRUCTURES.galinheiro.produce!.coins +
      STRUCTURES.galinha.produce!.coins +
      STRUCTURES.pato.produce!.coins;
    expect(res.ok && res.egg).toBe("bronze");
    expect(res.ok && res.coins).toBe(base + EGGS.find((e) => e.tier === "bronze")!.coins);
    expect(eggFor(0.001)).toBe("platina");
    expect(eggFor(0.05)).toBe("ouro");
    expect(eggFor(0.2)).toBe("prata");
  });

  it("o estábulo pode ganhar um potrinho", () => {
    let s = ok(place(rich(), "estabulo", 0, 0, 0));
    s = ok(place(s, "cavalo", 5, 5, 0));
    const stable = idOf(s, "estabulo");
    s = ok(houseAnimal(s, stable, idOf(s, "cavalo"), 0));
    const res = collect(
      s,
      stable,
      cycleMs(s.objects.find((o) => o.id === stable)!),
      FOAL_CHANCE / 2,
    );
    expect(res.ok && res.foal).toBe(true);
    expect(ok(res).objects.find((o) => o.id === stable)!.housed).toEqual(["cavalo", "potrinho"]);
  });

  it("os bichos guardados vão no save", () => {
    let s = ok(place(rich(), "galinheiro", 0, 0, 0));
    s = ok(place(s, "ganso", 5, 5, 0));
    const coop = idOf(s, "galinheiro");
    s = ok(houseAnimal(s, coop, idOf(s, "ganso"), 0));
    const loaded = parseSave(serializeSave(s))!;
    expect(loaded.objects.find((o) => o.id === coop)!.housed).toEqual(["ganso"]);
  });
});
