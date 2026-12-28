import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { CROPS, levelForXp } from "@/game/data";
import {
  CROW_EVERY_MS,
  GOODS,
  describeItem,
  emptyExtras,
  extrasOf,
  produceOf,
  setItemFx,
} from "@/game/fx";
import { tickExtras } from "@/game/itemFx";
import {
  cartHarvest,
  collect,
  createInitialState,
  deliverOrder,
  fillOrders,
  harvest,
  machineSpan,
  runMachine,
  sellGood,
  visibleOrders,
  type FarmObject,
  type GameState,
} from "@/game/logic";
import { parseSave } from "@/game/storage";

const NOW = 10_000_000;
let n = 0;
function obj(kind: FarmObject["kind"], col: number, row: number, extra: Partial<FarmObject> = {}) {
  return {
    id: `t${++n}`,
    kind,
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: null,
    watered: false,
    ...extra,
  } as FarmObject;
}
const ripePlot = (col: number, row: number, crop: "trigo" | "milho" = "trigo") =>
  obj("plot", col, row, { crop, plantedAt: NOW - CROPS[crop].growMs - 1000 });
const growingPlot = (col: number, row: number) =>
  obj("plot", col, row, { crop: "milho", plantedAt: NOW - 1000 });

function farm(objects: FarmObject[], patch: Partial<GameState> = {}): GameState {
  return {
    ...createInitialState(),
    coins: 5000,
    level: levelForXp(100_000),
    xp: 100_000,
    witherSince: NOW - 1000,
    objects,
    nextId: 999,
    extras: emptyExtras(NOW),
    ...patch,
  };
}
const ok = (r: ReturnType<typeof collect>) => {
  if (!r.ok) throw new Error(r.reason);
  return r;
};

const DAY = 86_400_000;

describe("funções dos itens", () => {
  beforeEach(() => setItemFx(true));
  afterEach(() => setItemFx(false));

  it("cada produto e o corvo têm desenho", () => {
    for (const g of Object.values(GOODS)) expect(existsSync(`public${g.icon}`)).toBe(true);
    expect(existsSync("public/sitio-arte/fx/corvo.webp")).toBe(true);
  });

  it("só valem com o /beta ligado", () => {
    setItemFx(false);
    expect(produceOf("lagoa")).toBeUndefined();
    expect(describeItem("lagoa")).toBe("Laguinho com taboas e vitórias-régias.");
    setItemFx(true);
    expect(produceOf("lagoa")?.label).toBe("Peixe");
    expect(describeItem("casinha_cachorro")).toContain("corvos");
  });

  it("corvo pousa numa planta pronta e bica metade; o cachorro espanta; o espantalho protege", () => {
    const plot = ripePlot(0, 0);
    let s = farm([plot], { extras: { ...emptyExtras(NOW - CROW_EVERY_MS - 1) } });
    s = tickExtras(s, NOW, () => 0).state;
    expect(extrasOf(s).crows).toEqual([plot.id]);
    const full = ok(harvest(farm([plot]), plot.id, NOW)).coins;
    const pecked = ok(harvest(s, plot.id, NOW));
    expect(pecked.coins).toBe(Math.round(full / 2));
    expect(extrasOf(pecked.state).crows).toEqual([]);

    const dog = farm([plot, obj("casinha_cachorro", 5, 5)], {
      extras: emptyExtras(NOW - CROW_EVERY_MS - 1),
    });
    const t = tickExtras(dog, NOW, () => 0);
    expect(extrasOf(t.state).crows).toEqual([]);
    expect(t.events[0]?.kind).toBe("cachorro");

    const scare = farm([plot, obj("espantalho", 1, 1)], {
      extras: emptyExtras(NOW - CROW_EVERY_MS - 1),
    });
    expect(extrasOf(tickExtras(scare, NOW, () => 0).state).crows).toEqual([]);
  });

  it("poço rega de uma vez os canteiros perto; caixa-d'água rega sozinha", () => {
    const a = growingPlot(0, 0);
    const b = growingPlot(1, 0);
    const far = growingPlot(9, 9);
    const well = obj("poco", 0, 1, { lastCollect: NOW - 200_000 });
    const r = ok(collect(farm([a, b, far, well]), well.id, NOW));
    const watered = r.state.objects.filter((o) => o.watered).map((o) => o.id);
    expect(watered.sort()).toEqual([a.id, b.id].sort());
    expect(r.note).toContain("2 canteiros");

    const tank = obj("caixa_dagua", 2, 2);
    const t = tickExtras(farm([a, far, tank]), NOW);
    expect(t.state.objects.find((o) => o.id === a.id)?.watered).toBe(true);
    expect(t.state.objects.find((o) => o.id === far.id)?.watered).toBe(false);
  });

  it("moinho leva 5 trigos e devolve farinha; a vovó junta farinha e ovos e faz bolo", () => {
    const mill = obj("moinho", 6, 6);
    let s = farm([mill]);
    for (let i = 0; i < 5; i++) {
      const p = ripePlot(i, 0);
      s = { ...s, objects: [...s.objects, p] };
      const r = ok(harvest(s, p.id, NOW));
      expect(r.coins).toBe(0);
      s = r.state;
    }
    expect(extrasOf(s).hopper).toBe(5);
    const m = s.objects.find((o) => o.id === mill.id)!;
    expect(m.lastCollect).toBe(NOW);
    s = ok(collect(s, mill.id, NOW + 8 * 3_600_000 + 1)).state;
    expect(extrasOf(s).pantry.farinha).toBe(1);
    expect(extrasOf(s).hopper).toBe(0);

    const house = obj("casa", 10, 10, { lastCollect: NOW - 9 * 3_600_000 });
    const noEggs = collect({ ...s, objects: [...s.objects, house] }, house.id, NOW);
    expect(noEggs.ok).toBe(false);
    const ex = extrasOf(s);
    const withEggs = {
      ...s,
      objects: [...s.objects, house],
      extras: { ...ex, pantry: { ...ex.pantry, ovo: 3 } },
    };
    const cake = ok(collect(withEggs, house.id, NOW));
    expect(extrasOf(cake.state).pantry).toMatchObject({ bolo: 1, farinha: 0, ovo: 0 });
    expect(ok(sellGood(cake.state, "bolo")).coins).toBe(600);
  });

  it("silo guarda o grão que sobra e completa o próximo pedido", () => {
    const p = ripePlot(0, 0, "milho");
    const s = farm([p, obj("silo", 5, 5)], { orders: [] });
    const r = ok(harvest(s, p.id, NOW));
    expect(extrasOf(r.state).silo.milho).toBe(1);
  });

  it("barraca chama um freguês que paga o dobro por 3 colheitas", () => {
    const stall = obj("barraca_feira", 5, 5, { lastCollect: NOW - 3_700_000 });
    let s = ok(collect(farm([stall]), stall.id, NOW, 0)).state;
    const customer = extrasOf(s).customer!;
    expect(customer.need).toBe(3);
    const crop = customer.crop;
    const p = obj("plot", 0, 0, { crop, plantedAt: NOW - CROPS[crop].growMs - 1 });
    const normal = ok(harvest(farm([p]), p.id, NOW)).coins;
    s = { ...s, objects: [...s.objects, p] };
    expect(ok(harvest(s, p.id, NOW)).coins).toBe(normal * 2);
  });

  it("colmeia às vezes devolve a semente; abrigo colhe os bichos soltos de uma vez", () => {
    const p = ripePlot(0, 0);
    const bees = farm([p, obj("colmeia", 1, 1, { lastCollect: NOW })]);
    let replanted = false;
    for (let i = 0; i < 40 && !replanted; i++) {
      const r = ok(harvest(bees, p.id, NOW, 0.5 + i / 100));
      replanted = r.state.objects.find((o) => o.id === p.id)?.crop === "trigo";
    }
    expect(replanted).toBe(true);

    const coop = obj("galinheiro", 5, 5, { lastCollect: NOW - 3 * DAY, housed: ["galinha"] });
    const hen = obj("galinha", 0, 0, { lastCollect: NOW - 3 * DAY });
    const r = ok(collect(farm([coop, hen]), coop.id, NOW, 0.9));
    expect(r.state.objects.find((o) => o.id === hen.id)?.lastCollect).toBe(NOW);
    expect(extrasOf(r.state).pantry.ovo).toBe(2);
  });

  it("veículos no sítio: colheitadeira 3x3, semeadeira replanta, trator acha coisas", () => {
    const plots = [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => ripePlot(c, r)));
    const s = farm([...plots, obj("colheitadeira", 8, 8), obj("semeadeira", 8, 5)]);
    expect(machineSpan(s, "colheitadeira")).toBe(3);
    const r = runMachine(s, "colheitadeira", 0, 0, NOW);
    if (!r.ok) throw new Error(r.reason);
    expect(r.count).toBe(9);
    expect(r.state.objects.filter((o) => o.kind === "plot" && o.crop === "trigo")).toHaveLength(9);

    const t = runMachine(farm([obj("trator", 8, 8)]), "trator", 0, 0, NOW, { roll: () => 0.05 });
    if (!t.ok) throw new Error(t.reason);
    expect(t.note).toContain("moedas");
  });

  it("lagoa, flores, piquenique e cerejeira dão o que prometem", () => {
    const pond = obj("lagoa", 0, 0, { lastCollect: NOW - 13 * 3_600_000 });
    expect(extrasOf(ok(collect(farm([pond]), pond.id, NOW)).state).pantry.peixe).toBe(1);
    const roses = obj("rosas", 0, 0, { lastCollect: NOW - 13 * 3_600_000 });
    expect(extrasOf(ok(collect(farm([roses]), roses.id, NOW)).state).pantry.buque).toBe(1);
    const pic = obj("piquenique", 0, 0, { lastCollect: NOW - 90_000_000 });
    expect(ok(collect(farm([pic]), pic.id, NOW, 0.2)).coins).toBe(60);
    const tree = obj("cerejeira_flor", 0, 0, { lastCollect: NOW - 90_000_000 });
    expect(ok(collect(farm([tree]), tree.id, NOW, 0.01)).state.cash).toBe(farm([]).cash + 1);
  });

  it("carrinho colhe os canteiros encostados; porteira traz o 4º pedido", () => {
    const cart = obj("carrinho_mao", 1, 1);
    const a = ripePlot(0, 0);
    const b = ripePlot(2, 2);
    const far = ripePlot(6, 6);
    const r = cartHarvest(farm([cart, a, b, far]), cart.id, NOW);
    if (!r.ok) throw new Error(r.reason);
    expect(r.count).toBe(2);

    const gate = farm([obj("porteira", 0, 0)], { orders: [] });
    expect(visibleOrders(gate)).toBe(4);
    expect(fillOrders(gate).orders).toHaveLength(4);
  });

  it("feno dá filhote e as medalhas saem a cada 10 cercas e caminhos", () => {
    const cow = obj("vaca", 0, 0, { lastCollect: NOW - 4 * DAY });
    const hay = obj("feno", 1, 0);
    const pen = obj("curral", 4, 4);
    let baby = false;
    for (let i = 0; i < 60 && !baby; i++) {
      const r = ok(collect(farm([cow, hay, pen]), cow.id, NOW, i / 60));
      baby = r.state.objects.filter((o) => o.kind === "vaca").length === 2;
    }
    expect(baby).toBe(true);

    const fences = Array.from({ length: 10 }, (_, i) => obj("cerca_branca", i, 0));
    const t = tickExtras(farm(fences), NOW);
    expect(extrasOf(t.state).medals).toBe(1);
    expect(t.events.some((e) => e.kind === "medalha")).toBe(true);
  });

  it("pedido com produto da despensa só sai com ele, e o save guarda tudo", () => {
    const s = farm([obj("lagoa", 0, 0)], {
      orders: [
        {
          id: 1,
          neighbor: 0,
          items: [],
          goods: [{ good: "peixe", need: 1 }],
          coins: 90,
          xp: 6,
          cash: 0,
        },
      ],
    });
    expect(deliverOrder(s, 1).ok).toBe(false);
    const ex = extrasOf(s);
    const stocked = { ...s, extras: { ...ex, pantry: { ...ex.pantry, peixe: 1 } } };
    const r = deliverOrder(stocked, 1);
    if (!r.ok) throw new Error(r.reason);
    expect(extrasOf(r.state).pantry.peixe).toBe(0);

    const saved = parseSave(
      JSON.stringify({ ...stocked, extras: { ...extrasOf(stocked), hopper: 3 } }),
    );
    expect(extrasOf(saved!).pantry.peixe).toBe(1);
    expect(extrasOf(saved!).hopper).toBe(3);
  });
});
