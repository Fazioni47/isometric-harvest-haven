import { describe, expect, it } from "vitest";
import {
  CROPS,
  DAILY_REWARDS,
  GOLDEN_MULTIPLIER,
  VISIBLE_ORDERS,
  convertLegacyXp,
} from "@/game/data";
import {
  canClaimDaily,
  claimDaily,
  comboBonus,
  createInitialState,
  deliverOrder,
  goldenChance,
  harvest,
  makeOrder,
  swapOrder,
  type FarmObject,
  type GameState,
  type Result,
} from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

const plot = (n: number): FarmObject => ({
  id: `o${n}`,
  kind: "plot",
  col: n,
  row: 0,
  flip: false,
  crop: "trigo",
  plantedAt: 0,
  lastCollect: null,
  watered: false,
});
const farm = (plots = 12): GameState => ({
  ...createInitialState(),
  size: 12,
  // As plantas só começam a contar o tempo para murchar no início do teste.
  witherSince: 100_000,
  objects: Array.from({ length: plots }, (_, i) => plot(i)),
  nextId: plots + 1,
});
function must(res: Result) {
  if (!res.ok) throw new Error(res.reason);
  return res;
}
const T = CROPS.trigo.growMs + 100_000;

describe("sequência, sorte e maestria", () => {
  it("colheitas emendadas rendem mais e a pausa recomeça a sequência", () => {
    const a = must(harvest(farm(), "o0", T));
    const b = must(harvest(a.state, "o1", T + 1_000));
    // +1% por colheita emendada: 35 x 1,01 arredonda para 35.
    expect([a.coins, b.coins]).toEqual([35, 35]);
    expect(b.state.combo).toBe(2);
    const c = must(harvest(b.state, "o2", T + 10_000));
    expect(c.state.combo).toBe(1);
    expect(c.state.stats.bestCombo).toBe(2);
    expect(comboBonus(500)).toBe(0.1);
  });

  it("colheita dourada triplica as moedas e o espantalho dobra a chance", () => {
    const s = farm();
    const res = must(harvest(s, "o0", T, 0));
    expect(res.golden).toBe(true);
    expect(res.coins).toBe(CROPS.trigo.coins * GOLDEN_MULTIPLIER);
    const lucky: GameState = {
      ...s,
      objects: [...s.objects, { ...plot(20), kind: "espantalho", crop: null }],
    };
    expect(goldenChance(lucky)).toBeCloseTo(goldenChance(s) * 2);
  });

  it("a 25ª colheita dá uma estrela e 1 Nota Verde", () => {
    const s = farm();
    s.stats.harvested.trigo = 24;
    const res = must(harvest(s, "o0", T));
    expect(res.mastery).toBe(1);
    expect(res.state.cash).toBe(s.cash + 1);
  });
});

describe("pedidos dos vizinhos", () => {
  it("só pedem culturas liberadas no nível do jogador", () => {
    for (let level = 1; level <= 12; level++) {
      for (let id = 1; id <= 60; id++) {
        const order = makeOrder(id, level);
        for (const i of order.items) expect(CROPS[i.crop].level).toBeLessThanOrEqual(level);
        expect(new Set(order.items.map((i) => i.crop)).size).toBe(order.items.length);
      }
    }
  });

  it("colher preenche o pedido, entregar paga e chega outro no lugar", () => {
    let s = farm();
    const order = s.orders[0];
    if (!order) throw new Error("sem pedido");
    expect(deliverOrder(s, order.id).ok).toBe(false);
    // Um canteiro pronto para cada colheita que o pedido pede.
    const crops = order.items.flatMap((i) => Array.from({ length: i.need }, () => i.crop));
    s = {
      ...s,
      objects: crops.map((crop, i) => ({ ...plot(i), crop, plantedAt: T - CROPS[crop].growMs })),
    };
    for (let i = 0; i < crops.length; i++) s = must(harvest(s, `o${i}`, T)).state;
    const res = must(deliverOrder(s, order.id));
    expect(res.coins).toBe(order.coins);
    expect(res.state.orders).toHaveLength(VISIBLE_ORDERS);
    expect(res.state.orders.some((o) => o.id === order.id)).toBe(false);
    expect(res.state.stats.orders).toBe(1);
  });

  it("trocar um pedido não custa nada", () => {
    const s = farm();
    const res = must(swapOrder(s, 1));
    expect([res.state.coins, res.state.orders.length]).toEqual([s.coins, VISIBLE_ORDERS]);
  });
});

describe("presente do dia", () => {
  it("um por dia, e faltar dias não zera a contagem", () => {
    const day = (d: number) => new Date(2026, 0, d, 12).getTime();
    const first = must(claimDaily(farm(), day(1)));
    expect(first.coins).toBe(DAILY_REWARDS[0]?.coins);
    expect(canClaimDaily(first.state, day(1))).toBe(false);
    const later = must(claimDaily(first.state, day(9)));
    expect(later.coins).toBe(DAILY_REWARDS[1]?.coins);
    // Voltar o relógio não libera outro presente.
    expect(canClaimDaily(later.state, day(5))).toBe(false);
  });
});

describe("fazendas salvas", () => {
  it("uma fazenda da versão anterior abre com tudo e ganha os campos novos", () => {
    const old = {
      version: 1,
      coins: 777,
      cash: 9,
      xp: 450,
      level: 5,
      objects: [plot(0)],
      nextId: 2,
      stats: { plowed: 4, harvested: { trigo: 30 }, bought: { cerca: 2 }, collected: 1 },
      claimed: ["arar3"],
      muted: true,
      tutorialDone: true,
    };
    const s = parseSave(JSON.stringify(old));
    // A curva de XP mudou: o nível fica igual e o XP é convertido.
    expect(s).toMatchObject({
      coins: 777,
      cash: 9,
      xp: convertLegacyXp(450),
      level: 5,
      claimed: ["arar3"],
    });
    expect(s?.objects).toHaveLength(1);
    expect(s?.stats.harvested).toMatchObject({ trigo: 30, melancia: 0 });
    expect(s?.orders).toHaveLength(VISIBLE_ORDERS);
  });

  it("pedidos em andamento e o presente sobrevivem ao salvamento", () => {
    const s = must(claimDaily(must(harvest(farm(), "o0", T)).state, Date.now())).state;
    expect(parseSave(serializeSave(s))).toEqual(s);
  });
});
