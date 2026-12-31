import { describe, expect, it } from "vitest";
import { FISHES, FISH_FUEL, fishForStop } from "@/game/data";
import { castLine, fuelNow, landFish, newGame, type GameState } from "@/game/logic";

const T = 1_000_000;
const withPond = (s: GameState): GameState => ({
  ...s,
  objects: [
    ...s.objects,
    { ...s.objects[0]!, id: "lago", kind: "lagoa", col: 9, row: 9, crop: null, plantedAt: null },
  ],
});

describe("pescaria na lagoa", () => {
  it("a barra dá o peixe pelo acerto: dourado no meio, escapa nas pontas", () => {
    expect(fishForStop(0.5)).toBe("tucunare");
    expect(fishForStop(0.54)).toBe("tucunare");
    expect(fishForStop(0.4)).toBe("tilapia");
    expect(fishForStop(0.8)).toBe("lambari");
    expect(fishForStop(0.1)).toBeNull();
    expect(fishForStop(1)).toBeNull();
  });

  it("sem lagoa não pesca; com lagoa cada lançada gasta combustível", () => {
    const s = newGame(T);
    expect(castLine(s, T).ok).toBe(false);
    const res = castLine(withPond(s), T);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(fuelNow(res.state, T).fuel).toBe(fuelNow(s, T).fuel - FISH_FUEL);
    expect(res.state.coins).toBe(s.coins);
  });

  it("sem combustível suficiente a vara espera", () => {
    const s = { ...withPond(newGame(T)), fuel: FISH_FUEL - 1, fuelAt: T };
    expect(castLine(s, T).ok).toBe(false);
    expect(castLine(s, T + 6_000).ok).toBe(true);
  });

  it("o peixe paga pouco: mesmo o Tucunaré vale menos que um trigo", () => {
    const s = newGame(T);
    const res = landFish(s, "tucunare");
    expect(res.ok && res.state.coins - s.coins).toBe(FISHES.tucunare.coins);
    expect(FISHES.tucunare.coins).toBeLessThan(35);
    expect(FISHES.lambari.coins).toBeLessThan(FISHES.tilapia.coins);
    expect(FISHES.tilapia.coins).toBeLessThan(FISHES.tucunare.coins);
  });
});
