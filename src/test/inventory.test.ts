import { describe, expect, it } from "vitest";
import { HOUSES, hasRoomFor } from "@/game/houses";
import {
  createInitialState,
  settleWorks,
  upgrade,
  place,
  placeStored,
  plow,
  store,
  storedKinds,
  storedOf,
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

describe("baú (inventário)", () => {
  it("guarda um item sem vender e coloca de volta em outro lugar", () => {
    let s = ok(place(rich(), "laranjeira", 2, 2, 0));
    const coins = s.coins;
    const id = idOf(s, "laranjeira");
    s = ok(store(s, id));
    expect(s.coins).toBe(coins);
    expect(s.objects.some((o) => o.kind === "laranjeira")).toBe(false);
    expect(storedKinds(s)).toEqual([{ kind: "laranjeira", count: 1 }]);
    s = ok(placeStored(s, "laranjeira", 6, 6));
    const back = s.objects.find((o) => o.id === id)!;
    expect([back.col, back.row]).toEqual([6, 6]);
    expect(storedOf(s)).toHaveLength(0);
    expect(s.coins).toBe(coins);
  });

  it("canteiro não vai para o baú e só coloca onde cabe", () => {
    let s = ok(plow(rich(), 0, 0));
    expect(store(s, idOf(s, "plot")).ok).toBe(false);
    s = ok(place(s, "feno", 3, 3, 0));
    s = ok(store(s, idOf(s, "feno")));
    expect(placeStored(s, "feno", 0, 0).ok).toBe(false);
    expect(placeStored(s, "laranjeira", 5, 5).ok).toBe(false);
  });

  it("casa de bicho cheia não vai para o baú, e a ampliação volta junto", () => {
    let s = ok(place(rich(), "coelheira", 0, 0, 0));
    s = ok(evolve(s, idOf(s, "coelheira")));
    s = ok(place(s, "coelho", 5, 5, 0));
    expect(store(s, idOf(s, "coelheira")).ok).toBe(false);
    s = ok(store(s, idOf(s, "coelho")));
    s = ok(store(s, idOf(s, "coelheira")));
    expect(hasRoomFor(s, "coelho")).toBe(false);
    s = ok(placeStored(s, "coelheira", 0, 0));
    expect(s.objects.find((o) => o.kind === "coelheira")!.up).toBe(1);
    expect(HOUSES.coelheira.slots).toBeGreaterThan(0);
    s = ok(placeStored(s, "coelho", 7, 7));
  });

  it("Estufa guardada continua sendo a única do sítio", () => {
    let s = ok(place(rich(), "estufa", 0, 0, 0));
    s = ok(store(s, idOf(s, "estufa")));
    expect(place(s, "estufa", 4, 4, 0).ok).toBe(false);
    s = ok(placeStored(s, "estufa", 4, 4));
    expect(s.objects.filter((o) => o.kind === "estufa")).toHaveLength(1);
  });

  it("o baú fica salvo", () => {
    let s = ok(place(rich(), "laranjeira", 2, 2, 0));
    s = ok(store(s, idOf(s, "laranjeira")));
    const loaded = parseSave(serializeSave(s))!;
    expect(storedKinds(loaded)).toEqual([{ kind: "laranjeira", count: 1 }]);
    expect(loaded.nextId).toBeGreaterThanOrEqual(s.nextId);
    // Saves antigos, sem baú, abrem normalmente.
    const { stored: _stored, ...rest } = s;
    const old = parseSave(serializeSave(rest))!;
    expect(storedOf(old)).toHaveLength(0);
  });
});
