import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { emptyExtras, extrasOf } from "@/game/fx";
import { claimTrophy, createInitialState, type GameState } from "@/game/logic";
import { parseSave } from "@/game/storage";
import { TROPHIES, trophiesReady, trophyIcon, trophyTier, trophyValue } from "@/game/trophies";

describe("mural de troféus", () => {
  it("tem 100 troféus, cada um com desenho e 3 metas crescentes", () => {
    expect(TROPHIES).toHaveLength(100);
    expect(new Set(TROPHIES.map((t) => t.id)).size).toBe(100);
    for (const t of TROPHIES) {
      expect(existsSync(`public${trophyIcon(t.id)}`)).toBe(true);
      expect(t.tiers[0]).toBeLessThan(t.tiers[1]);
      expect(t.tiers[1]).toBeLessThan(t.tiers[2]);
    }
    expect(existsSync("public/sitio-arte/trofeus/prateleira.webp")).toBe(true);
  });

  it("conta o que o jogador já fez e paga bronze, prata e ouro um de cada vez", () => {
    const base = createInitialState();
    const s: GameState = {
      ...base,
      stats: { ...base.stats, harvested: { ...base.stats.harvested, trigo: 1000 } },
      extras: emptyExtras(0),
    };
    const t = TROPHIES.find((x) => x.id === "colheita_trigo")!;
    expect(trophyValue(s, t.metric)).toBe(1000);
    expect(trophyTier(s, t)).toBe(3);
    expect(trophiesReady(s)).toBeGreaterThan(0);
    let cur = s;
    const prizes: number[] = [];
    for (let i = 0; i < 3; i++) {
      const r = claimTrophy(cur, t.id);
      if (!r.ok) throw new Error(r.reason);
      prizes.push(r.coins);
      cur = r.state;
    }
    expect(prizes).toEqual([100, 300, 800]);
    expect(cur.cash).toBe(s.cash + 1);
    expect(claimTrophy(cur, t.id).ok).toBe(false);
    expect(extrasOf(parseSave(JSON.stringify(cur))!).trophies[t.id]).toBe(3);
  });

  it("não paga antes da meta", () => {
    const s = { ...createInitialState(), extras: emptyExtras(0) };
    expect(claimTrophy(s, "peixes").ok).toBe(false);
  });
});
