import { describe, expect, it } from "vitest";
import { EXPANSIONS, LEGACY_SIZE, START_SIZE } from "@/game/data";
import {
  buyExpansion,
  canOccupy,
  createInitialState,
  nextExpansion,
  place,
  plow,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};

describe("expansão de terreno", () => {
  it("quem começa agora tem 10x10", () => {
    const s = createInitialState();
    expect(s.size).toBe(START_SIZE);
    expect(canOccupy(s, 9, 9, 1, 1)).toBe(true);
    expect(canOccupy(s, 10, 9, 1, 1)).toBe(false);
  });

  it("cresce nas bordas sem mover nada, pedindo nível e moedas", () => {
    let s = ok(plow({ ...createInitialState(), coins: 20_000 }, 3, 4));
    expect(buyExpansion(s).ok).toBe(false);
    s = { ...s, xp: 1_000_000, level: 20 };
    for (const e of EXPANSIONS) {
      expect(nextExpansion(s)?.size).toBe(e.size);
      const coins = s.coins;
      s = ok(buyExpansion(s));
      expect(s.size).toBe(e.size);
      expect(s.coins).toBe(coins - e.cost);
      expect(s.objects[0]).toMatchObject({ col: 3, row: 4 });
    }
    expect(nextExpansion(s)).toBeNull();
    expect(buyExpansion(s).ok).toBe(false);
    expect(ok(place(s, "cerca", 17, 17, 0)).objects).toHaveLength(2);
  });

  it("fazendas antigas continuam 12x12, e o tamanho vai no save", () => {
    const old = JSON.parse(serializeSave(createInitialState())) as Record<string, unknown>;
    delete old["size"];
    expect(parseSave(JSON.stringify(old))!.size).toBe(LEGACY_SIZE);
    const big = { ...createInitialState(), size: 16 };
    expect(parseSave(serializeSave(big))!.size).toBe(16);
  });
});

describe("fazenda nova já montada", () => {
  it("começa com terra arada, trigo pronto, morango crescendo e bichos", async () => {
    const { newGame, cropProgress, harvest, countReady, tutorialStep } =
      await import("@/game/logic");
    const now = 1_000_000;
    const s = newGame(now);
    const plots = s.objects.filter((o) => o.kind === "plot");
    expect(plots).toHaveLength(6);
    expect(plots.filter((o) => o.crop === "trigo" && cropProgress(o, now) >= 1)).toHaveLength(2);
    expect(plots.filter((o) => o.crop === "morango" && cropProgress(o, now) < 1)).toHaveLength(2);
    expect(plots.filter((o) => !o.crop)).toHaveLength(2);
    expect(s.objects.map((o) => o.kind)).toEqual(
      expect.arrayContaining(["galinha", "ovelha", "laranjeira", "feno"]),
    );
    expect(countReady(s, now)).toBe(2);
    expect(tutorialStep(s)).toBe("colher");
    // Não murcha logo no começo, mesmo sem colher.
    expect(harvest(s, plots[0]!.id, now + 20 * 60 * 1000, 1).ok).toBe(true);
    expect(s.stats.plowed).toBe(0);
    expect(new Set(s.objects.map((o) => o.id)).size).toBe(s.objects.length);
    expect(s.nextId).toBe(s.objects.length + 1);
  });
});
