import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HYBRID_ART } from "@/config/sitioArt";
import { CROPS, CROP_ORDER, STRUCTURES, xpForLevel } from "@/game/data";
import {
  ESTUFA_COST,
  ESTUFA_LEVEL,
  HYBRIDS,
  parseCrossBook,
  parseCrossSlot,
  HYBRID_ORDER,
  isHybrid,
  recipeFor,
  type ParentId,
} from "@/game/cross";
import {
  canCollect,
  collect,
  countReady,
  createInitialState,
  crossParents,
  place,
  startCross,
  type GameState,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";
import { hasRoomFor } from "@/game/houses";

const T0 = 1_000_000;

const growOf = (p: ParentId) => (isHybrid(p) ? HYBRIDS[p].growMs : CROPS[p].growMs);
const xpOf = (p: ParentId) => (isHybrid(p) ? HYBRIDS[p].xp : CROPS[p].xp);
const coinsOf = (p: ParentId) => (isHybrid(p) ? HYBRIDS[p].coins : CROPS[p].coins);
const xpPerHour = (xp: number, ms: number) => xp / (ms / 3_600_000);

/** Fazenda no nível pedido, com moedas, uma Estufa e as plantas comuns já colhidas. */
function farm(level = 12): { state: GameState; id: string } {
  let state: GameState = {
    ...createInitialState(),
    level,
    xp: xpForLevel(level),
    coins: 100_000,
  };
  state = {
    ...state,
    stats: {
      ...state.stats,
      harvested: Object.fromEntries(
        CROP_ORDER.map((c) => [c, 3]),
      ) as GameState["stats"]["harvested"],
    },
  };
  const res = place(state, "estufa", 0, 0, T0);
  if (!res.ok) throw new Error(res.reason);
  const id = res.state.objects.find((o) => o.kind === "estufa")!.id;
  return { state: res.state, id };
}

describe("Estufa do Cruzamento: receitas", () => {
  it("a Estufa está na loja de construções, 2x2, no nível e preço combinados", () => {
    const def = STRUCTURES.estufa;
    expect(def.tab).toBe("construcoes");
    expect(def.w).toBe(2);
    expect(def.level).toBe(ESTUFA_LEVEL);
    expect(def.cost).toBe(ESTUFA_COST);
    expect(def.produce).toBeUndefined();
  });

  it("cada dupla vira uma híbrida só, e as plantas de origem existem", () => {
    const seen = new Set<string>();
    for (const id of HYBRID_ORDER) {
      const [a, b] = HYBRIDS[id].parents;
      expect(a).not.toBe(b);
      expect(a in CROPS || isHybrid(a)).toBe(true);
      expect(b in CROPS || isHybrid(b)).toBe(true);
      const key = [a, b].sort().join("+");
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      expect(recipeFor(a, b)?.id).toBe(id);
      expect(recipeFor(b, a)?.id).toBe(id);
    }
    expect(HYBRID_ORDER.length).toBe(Object.keys(HYBRIDS).length);
    expect(recipeFor("trigo", "melancia")).toBeNull();
  });

  it("toda híbrida tem desenho guardado", () => {
    for (const id of HYBRID_ORDER) {
      const url = HYBRID_ART[id];
      expect(url, id).toBeDefined();
      expect(existsSync(`public${url}`), url).toBe(true);
    }
  });

  it("libera depois das plantas de origem", () => {
    for (const id of HYBRID_ORDER) {
      const def = HYBRIDS[id];
      expect(def.level).toBeGreaterThanOrEqual(ESTUFA_LEVEL);
      for (const p of def.parents) {
        const lv = isHybrid(p) ? HYBRIDS[p].level : CROPS[p].level;
        expect(def.level, `${id} x ${p}`).toBeGreaterThanOrEqual(lv);
      }
    }
  });

  it("uma colheita rende mais que as duas plantas de origem juntas", () => {
    for (const id of HYBRID_ORDER) {
      const [a, b] = HYBRIDS[id].parents;
      expect(HYBRIDS[id].xp, id).toBeGreaterThan(xpOf(a) + xpOf(b));
      expect(HYBRIDS[id].coins, id).toBeGreaterThan(coinsOf(a) + coinsOf(b));
      // E paga o cruzamento com folga.
      expect(HYBRIDS[id].coins, id).toBeGreaterThan(HYBRIDS[id].cost * 2);
    }
  });

  it("não vira o jeito mais rápido de subir de nível", () => {
    // Melhor XP por hora de um canteiro é o do Morango (14 XP + 1 de arar em 30 min = 30/h).
    const bestPlot = Math.max(
      ...CROP_ORDER.map((c) => xpPerHour(CROPS[c].xp + 1, CROPS[c].growMs)),
    );
    for (const id of HYBRID_ORDER) {
      const def = HYBRIDS[id];
      const rate = xpPerHour(def.xp, def.growMs);
      expect(rate, id).toBeLessThan(bestPlot);
      if (!def.legendary) {
        // Comuns: no máximo a média das duas plantas de origem (pela conta de 1,25x).
        const [a, b] = def.parents;
        const parentsRate = xpPerHour(xpOf(a) + xpOf(b), growOf(a) + growOf(b));
        expect(rate, id).toBeLessThanOrEqual(parentsRate * 1.01);
      }
    }
  });
});

describe("Estufa do Cruzamento: no jogo", () => {
  it("só 1 por sítio", () => {
    const { state } = farm();
    expect(hasRoomFor(state, "estufa")).toBe(false);
    const res = place(state, "estufa", 4, 4, T0);
    expect(res.ok).toBe(false);
  });

  it("cruza, cresce, fica pronta e entra no álbum na primeira colheita", () => {
    const { state, id } = farm();
    const coins = state.coins;
    const res = startCross(state, id, "trigo", "milho", T0);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.coins).toBe(coins - HYBRIDS.espiga_dourada.cost);
    const estufa = () => res.state.objects.find((o) => o.id === id)!;
    expect(estufa().cross?.hybrid).toBe("espiga_dourada");
    expect(canCollect(res.state, estufa(), T0 + HYBRIDS.espiga_dourada.growMs - 1)).toBe(false);
    const done = T0 + HYBRIDS.espiga_dourada.growMs;
    expect(canCollect(res.state, estufa(), done)).toBe(true);
    expect(countReady(res.state, done)).toBe(1);

    const busy = startCross(res.state, id, "espinafre", "trigo", T0);
    expect(busy.ok).toBe(false);

    const got = collect(res.state, id, done);
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.coins).toBe(HYBRIDS.espiga_dourada.coins);
    expect(got.xp).toBe(HYBRIDS.espiga_dourada.xp);
    expect(got.note).toContain("Descoberta nova");
    expect(got.state.cross?.found).toEqual(["espiga_dourada"]);
    expect(got.state.cross?.harvested.espiga_dourada).toBe(1);
    expect(got.state.objects.find((o) => o.id === id)!.cross).toBeUndefined();
    // A híbrida colhida já pode ser usada para cruzar.
    expect(crossParents(got.state)).toContain("espiga_dourada");

    // A segunda vez não é mais descoberta.
    const again = startCross(got.state, id, "milho", "trigo", done);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    const second = collect(again.state, id, done + HYBRIDS.espiga_dourada.growMs);
    expect(second.ok && second.note).not.toContain("Descoberta nova");
    expect(second.ok && second.state.cross?.found).toEqual(["espiga_dourada"]);
  });

  it("só aceita plantas já colhidas, duplas que cruzam e o nível certo", () => {
    const { state, id } = farm(5);
    const fresh: GameState = {
      ...state,
      stats: { ...state.stats, harvested: { ...state.stats.harvested, cenoura: 0 } },
    };
    expect(startCross(fresh, id, "morango", "cenoura", T0).ok).toBe(false);
    expect(startCross(state, id, "trigo", "melancia", T0).ok).toBe(false);
    expect(startCross(state, id, "trigo", "trigo", T0).ok).toBe(false);
    // Fruta de Fogo é do nível 9.
    expect(startCross(state, id, "tomate", "girassol", T0).ok).toBe(false);
    // Lendária pede as híbridas colhidas.
    const lv = farm(12);
    expect(startCross(lv.state, lv.id, "espiga_dourada", "espiga_verde", T0).ok).toBe(false);
    const poor = { ...state, coins: 0 };
    expect(startCross(poor, id, "espinafre", "trigo", T0).ok).toBe(false);
  });

  it("o save guarda o cruzamento e o álbum; saves antigos abrem sem nada", () => {
    const { state, id } = farm();
    const res = startCross(state, id, "espinafre", "trigo", T0);
    if (!res.ok) throw new Error(res.reason);
    const withBook: GameState = {
      ...res.state,
      cross: { found: ["espiga_verde"], harvested: { espiga_verde: 2 } },
    };
    const loaded = parseSave(serializeSave(withBook))!;
    expect(loaded.objects.find((o) => o.id === id)!.cross).toEqual({
      hybrid: "espiga_verde",
      startedAt: T0,
    });
    expect(loaded.cross).toEqual({ found: ["espiga_verde"], harvested: { espiga_verde: 2 } });

    const old = JSON.parse(serializeSave(createInitialState())) as Record<string, unknown>;
    delete old["cross"];
    const opened = parseSave(JSON.stringify(old))!;
    expect(opened).not.toBeNull();
    expect(opened.cross).toBeUndefined();
    expect(crossParents(opened)).toEqual([]);
  });

  it("ids da primeira versão viram as híbridas novas", () => {
    expect(parseCrossSlot({ hybrid: "maca_cristal", startedAt: 1 })).toEqual({
      hybrid: "moranguinha_gigante",
      startedAt: 1,
    });
    expect(
      parseCrossBook({ found: ["maca_vento", "espiga_verde"], harvested: { maca_vento: 2 } }),
    ).toEqual({ found: ["espiga_verde"], harvested: { espiga_verde: 2 } });
  });
});
