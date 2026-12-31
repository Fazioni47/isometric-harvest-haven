import { describe, expect, it } from "vitest";
import { ASSETS } from "@/config/assetsConfig";
import { STRUCTURES } from "@/game/data";
import { capacity } from "@/game/houses";
import { LEVELED, levelArt, levelOf, nextLevel } from "@/game/levels";
import {
  createInitialState,
  finishWork,
  place,
  settleWorks,
  upgrade,
  waterSpeedup,
  yieldOf,
  type GameState,
  type Result,
} from "@/game/logic";
import { assetFor } from "@/game/worldLook";
import { parseSave, serializeSave } from "@/game/storage";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const rich = (level = 20): GameState => ({
  ...createInitialState(),
  coins: 100_000,
  cash: 10,
  level,
  xp: (100 * ((level - 1) * level)) / 2,
});
const idOf = (s: GameState, kind: string) => s.objects.find((o) => o.kind === kind)!.id;
const HOUR = 3_600_000;

describe("níveis das construções", () => {
  it("toda construção com níveis tem arte para os níveis 2 e 3", () => {
    for (const kind of LEVELED) {
      for (const lvl of [2, 3]) expect(ASSETS[levelArt(kind, lvl)]?.imageUrl).toMatch(/niveis/);
      expect(levelArt(kind, 1)).toBe(STRUCTURES[kind].asset);
    }
  });

  it("evoluir custa moedas, leva o tempo de obra e a construção rende mais depois", () => {
    let s = ok(place(rich(), "silo", 0, 0, 0));
    const id = idOf(s, "silo");
    const base = yieldOf(s.objects.find((o) => o.id === id)!).coins;
    const next = nextLevel(s.objects.find((o) => o.id === id)!)!;
    expect(next).toMatchObject({ level: 2, cost: STRUCTURES.silo.cost / 2, ms: HOUR });
    const before = s.coins;
    s = ok(upgrade(s, id, 0));
    expect(s.coins).toBe(before - next.cost);
    expect(parseSave(serializeSave(s))?.objects.find((o) => o.id === id)?.obra).toBe(HOUR);
    // Durante a obra continua no nível 1 e não dá para começar outra.
    expect(levelOf(s.objects.find((o) => o.id === id)!)).toBe(1);
    expect(upgrade(s, id, 1).ok).toBe(false);
    expect(settleWorks(s, HOUR - 1)).toBe(s);
    s = settleWorks(s, HOUR);
    const obj = s.objects.find((o) => o.id === id)!;
    expect(levelOf(obj)).toBe(2);
    expect(obj.obra).toBeUndefined();
    expect(yieldOf(obj).coins).toBe(Math.round(base * 1.5));
    expect(assetFor(obj, HOUR)).toBe("silo_n2");
    // A obra e o nível passam pelo save.
    const back = parseSave(serializeSave(s));
    expect(back && levelOf(back.objects.find((o) => o.id === id)!)).toBe(2);
  });

  it("o próximo nível pede nível do jogador e o 3 é o máximo", () => {
    let s = ok(place(rich(5), "poco", 0, 0, 0));
    const id = idOf(s, "poco");
    expect(upgrade(s, id, 0).ok).toBe(true);
    s = settleWorks(ok(upgrade(s, id, 0)), Number.MAX_SAFE_INTEGER);
    const r = upgrade(s, id, 0);
    expect(r.ok).toBe(false);
    expect(nextLevel(s.objects.find((o) => o.id === id)!)?.needs).toBe(STRUCTURES.poco.level + 5);
    s = { ...s, level: 20 };
    s = settleWorks(ok(upgrade(s, id, 0)), Number.MAX_SAFE_INTEGER);
    expect(levelOf(s.objects.find((o) => o.id === id)!)).toBe(3);
    expect(nextLevel(s.objects.find((o) => o.id === id)!)).toBeNull();
  });

  it("uma Nota Verde termina a obra na hora", () => {
    let s = ok(place(rich(), "caixa_dagua", 0, 0, 0));
    const id = idOf(s, "caixa_dagua");
    const slow = waterSpeedup(s);
    s = ok(upgrade(s, id, 0));
    s = ok(finishWork(s, id, 10));
    expect(s.cash).toBe(9);
    expect(levelOf(s.objects.find((o) => o.id === id)!)).toBe(2);
    expect(waterSpeedup(s)).toBeGreaterThan(slow);
  });

  it("casas de bichos ganham vagas por nível", () => {
    let s = ok(place(rich(), "curral", 0, 0, 0));
    const id = idOf(s, "curral");
    const cap = capacity(s, "curral");
    s = settleWorks(ok(upgrade(s, id, 0)), Number.MAX_SAFE_INTEGER);
    s = settleWorks(ok(upgrade(s, id, 0)), Number.MAX_SAFE_INTEGER);
    expect(capacity(s, "curral")).toBe(cap + 4);
  });
});
