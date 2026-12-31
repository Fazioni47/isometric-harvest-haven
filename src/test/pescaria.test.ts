import { describe, expect, it } from "vitest";
import { FISHES, FISH_FIRST_XP, FISH_FUEL, fishForStop, isFishNight } from "@/game/data";
import { castLine, fuelNow, landFish, newGame } from "@/game/logic";

const T = 1_000_000;

describe("pescaria no laguinho do fundo", () => {
  it("a barra dá o peixe pelo acerto, e a noite troca as espécies", () => {
    expect(fishForStop(0.5, false)).toBe("tucunare");
    expect(fishForStop(0.4, false)).toBe("tilapia");
    expect(fishForStop(0.8, false)).toBe("lambari");
    expect(fishForStop(0.5, true)).toBe("pintado");
    expect(fishForStop(0.6, true)).toBe("traira");
    expect(fishForStop(0.2, true)).toBe("bagre");
    expect(fishForStop(0.1, false)).toBeNull();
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
    const empty = { ...s, fuel: FISH_FUEL - 1, fuelAt: T };
    expect(castLine(empty, T).ok).toBe(false);
    expect(castLine(empty, T + 6_000).ok).toBe(true);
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
