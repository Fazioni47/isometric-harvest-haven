import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANIMAL_PRODUCTION, CASH_PRICE, STRUCTURES } from "@/game/data";
import { HOUSE_OF, HOUSES, capacity, freeSlots, shopRoomText } from "@/game/houses";
import {
  collect,
  createInitialState,
  settleWorks,
  upgrade,
  place,
  remove,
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

describe("casas dos bichos", () => {
  it("todo bicho da loja tem casa, menos a colmeia, e as casas existem", () => {
    for (const def of Object.values(STRUCTURES)) {
      if (def.tab !== "animais" || def.id === "colmeia" || def.id === "galinheiro") continue;
      expect(HOUSE_OF[def.id], def.id).toBeDefined();
    }
    for (const house of Object.keys(HOUSES))
      expect(STRUCTURES[house as keyof typeof STRUCTURES]).toBeDefined();
    expect(STRUCTURES.galinheiro.level).toBe(1);
  });

  it("na loja, casas dos bichos e a colmeia ficam em Construções; em Animais, só bichos", () => {
    const shelf = (id: keyof typeof STRUCTURES) => STRUCTURES[id].shop ?? STRUCTURES[id].tab;
    for (const house of Object.keys(HOUSES))
      expect(shelf(house as keyof typeof STRUCTURES), house).toBe("construcoes");
    expect(shelf("colmeia")).toBe("construcoes");
    for (const def of Object.values(STRUCTURES))
      if (shelf(def.id) === "animais") expect(HOUSE_OF[def.id], def.id).toBeDefined();
  });

  it("sem casa não compra o bicho; com casa compra até encher", () => {
    let s = rich();
    const no = place(s, "coelho", 5, 5, 0);
    expect(no.ok).toBe(false);
    expect(!no.ok && no.reason).toContain("Coelheira");
    expect(shopRoomText(s, "coelho")).toBe("Precisa de Coelheira");
    s = ok(place(s, "coelheira", 0, 0, 0));
    for (let i = 0; i < HOUSES.coelheira.slots; i++) s = ok(place(s, "coelho", 3 + i, 6, 0));
    expect(freeSlots(s, "coelheira")).toBe(0);
    expect(place(s, "coelho_marrom", 3, 8, 0).ok).toBe(false);
  });

  it("ampliar dá mais vagas e cobra moedas, até o máximo", () => {
    let s = ok(place(rich(), "aprisco", 0, 0, 0));
    const id = idOf(s, "aprisco");
    const before = s.coins;
    s = ok(evolve(s, id));
    expect(capacity(s, "aprisco")).toBe(HOUSES.aprisco.slots + HOUSES.aprisco.step);
    expect(s.coins).toBe(before - STRUCTURES.aprisco.cost * 0.5);
    s = ok(evolve(s, id));
    s = ok(evolve(s, id));
    // O nível 5 do Aprisco pede o Silo no nível 4.
    expect(evolve(s, id).ok).toBe(false);
    const back = parseSave(serializeSave(s));
    expect(back && capacity(back, "aprisco")).toBe(9);
  });

  it("o relógio do bicho é real: passa no save e o ciclo recomeça do zero na coleta", () => {
    const t0 = 1_800_000_000_000;
    let s = ok(place(rich(), "galinheiro", 0, 0, t0));
    s = ok(place(s, "galinha", 5, 5, t0));
    const hen = idOf(s, "galinha");
    const back = parseSave(serializeSave(s))!;
    const day = 24 * 3_600_000;
    expect(collect(back, hen, t0 + day - 1000).ok).toBe(false);
    const res = collect(back, hen, t0 + day);
    expect(res.ok && res.coins).toBe(ANIMAL_PRODUCTION.galinha!.coins);
    expect(res.ok && res.xp).toBe(ANIMAL_PRODUCTION.galinha!.xp);
    expect(ok(res).objects.find((o) => o.id === hen)!.lastCollect).toBe(t0 + day);
  });

  it("ícones de produto e artes dos bichos novos existem", () => {
    for (const a of Object.values(ANIMAL_PRODUCTION))
      expect(existsSync(`public${a!.icon}`), a!.icon).toBe(true);
    for (const n of ["pavao", "bufalo", "lhama"])
      expect(existsSync(`public/sitio-arte/v2/${n}.webp`), n).toBe(true);
  });

  it("a avestruz custa Notas Verdes", () => {
    const s = ok(place({ ...rich(), cash: 10 }, "galinheiro", 0, 0, 0));
    expect(place({ ...s, cash: 2 }, "avestruz", 5, 5, 0).ok).toBe(false);
    const r = ok(place(s, "avestruz", 5, 5, 0));
    expect(r.cash).toBe(s.cash - CASH_PRICE.avestruz!);
  });

  it("não vende a casa se os bichos ficarem sem lugar", () => {
    let s = ok(place(rich(), "chiqueiro", 0, 0, 0));
    s = ok(place(s, "porco", 5, 5, 0));
    expect(remove(s, idOf(s, "chiqueiro")).ok).toBe(false);
    s = ok(place(s, "chiqueiro", 0, 3, 0));
    expect(remove(s, idOf(s, "chiqueiro")).ok).toBe(true);
  });
});
