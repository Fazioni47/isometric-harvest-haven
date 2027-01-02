import { describe, expect, it } from "vitest";
import {
  BAITS,
  FISHES,
  FISH_FIRST_XP,
  FISH_FUEL,
  FISH_TRIES,
  baitCost,
  fishOf,
  fishTries,
  isFishNight,
} from "@/game/data";
import { castLine, fuelNow, landFish, newGame } from "@/game/logic";

const T = 1_000_000;

describe("pescaria de lado no laguinho do fundo", () => {
  it("cada fundura tem o seu peixe, e a noite troca as espécies", () => {
    expect(fishOf(1, false)).toBe("lambari");
    expect(fishOf(2, false)).toBe("tilapia");
    expect(fishOf(3, false)).toBe("tucunare");
    expect(fishOf(1, true)).toBe("bagre");
    expect(fishOf(2, true)).toBe("traira");
    expect(fishOf(3, true)).toBe("pintado");
    expect(isFishNight(19)).toBe(true);
    expect(isFishNight(5)).toBe(true);
    expect(isFishNight(12)).toBe(false);
  });

  it("cada lançada gasta combustível, sem precisar de Lagoa", () => {
    const s = newGame(T);
    const res = castLine(s, T);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(fuelNow(res.state, T).fuel).toBe(fuelNow(s, T).fuel - FISH_FUEL);
    expect(res.state.coins).toBe(s.coins);
    const empty = { ...s, fuel: FISH_FUEL - 1, fuelAt: T };
    expect(castLine(empty, T).ok).toBe(false);
    expect(castLine(empty, T + 6_000).ok).toBe(true);
  });

  it("as iscas são pagas na lançada e mudam só ela", () => {
    const s = { ...newGame(T), coins: 100, cash: 2 };
    const res = castLine(s, T, ["minhoca", "anzol", "ceva"]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.coins).toBe(100 - BAITS.minhoca.coins - BAITS.anzol.coins);
    expect(res.state.cash).toBe(2 - BAITS.ceva.cash);
    expect(baitCost(["ceva"])).toEqual({ coins: 0, cash: 1 });
    expect(fishTries([])).toBe(FISH_TRIES);
    expect(fishTries(["anzol"])).toBe(FISH_TRIES + 2);
    // Sem dinheiro para a isca, não lança nem gasta combustível.
    expect(castLine({ ...s, cash: 0 }, T, ["ceva"]).ok).toBe(false);
    expect(castLine({ ...s, coins: 1 }, T, ["anzol"]).ok).toBe(false);
  });

  it("a isca nunca custa mais do que o maior peixe paga", () => {
    for (const b of Object.values(BAITS)) expect(b.coins).toBeLessThan(FISHES.tucunare.coins);
  });

  it("o primeiro de cada peixe entra no álbum com XP a mais", () => {
    const s = newGame(T);
    const a = landFish(s, "lambari");
    expect(a.ok && a.xp).toBe(FISHES.lambari.xp + FISH_FIRST_XP);
    expect(a.ok && a.state.fishBook?.lambari).toBe(1);
    if (!a.ok) return;
    const b = landFish(a.state, "lambari");
    expect(b.ok && b.xp).toBe(FISHES.lambari.xp);
    expect(b.ok && b.state.fishBook?.lambari).toBe(2);
    expect(b.ok && b.state.coins - a.state.coins).toBe(FISHES.lambari.coins);
  });
});
