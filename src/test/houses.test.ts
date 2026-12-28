import { describe, expect, it } from "vitest";
import { STRUCTURES } from "@/game/data";
import { HOUSE_OF, HOUSES, capacity, freeSlots, shopRoomText } from "@/game/houses";
import {
  createInitialState,
  expandHouse,
  place,
  remove,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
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
    s = ok(expandHouse(s, id));
    expect(capacity(s, "aprisco")).toBe(HOUSES.aprisco.slots + HOUSES.aprisco.step);
    expect(s.coins).toBe(before - STRUCTURES.aprisco.cost * 0.5);
    s = ok(expandHouse(s, id));
    expect(expandHouse(s, id).ok).toBe(false);
    const back = parseSave(serializeSave(s));
    expect(back && capacity(back, "aprisco")).toBe(8);
  });

  it("não vende a casa se os bichos ficarem sem lugar", () => {
    let s = ok(place(rich(), "chiqueiro", 0, 0, 0));
    s = ok(place(s, "porco", 5, 5, 0));
    expect(remove(s, idOf(s, "chiqueiro")).ok).toBe(false);
    s = ok(place(s, "chiqueiro", 0, 3, 0));
    expect(remove(s, idOf(s, "chiqueiro")).ok).toBe(true);
  });
});
