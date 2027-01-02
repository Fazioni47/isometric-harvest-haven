import { guideCounts, type GuideProgress } from "./guide";
import { capacity, hasRoomFor, headcount, isHouse, noRoomText, slotsOf } from "./houses";
import {
  BARN_BONUS_BY_LEVEL,
  TANK_SPEEDUP_BY_LEVEL,
  bestLevel,
  crossTimeFactor,
  finishWorkCost,
  nextLevel,
  upgradeBlock,
  workDone,
  yieldMult,
} from "./levels";
import {
  BOOST_CASH_COST,
  RESET_ERA,
  CASH_HOURS_PER_NOTE,
  PROTECTIONS,
  SPEEDUPS,
  type SpeedupKind,
  COMBO_MAX_BONUS,
  COMBO_STEP,
  COMBO_WINDOW_MS,
  CROPS,
  CROP_ORDER,
  EGGS,
  CASH_PRICE,
  FOAL_CHANCE,
  SHELTERS,
  HELPS_MAX,
  HELP_BONUS,
  HELP_COINS,
  HELP_EVERY_MS,
  HELP_XP,
  FUEL_EVERY_MS,
  FUEL_MAX,
  FISHES,
  FISH_FIRST_XP,
  FISH_FUEL,
  baitCost,
  type BaitId,
  type FishId,
  XP_CURVE,
  fuelMax,
  MACHINES,
  DAILY_REWARDS,
  GOLDEN_CHANCE,
  GOLDEN_MULTIPLIER,
  EXPANSIONS,
  GRID_SIZE,
  START_SIZE,
  MASTERY_BONUS,
  MISSIONS,
  NEIGHBORS,
  NEIGHBOR_FARM,
  PLOW_COST,
  PLOW_XP,
  START_CASH,
  START_COINS,
  STRUCTURES,
  STRUCTURE_ORDER,
  VISIBLE_ORDERS,
  WATER_SPEEDUP,
  WATER_SPEEDUP_TANK,
  WATER_XP,
  levelForXp,
  witherAfterMs,
  masteryStars,
  type CropId,
  type EggTier,
  type MachineId,
  type NeighborPiece,
  type Stats,
  type StructureId,
} from "./data";
import {
  HYBRIDS,
  emptyCrossBook,
  isHybrid,
  parentName,
  recipeFor,
  type CrossBook,
  type CrossSlot,
  type HybridId,
  type ParentId,
} from "./cross";
import { TIER_NAMES, TIER_PRIZES, TROPHIES, trophyClaimed, trophyTier } from "./trophies";
import {
  BEE_CHANCE,
  BEE_RADIUS,
  CUSTOMER_NEED,
  EGG_LAYERS,
  GOODS,
  HAY_BABY_CHANCE,
  HOPPER_SIZE,
  ORDER_GOOD_BONUS,
  SILO_CROPS,
  SILO_MAX,
  TRACTOR_FIND_CHANCE,
  TRACTOR_FIND_COINS,
  WELL_RADIUS,
  extrasOf,
  gap,
  itemFxOn,
  produceOf,
  bumpCount,
  type CountKey,
  reroll,
  type Extras,
  type GoodId,
} from "./fx";

export const SAVE_VERSION = 1;

export type ObjKind = "plot" | StructureId;

export interface FarmObject {
  id: string;
  kind: ObjKind;
  col: number;
  row: number;
  flip: boolean;
  crop: CropId | null;
  plantedAt: number | null;
  lastCollect: number | null;
  /** A planta deste plantio já foi regada. */
  watered: boolean;
  /** Bichos guardados dentro do abrigo (Galinheiro ou Estábulo). */
  housed?: StructureId[];
  /** Construções com níveis (levels.ts): nível - 1. */
  up?: number;
  /** Obra de evolução em andamento: quando termina (o nível sobe ao terminar). */
  obra?: number;
  /** Estufa do Cruzamento: a planta híbrida que está crescendo dentro dela. */
  cross?: CrossSlot;
  /**
   * Proteção contra murchar que já acabou: o relógio de murchar deste plantio (o de `planted`)
   * começa em `at`. Gravado só quando uma proteção nova substitui uma vencida.
   */
  witherFrom?: { at: number; planted: number };
}

export interface OrderItem {
  crop: CropId;
  need: number;
  have: number;
}

/** Pedido de um vizinho: as colheitas feitas enquanto ele está aberto contam para a entrega. */
export interface Order {
  id: number;
  neighbor: number;
  items: OrderItem[];
  /** Produtos da despensa que o pedido também quer (funções novas dos itens). */
  goods?: { good: GoodId; need: number }[];
  coins: number;
  xp: number;
  cash: number;
}

export interface GameState {
  version: number;
  coins: number;
  cash: number;
  xp: number;
  level: number;
  objects: FarmObject[];
  nextId: number;
  stats: Stats;
  claimed: string[];
  muted: boolean;
  tutorialDone: boolean;
  /** Passo do tutorial do Fazioni (guide.ts). Sem ele, o tutorial começa do zero ou não aparece. */
  guide?: GuideProgress | undefined;
  combo: number;
  comboAt: number;
  orders: Order[];
  nextOrder: number;
  dailyLast: string | null;
  dailyCount: number;
  /**
   * Plantas só começam a contar o tempo para murchar a partir daqui. Fazendas salvas antes das
   * plantas murcharem recebem a hora em que foram abertas, para nada murchar de uma vez.
   */
  witherSince: number;
  /** Combustível das máquinas e a hora de onde conta a próxima recarga. */
  fuel: number;
  fuelAt: number;
  /** Visita ao Fazendeiro Zé. */
  neighbor: NeighborVisit;
  /** Lado do terreno em quadrados (cresce com as expansões até 18). */
  size: number;
  /** Versão da curva de XP em que o XP foi contado. */
  xpCurve: number;
  /** As cercas soltas do visual antigo já foram retiradas (e devolvidas em moedas). */
  fencesCleared: boolean;
  /** Itens especiais que o jogador escolheu usar (só valem os comprados, ver specials.ts). */
  looks: string[];
  /** Despensa, moinho, silo, corvos, freguês e medalhas das funções novas dos itens (fx.ts). */
  extras?: Extras;
  /** Álbum da Estufa do Cruzamento (saves antigos não têm e começam vazios). */
  cross?: CrossBook;
  /**
   * Baú (inventário): itens tirados do terreno sem vender, guardados inteiros (ampliações,
   * estufa com híbrida) para voltar depois. Saves antigos não têm e começam vazios.
   */
  stored?: FarmObject[];
  /** Proteção contra murchar comprada com Notas Verdes (vale para a fazenda toda). */
  protect?: Protection;
  /** Álbum da pescaria: quantos de cada peixe já foram pescados (saves antigos começam vazios). */
  fishBook?: Partial<Record<FishId, number>>;
  /** Rodada do zerar todos os sítios (RESET_ERA) em que esta fazenda começou. */
  era?: number;
}

export interface Protection {
  from: number;
  until: number;
}

/** O que decide quando uma planta murcha (o estado do jogo serve). */
export type WitherClock = number | { witherSince: number; protect?: Protection | undefined };

export interface NeighborVisit {
  /** Ajudas guardadas e a hora de onde conta a próxima recarga. */
  helps: number;
  helpsAt: number;
  /** O que já foi ajudado nesta rodada de 5 (a rodada recomeça ao ganhar o bônus). */
  helpedIds: string[];
}

export type Result =
  | {
      ok: true;
      state: GameState;
      coins: number;
      xp: number;
      leveledTo: number | null;
      golden?: boolean;
      /** Estrela de maestria conquistada nesta colheita. */
      mastery?: number;
      /** Quantos canteiros a máquina trabalhou. */
      count?: number;
      /** A ajuda fechou a rodada de 5 na fazenda do vizinho. */
      bonus?: boolean;
      /** Ovo Misterioso sorteado na coleta do Galinheiro. */
      egg?: EggTier;
      /** Nasceu um Potrinho na coleta do Estábulo. */
      foal?: boolean;
      /** Funções dos itens: o que aconteceu de especial nesta ação, para o aviso na tela. */
      note?: string;
      /** Produto que foi para a despensa. */
      good?: GoodId;
    }
  | { ok: false; reason: string };

export function emptyStats(): Stats {
  return {
    plowed: 0,
    harvested: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])) as Record<CropId, number>,
    bought: Object.fromEntries(STRUCTURE_ORDER.map((id) => [id, 0])) as Record<StructureId, number>,
    collected: 0,
    golden: 0,
    bestCombo: 0,
    orders: 0,
    watered: 0,
    helped: 0,
  };
}

/** Variação estável a partir do número do pedido (0 a 1), para a regra continuar pura. */
function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Culturas que vizinhos e fregueses podem pedir: as 4 mais recentes do nível, para o pedido
 * acompanhar o jogo. As de mais de 1 dia (30/12/2026) ficam de fora, para nenhum pedido esperar
 * dias por uma colheita.
 */
export function orderCrops(level: number): CropId[] {
  return CROP_ORDER.filter(
    (c) => CROPS[c].level <= level && CROPS[c].growMs <= ORDER_MAX_GROW_MS,
  ).slice(-4);
}
const ORDER_MAX_GROW_MS = 24 * 3_600_000;

export function makeOrder(id: number, level: number): Order {
  const pool = orderCrops(level);
  const first = Math.floor(hash01(id) * pool.length);
  const picks = [pool[first] ?? "trigo"];
  if (pool.length > 1 && hash01(id + 0.5) > 0.45) {
    const step = 1 + Math.floor(hash01(id + 0.25) * (pool.length - 1));
    picks.push(pool[(first + step) % pool.length] ?? "trigo");
  }
  const items = picks.map((crop, i) => {
    // Plantações de 2 horas ou mais pedem menos unidades; as de minutos pedem mais.
    const slow = CROPS[crop].growMs >= 2 * 3_600_000;
    const need = (slow ? 2 : 4) + Math.floor(hash01(id + 0.7 + i) * (slow ? 3 : 5));
    return { crop, need, have: 0 };
  });
  const value = items.reduce((sum, i) => sum + CROPS[i.crop].coins * i.need, 0);
  const xp = items.reduce((sum, i) => sum + CROPS[i.crop].xp * i.need, 0);
  return {
    id,
    neighbor: id % NEIGHBORS.length,
    items,
    coins: 20 + Math.round((value * 0.5) / 5) * 5,
    xp: 5 + Math.round(xp * 0.4),
    cash: id % 3 === 0 ? 1 : 0,
  };
}

/** Completa o mural de pedidos. */
/** Quantos pedidos cabem no mural: a Porteira traz um 4º visitante. */
export function visibleOrders(state: GameState): number {
  return VISIBLE_ORDERS + (itemFxOn() && state.objects.some((o) => o.kind === "porteira") ? 1 : 0);
}

/** Produtos que o sítio consegue fazer, para os pedidos novos pedirem. */
function goodsMade(state: GameState): GoodId[] {
  const kinds = new Set(state.objects.map((o) => o.kind));
  const made: GoodId[] = [];
  if (kinds.has("moinho")) made.push("farinha");
  if (kinds.has("casa") && kinds.has("moinho")) made.push("bolo");
  if (kinds.has("lagoa")) made.push("peixe");
  if (kinds.has("flores") || kinds.has("rosas") || kinds.has("margaridas")) made.push("buque");
  return made;
}

export function fillOrders(state: GameState): GameState {
  const max = visibleOrders(state);
  if (state.orders.length >= max) return state;
  const orders = [...state.orders];
  let nextOrder = state.nextOrder;
  const fx = itemFxOn();
  const made = fx ? goodsMade(state) : [];
  let extras = state.extras;
  while (orders.length < max) {
    const id = nextOrder++;
    let order = makeOrder(id, state.level);
    if (made.length && hash01(id + 0.9) < 0.45) {
      const good = made[Math.floor(hash01(id + 0.33) * made.length)] ?? made[0]!;
      const need = good === "bolo" || good === "farinha" ? 1 : 2;
      order = {
        ...order,
        goods: [{ good, need }],
        coins: order.coins + Math.round((GOODS[good].coins * need * ORDER_GOOD_BONUS) / 5) * 5,
        xp: order.xp + GOODS[good].xp * need,
      };
    }
    // O Silo completa os grãos do pedido novo com o que guardou.
    if (fx && state.objects.some((o) => o.kind === "silo")) {
      const ex = extrasOf({ extras });
      const silo = { ...ex.silo };
      order = {
        ...order,
        items: order.items.map((i) => {
          if (i.crop !== "trigo" && i.crop !== "milho") return i;
          const take = Math.min(i.need - i.have, silo[i.crop]);
          silo[i.crop] -= take;
          return { ...i, have: i.have + take };
        }),
      };
      extras = { ...ex, silo };
    }
    orders.push(order);
  }
  return { ...state, orders, nextOrder, ...(extras ? { extras } : {}) };
}

export function createInitialState(): GameState {
  return fillOrders({
    version: SAVE_VERSION,
    coins: START_COINS,
    cash: START_CASH,
    xp: 0,
    level: 1,
    objects: [],
    nextId: 1,
    stats: emptyStats(),
    claimed: [],
    muted: false,
    tutorialDone: false,
    combo: 0,
    comboAt: 0,
    orders: [],
    nextOrder: 1,
    dailyLast: null,
    dailyCount: 0,
    witherSince: 0,
    fuel: FUEL_MAX,
    fuelAt: 0,
    neighbor: { helps: HELPS_MAX, helpsAt: 0, helpedIds: [] },
    size: START_SIZE,
    xpCurve: XP_CURVE,
    fencesCleared: true,
    looks: [],
  });
}

/** Tempo de folga antes de qualquer planta da fazenda nova começar a contar para murchar. */
export const STARTER_GRACE_MS = 30 * 60 * 1000;

/**
 * Fazenda nova já montada: um bloco 3x2 de terra arada (2 trigos prontos, 2 morangos crescendo e 2
 * canteiros vazios), uma galinha, uma ovelha, uma laranjeira e um fardo de feno.
 */
export function newGame(now: number): GameState {
  const base = createInitialState();
  let n = 0;
  const obj = (kind: ObjKind, col: number, row: number, extra: Partial<FarmObject> = {}) => ({
    id: `o${++n}`,
    kind,
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: kind !== "plot" && produceOf(kind) ? now : null,
    watered: false,
    ...extra,
  });
  const wheat = { crop: "trigo" as const, plantedAt: now - CROPS.trigo.growMs, watered: true };
  const berry = { crop: "morango" as const, plantedAt: now - CROPS.morango.growMs * 0.4 };
  const objects: FarmObject[] = [
    obj("plot", 3, 3, wheat),
    obj("plot", 4, 3, wheat),
    obj("plot", 5, 3, berry),
    obj("plot", 3, 4, berry),
    obj("plot", 4, 4),
    obj("plot", 5, 4),
    obj("galinha", 6, 6),
    obj("ovelha", 7, 5),
    obj("laranjeira", 2, 1),
    obj("feno", 1, 6),
    // O Celeiro é o centro do sítio (levels.ts): toda fazenda nova já começa com ele.
    obj("celeiro", 6, 1),
  ];
  const start = {
    ...base,
    objects,
    nextId: n + 1,
    witherSince: now + STARTER_GRACE_MS,
    ...(RESET_ERA > 0 ? { era: RESET_ERA } : {}),
  };
  // Fazenda nova começa com o Fazioni no primeiro passo do tutorial.
  return { ...start, guide: { step: 0, base: guideCounts(start) } };
}

const fail = (reason: string): Result => ({ ok: false, reason });

function reward(state: GameState, coins: number, xp: number, cash = 0): Result {
  const newXp = state.xp + xp;
  const newLevel = levelForXp(newXp);
  const gained = Math.max(0, newLevel - state.level);
  // Subir de nível enche o tanque (que cresce 2 por nível) e as ajudas do vizinho.
  const refill =
    gained > 0
      ? {
          fuel: fuelMax(newLevel),
          fuelAt: 0,
          neighbor: { ...state.neighbor, helps: HELPS_MAX, helpsAt: 0 },
        }
      : {};
  return {
    ok: true,
    state: {
      ...state,
      ...refill,
      coins: state.coins + coins,
      xp: newXp,
      level: newLevel,
      // Cada nível novo rende 1 Nota Verde.
      cash: state.cash + cash + gained,
    },
    coins,
    xp,
    leveledTo: gained > 0 ? newLevel : null,
  };
}

export function sizeOf(kind: ObjKind): { w: number; h: number } {
  if (kind === "plot") return { w: 1, h: 1 };
  const def = STRUCTURES[kind];
  return { w: def.w, h: def.h };
}

export function objectAt(state: GameState, col: number, row: number): FarmObject | null {
  for (const o of state.objects) {
    const { w, h } = sizeOf(o.kind);
    if (col >= o.col && col < o.col + w && row >= o.row && row < o.row + h) return o;
  }
  return null;
}

export function canOccupy(
  state: GameState,
  col: number,
  row: number,
  w: number,
  h: number,
  ignoreId: string | null = null,
): boolean {
  if (col < 0 || row < 0 || col + w > state.size || row + h > state.size) return false;
  for (let c = col; c < col + w; c++) {
    for (let r = row; r < row + h; r++) {
      const o = objectAt(state, c, r);
      if (o && o.id !== ignoreId) return false;
    }
  }
  return true;
}

/**
 * Encaixa no terreno o que mudou de tamanho (30/12/2026: Celeiro e Casa passaram de 2x2 para 3x3).
 * A construção grande volta para dentro do terreno se passou da borda, e o que ficou embaixo dela
 * muda para o lugar livre mais perto. Nada some: se não houver lugar, a peça fica onde estava.
 */
export function fitGrownObjects(objects: FarmObject[], size: number): FarmObject[] {
  const big = objects.filter((o) => {
    const { w, h } = sizeOf(o.kind);
    return w >= 3 || h >= 3;
  });
  if (big.length === 0) return objects;
  const out = objects.map((o) => ({ ...o }));
  const overlaps = (a: FarmObject, b: FarmObject) => {
    const sa = sizeOf(a.kind);
    const sb = sizeOf(b.kind);
    return (
      a.col < b.col + sb.w && b.col < a.col + sa.w && a.row < b.row + sb.h && b.row < a.row + sa.h
    );
  };
  const free = (o: FarmObject, col: number, row: number) => {
    const { w, h } = sizeOf(o.kind);
    if (col < 0 || row < 0 || col + w > size || row + h > size) return false;
    const probe = { ...o, col, row };
    return out.every((x) => x === o || !overlaps(probe, x));
  };
  for (const b of out) {
    const { w, h } = sizeOf(b.kind);
    if (w < 3 && h < 3) continue;
    b.col = Math.max(0, Math.min(b.col, size - w));
    b.row = Math.max(0, Math.min(b.row, size - h));
    for (const o of out) {
      if (o === b || !overlaps(o, b)) continue;
      let best: { col: number; row: number; d: number } | null = null;
      for (let c = 0; c < size; c++)
        for (let r = 0; r < size; r++) {
          if (!free(o, c, r)) continue;
          const d = Math.abs(c - o.col) + Math.abs(r - o.row);
          if (!best || d < best.d) best = { col: c, row: r, d };
        }
      if (best) {
        o.col = best.col;
        o.row = best.row;
      }
    }
  }
  return out;
}

export function cropProgress(obj: FarmObject, now: number): number {
  if (!obj.crop || obj.plantedAt === null) return 0;
  const p = (now - obj.plantedAt) / CROPS[obj.crop].growMs;
  return Math.min(1, Math.max(0, p));
}

/** 1 = Semente, 2 = Broto, 3 = Crescendo, 4 = Pronto para colher */
export function stageOf(progress: number): 1 | 2 | 3 | 4 {
  if (progress >= 1) return 4;
  if (progress >= 0.55) return 3;
  if (progress >= 0.2) return 2;
  return 1;
}
export const STAGE_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Semente",
  2: "Broto",
  3: "Crescendo",
  4: "Pronto para colher",
};

/**
 * Hora em que a planta pronta murcha se ninguém colher. Uma proteção salva as plantas que ainda
 * não tinham murchado quando ela começou: para elas a contagem só começa quando ela acaba.
 */
export function witherAt(obj: FarmObject, clock: WitherClock): number | null {
  if (!obj.crop || obj.plantedAt === null) return null;
  const since = typeof clock === "number" ? clock : clock.witherSince;
  const protect = typeof clock === "number" ? undefined : clock.protect;
  const grow = CROPS[obj.crop].growMs;
  const after = witherAfterMs(grow);
  const kept = obj.witherFrom?.planted === obj.plantedAt ? obj.witherFrom.at : 0;
  const start = Math.max(obj.plantedAt + grow, since, kept);
  if (protect && start + after > protect.from) return Math.max(start, protect.until) + after;
  return start + after;
}

export function isWithered(obj: FarmObject, now: number, clock: WitherClock): boolean {
  const at = witherAt(obj, clock);
  return at !== null && now >= at;
}

/** Plantada, ainda crescendo e sem água: o regador ajuda. */
export function needsWater(obj: FarmObject, now: number): boolean {
  return obj.kind === "plot" && !!obj.crop && !obj.watered && cropProgress(obj, now) < 1;
}

export function waterSpeedup(state: GameState): number {
  const tank = bestLevel(state, "caixa_dagua");
  return tank ? (TANK_SPEEDUP_BY_LEVEL[tank - 1] ?? WATER_SPEEDUP_TANK) : WATER_SPEEDUP;
}

/** Tempo de cada produção: abrigos com bichos dentro seguem o próprio ritmo. */
export function cycleMs(obj: FarmObject): number {
  if (obj.kind === "plot") return 0;
  const shelter = SHELTERS[obj.kind];
  // Com bichos dentro, o abrigo fica pronto quando o mais demorado deles terminar.
  if (shelter && obj.housed?.length)
    return Math.max(shelter.everyMs, ...obj.housed.map((k) => produceOf(k)?.everyMs ?? 0));
  return produceOf(obj.kind)?.everyMs ?? 0;
}

export function produceProgress(obj: FarmObject, now: number): number {
  if (obj.kind === "plot") return 0;
  const produce = produceOf(obj.kind);
  if (!produce || obj.lastCollect === null) return 0;
  return Math.min(1, Math.max(0, (now - obj.lastCollect) / cycleMs(obj)));
}

/** Quanto a coleta rende: o do próprio abrigo mais o de cada bicho guardado. */
export function yieldOf(obj: FarmObject): { coins: number; xp: number } {
  if (obj.kind === "plot") return { coins: 0, xp: 0 };
  const base = produceOf(obj.kind) ?? { coins: 0, xp: 0 };
  const mult = yieldMult(obj);
  let coins = Math.round(base.coins * mult);
  let xp = Math.round(base.xp * mult);
  for (const kind of obj.housed ?? []) {
    const p = produceOf(kind);
    coins += p?.coins ?? 0;
    xp += p?.xp ?? 0;
  }
  return { coins, xp };
}

/** Sorteia o Ovo Misterioso (`roll` de 0 a 1). */
export function eggFor(roll: number): EggTier {
  let acc = 0;
  for (const egg of EGGS) {
    acc += egg.chance;
    if (roll < acc) return egg.tier;
  }
  return "bronze";
}

/** Primeiro quadrado livre perto do abrigo, para soltar um bicho. */
function freeSpotNear(state: GameState, obj: FarmObject): { col: number; row: number } | null {
  const { w, h } = sizeOf(obj.kind);
  const cx = obj.col + (w - 1) / 2;
  const cy = obj.row + (h - 1) / 2;
  let best: { col: number; row: number; d: number } | null = null;
  for (let c = 0; c < state.size; c++) {
    for (let r = 0; r < state.size; r++) {
      if (!canOccupy(state, c, r, 1, 1)) continue;
      const d = Math.abs(c - cx) + Math.abs(r - cy);
      if (!best || d < best.d) best = { col: c, row: r, d };
    }
  }
  return best && { col: best.col, row: best.row };
}

/** Recolhe um bicho do terreno para dentro do abrigo (libera o quadrado dele). */
export function houseAnimal(
  state: GameState,
  shelterId: string,
  animalId: string,
  now: number,
): Result {
  const shelter = find(state, shelterId);
  const animal = find(state, animalId);
  if (!shelter || shelter.kind === "plot") return fail("Abrigo não encontrado.");
  const def = SHELTERS[shelter.kind];
  if (!def) return fail("Isso não é um abrigo.");
  if (!animal || animal.kind === "plot" || !def.accepts.includes(animal.kind))
    return fail(`Esse bicho não mora no ${STRUCTURES[shelter.kind].name}.`);
  const housed = shelter.housed ?? [];
  if (housed.length >= def.slots) return fail(`O ${STRUCTURES[shelter.kind].name} está cheio.`);
  const objects = state.objects
    .filter((o) => o.id !== animalId)
    .map((o) =>
      o.id === shelterId
        ? {
            ...o,
            housed: [...housed, animal.kind as StructureId],
            // O primeiro bicho começa a contagem do abrigo.
            lastCollect: housed.length === 0 ? now : o.lastCollect,
          }
        : o,
    );
  return reward({ ...state, objects }, 0, 0);
}

/** Solta de volta no terreno o bicho da vaga `slot`, no quadrado livre mais perto. */
export function releaseAnimal(
  state: GameState,
  shelterId: string,
  slot: number,
  now: number,
): Result {
  const shelter = find(state, shelterId);
  if (!shelter || shelter.kind === "plot" || !SHELTERS[shelter.kind])
    return fail("Abrigo não encontrado.");
  const housed = shelter.housed ?? [];
  const kind = housed[slot];
  if (!kind) return fail("Essa vaga está vazia.");
  const spot = freeSpotNear(state, shelter);
  if (!spot) return fail("Não há espaço livre no terreno para soltar.");
  const animal: FarmObject = {
    id: `o${state.nextId}`,
    kind,
    col: spot.col,
    row: spot.row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: now,
    watered: false,
  };
  const left = housed.filter((_, i) => i !== slot);
  return reward(
    {
      ...state,
      nextId: state.nextId + 1,
      objects: [
        ...state.objects.map((o) =>
          o.id === shelterId
            ? { ...o, housed: left, lastCollect: left.length === 0 ? now : o.lastCollect }
            : o,
        ),
        animal,
      ],
    },
    0,
    0,
  );
}

function replace(state: GameState, id: string, patch: Partial<FarmObject>): FarmObject[] {
  return state.objects.map((o) => (o.id === id ? { ...o, ...patch } : o));
}
const find = (state: GameState, id: string) => state.objects.find((o) => o.id === id) ?? null;

export function plow(state: GameState, col: number, row: number): Result {
  if (!canOccupy(state, col, row, 1, 1)) return fail("Esse quadrado já está ocupado.");
  if (state.coins < PLOW_COST) return fail("Moedas insuficientes para arar.");
  const plot: FarmObject = {
    id: `o${state.nextId}`,
    kind: "plot",
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: null,
    watered: false,
  };
  return reward(
    {
      ...state,
      objects: [...state.objects, plot],
      nextId: state.nextId + 1,
      stats: { ...state.stats, plowed: state.stats.plowed + 1 },
    },
    -PLOW_COST,
    PLOW_XP,
  );
}

export function plant(state: GameState, plotId: string, crop: CropId, now: number): Result {
  const plot = find(state, plotId);
  const def = CROPS[crop];
  if (!plot || plot.kind !== "plot") return fail("Plante em um canteiro arado.");
  if (plot.crop) return fail("Esse canteiro já está plantado.");
  if (state.level < def.level) return fail(`${def.name} libera no nível ${def.level}.`);
  if (state.coins < def.cost)
    return fail(`Faltam ${def.cost - state.coins} moedas para ${def.name}.`);
  return reward(
    { ...state, objects: replace(state, plotId, { crop, plantedAt: now, watered: false }) },
    -def.cost,
    0,
  );
}

/** Emenda a colheita na sequência atual ou começa uma nova. */
function nextCombo(state: GameState, now: number) {
  const gap = now - state.comboAt;
  const combo = gap >= 0 && gap <= COMBO_WINDOW_MS ? state.combo + 1 : 1;
  return { combo, comboAt: now, bestCombo: Math.max(state.stats.bestCombo, combo) };
}

export function comboBonus(combo: number): number {
  return Math.min(COMBO_MAX_BONUS, Math.max(0, combo - 1) * COMBO_STEP);
}

export function goldenChance(state: GameState): number {
  return GOLDEN_CHANCE * (state.objects.some((o) => o.kind === "espantalho") ? 2 : 1);
}

/** `roll` é o sorteio (0 a 1) da colheita dourada, feito por quem chama. */
export function harvest(state: GameState, plotId: string, now: number, roll = 1): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop) return fail("Nada para colher aqui.");
  if (cropProgress(plot, now) < 1) return fail("Ainda não está pronto.");
  if (isWithered(plot, now, state))
    return fail("Essa planta murchou. Limpe o canteiro com a foice.");
  const def = CROPS[plot.crop];
  const barn = bestLevel(state, "celeiro");
  const { combo, comboAt, bestCombo } = nextCombo(state, now);
  const before = state.stats.harvested[def.id];
  const stars = masteryStars(before);
  const newStars = masteryStars(before + 1);
  const golden = roll < goldenChance(state);
  const bonus =
    (barn ? BARN_BONUS_BY_LEVEL[barn - 1]! : 0) + stars * MASTERY_BONUS + comboBonus(combo);
  let coins = Math.round(def.coins * (1 + bonus)) * (golden ? GOLDEN_MULTIPLIER : 1);
  let objects = replace(state, plotId, { crop: null, plantedAt: null, watered: false });
  // Guia de 28/12/2026: a terra precisa ser arada de novo a cada ciclo.
  let keepPlot = false;
  let extras = state.extras;
  const notes: string[] = [];
  if (itemFxOn()) {
    const ex = { ...extrasOf(state) };
    if (ex.crows.includes(plotId)) {
      coins = Math.round(coins / 2);
      ex.crows = ex.crows.filter((c) => c !== plotId);
      notes.push("Um corvo bicou metade dessa colheita.");
    }
    if (ex.customer && ex.customer.crop === def.id) {
      coins *= 2;
      const have = ex.customer.have + 1;
      if (have >= ex.customer.need) {
        ex.customer = null;
        ex.counts = { ...ex.counts, fregues: (ex.counts.fregues ?? 0) + 1 };
        objects = objects.map((o) => (o.kind === "barraca_feira" ? { ...o, lastCollect: now } : o));
        notes.push("O freguês levou tudo e pagou o dobro!");
      } else {
        ex.customer = { ...ex.customer, have };
        notes.push(`O freguês pagou o dobro (${have} de ${ex.customer.need}).`);
      }
    } else if (
      def.id === "trigo" &&
      objects.some((o) => o.kind === "moinho") &&
      ex.hopper < HOPPER_SIZE
    ) {
      ex.hopper += 1;
      coins = 0;
      if (ex.hopper >= HOPPER_SIZE) {
        objects = objects.map((o) =>
          o.kind === "moinho" && o.lastCollect === null ? { ...o, lastCollect: now } : o,
        );
        notes.push("O moinho recebeu 5 trigos e começou a moer a farinha.");
      } else notes.push(`O trigo foi para o moinho (${ex.hopper} de ${HOPPER_SIZE}).`);
    } else if (def.id === "trigo" || def.id === "milho") {
      const grain = def.id;
      const wanted = state.orders.some((o) =>
        o.items.some((i) => i.crop === grain && i.have < i.need),
      );
      if (!wanted && objects.some((o) => o.kind === "silo") && ex.silo[grain] < SILO_MAX) {
        ex.silo = { ...ex.silo, [grain]: ex.silo[grain] + 1 };
        notes.push("Sobrou: o silo guardou para os próximos pedidos.");
      }
    }
    const bees = objects.some(
      (o) => o.kind === "colmeia" && gap(rectOf(o), rectOf(plot)) <= BEE_RADIUS,
    );
    if (bees && reroll(roll, 0.37) < BEE_CHANCE) {
      keepPlot = true;
      objects = objects.map((o) =>
        o.id === plotId ? { ...o, crop: def.id, plantedAt: now, watered: false } : o,
      );
      ex.counts = { ...ex.counts, semente: (ex.counts.semente ?? 0) + 1 };
      notes.push("As abelhas devolveram a semente: o canteiro já está replantado.");
    }
    extras = ex;
  }
  if (!keepPlot) objects = objects.filter((o) => o.id !== plotId);
  const res = reward(
    {
      ...state,
      combo,
      comboAt,
      objects,
      ...(extras ? { extras } : {}),
      orders: state.orders.map((order) => ({
        ...order,
        items: order.items.map((i) =>
          i.crop === def.id ? { ...i, have: Math.min(i.need, i.have + 1) } : i,
        ),
      })),
      stats: {
        ...state.stats,
        bestCombo,
        golden: state.stats.golden + (golden ? 1 : 0),
        harvested: { ...state.stats.harvested, [def.id]: before + 1 },
      },
    },
    coins,
    def.xp,
    newStars > stars ? 1 : 0,
  );
  return res.ok
    ? {
        ...res,
        golden,
        ...(newStars > stars ? { mastery: newStars } : {}),
        ...(notes.length ? { note: notes.join(" ") } : {}),
      }
    : res;
}

/**
 * Coleta a produção pronta. Abrigos com bichos dentro somam o rendimento de todos e sorteiam um
 * bônus (`roll` de 0 a 1): Ovo Misterioso no Galinheiro, chance de Potrinho no Estábulo.
 */
export function collect(state: GameState, id: string, now: number, roll = 1): Result {
  const obj = find(state, id);
  if (obj?.kind === "estufa") return collectCross(state, id, now);
  if (!itemFxOn() || !obj || obj.kind === "plot") return collectBase(state, id, now, roll);
  if (produceProgress(obj, now) >= 1) {
    const special = collectFx(state, obj, now, roll);
    if (special) return special;
  }
  let out = collectBase(state, id, now, roll);
  if (!out.ok) return out;
  const notes: string[] = [];
  // Aves dão ovos para a despensa (as guardadas no Galinheiro também).
  const layers =
    (EGG_LAYERS.includes(obj.kind) ? 1 : 0) +
    (obj.housed ?? []).filter((k) => EGG_LAYERS.includes(k)).length;
  if (layers > 0) {
    out = { ...out, state: bump(addGood(out.state, "ovo", layers), "ovo", layers), good: "ovo" };
    notes.push(`+${layers} ${layers === 1 ? "ovo" : "ovos"} na despensa.`);
  }
  // Bicho encostado no feno às vezes dá filhote.
  const hay = out.state.objects.some((o) => o.kind === "feno" && gap(rectOf(o), rectOf(obj)) <= 1);
  if (
    hay &&
    STRUCTURES[obj.kind].tab === "animais" &&
    obj.kind !== "colmeia" &&
    !SHELTERS[obj.kind] &&
    hasRoomFor(out.state, obj.kind) &&
    reroll(roll, 0.71) < HAY_BABY_CHANCE
  ) {
    const spot = freeSpotNear(out.state, obj);
    if (spot) {
      const baby: FarmObject = {
        id: `o${out.state.nextId}`,
        kind: obj.kind,
        col: spot.col,
        row: spot.row,
        flip: false,
        crop: null,
        plantedAt: null,
        lastCollect: now,
        watered: false,
      };
      out = {
        ...out,
        state: bump(
          {
            ...out.state,
            nextId: out.state.nextId + 1,
            objects: [...out.state.objects, baby],
          },
          "filhote",
        ),
      };
      notes.push(`Nasceu um filhote de ${STRUCTURES[obj.kind].name} perto do feno!`);
    }
  }
  // O abrigo colhe de uma vez todos os bichos dele que estão soltos e prontos.
  const shelter = SHELTERS[obj.kind];
  if (shelter) {
    let n = 0;
    for (const o of out.state.objects) {
      if (o.kind === "plot" || !shelter.accepts.includes(o.kind)) continue;
      if (produceProgress(o, now) < 1) continue;
      const r = collect(out.state, o.id, now, reroll(roll, ++n));
      if (r.ok)
        out = {
          ...out,
          ...r,
          coins: out.coins + r.coins,
          xp: out.xp + r.xp,
          leveledTo: r.leveledTo ?? out.leveledTo,
        };
    }
    if (n > 0) notes.push(`Colheu também ${n} ${n === 1 ? "bicho solto" : "bichos soltos"}.`);
  }
  return notes.length ? { ...out, note: [out.note, ...notes].filter(Boolean).join(" ") } : out;
}

function collectBase(state: GameState, id: string, now: number, roll = 1): Result {
  const obj = find(state, id);
  if (!obj || obj.kind === "plot") return fail("Nada para coletar aqui.");
  const produce = produceOf(obj.kind);
  if (!produce) return fail("Nada para coletar aqui.");
  if (produceProgress(obj, now) < 1) return fail("Ainda não está pronto.");
  const { combo, comboAt, bestCombo } = nextCombo(state, now);
  const { coins, xp } = yieldOf(obj);
  let extraCoins = 0;
  let extraXp = 0;
  let cash = 0;
  let egg: EggTier | undefined;
  let foal = false;
  let housed = obj.housed;
  const shelter = SHELTERS[obj.kind];
  if (shelter && housed?.length) {
    if (obj.kind === "galinheiro") {
      egg = eggFor(roll);
      const prize = EGGS.find((e) => e.tier === egg)!;
      extraCoins = prize.coins;
      extraXp = prize.xp;
      cash = prize.cash;
    } else if (roll < FOAL_CHANCE) {
      foal = true;
      if (housed.length < shelter.slots && hasRoomFor(state, "potrinho"))
        housed = [...housed, "potrinho"];
      else extraCoins = Math.floor(STRUCTURES.potrinho.cost / 2);
    }
  }
  const res = reward(
    {
      ...state,
      combo,
      comboAt,
      objects: replace(state, id, { lastCollect: now, ...(housed ? { housed } : {}) }),
      stats: { ...state.stats, bestCombo, collected: state.stats.collected + 1 },
    },
    Math.round(coins * (1 + comboBonus(combo))) + extraCoins,
    xp + extraXp,
    cash,
  );
  return res.ok ? { ...res, ...(egg ? { egg } : {}), ...(foal ? { foal } : {}) } : res;
}

const rectOf = (o: FarmObject) => ({ col: o.col, row: o.row, ...sizeOf(o.kind) });

/** Soma no contador do troféu. */
function bump(state: GameState, key: CountKey, n = 1): GameState {
  return { ...state, extras: bumpCount(extrasOf(state), key, n) };
}

function addGood(state: GameState, good: GoodId, n: number): GameState {
  const ex = extrasOf(state);
  return { ...state, extras: { ...ex, pantry: { ...ex.pantry, [good]: ex.pantry[good] + n } } };
}

const FLOWER_SET = new Set<ObjKind>(["flores", "rosas", "margaridas"]);

/** Canteiros plantados, sem água e ainda crescendo no raio do poço. */
function dryNearWell(state: GameState, well: FarmObject, now: number): FarmObject[] {
  return state.objects.filter(
    (o) =>
      o.kind === "plot" &&
      !!o.crop &&
      !o.watered &&
      cropProgress(o, now) < 1 &&
      gap(rectOf(o), rectOf(well)) <= WELL_RADIUS,
  );
}

/** O que a vovó precisa na despensa para assar um bolo. */
export const CAKE_NEEDS = { farinha: 1, ovo: 3 } as const;

/**
 * A coleta funcionaria agora? Além do tempo completo, a Casa do Sítio precisa dos ingredientes e
 * o Poço precisa de um canteiro seco por perto; sem isso eles não aparecem como prontos.
 */
export function canCollect(state: GameState, obj: FarmObject, now: number): boolean {
  if (obj.kind === "estufa") return crossReady(obj, now);
  if (obj.kind === "plot" || !produceOf(obj.kind) || produceProgress(obj, now) < 1) return false;
  if (!itemFxOn()) return true;
  if (obj.kind === "casa") {
    const pantry = extrasOf(state).pantry;
    return pantry.farinha >= CAKE_NEEDS.farinha && pantry.ovo >= CAKE_NEEDS.ovo;
  }
  if (obj.kind === "poco") return dryNearWell(state, obj, now).length > 0;
  return true;
}

/** Notas Verdes para adubar: 1 a cada 4 horas que faltam para a planta ficar pronta (mínimo 1). */
export function boostCost(obj: FarmObject, now: number): number {
  if (obj.kind !== "plot" || !obj.crop || obj.plantedAt === null) return BOOST_CASH_COST;
  const left = Math.max(0, obj.plantedAt + CROPS[obj.crop].growMs - now);
  return Math.max(BOOST_CASH_COST, Math.ceil(left / (CASH_HOURS_PER_NOTE * 3_600_000)));
}

/** Notas Verdes para reviver: 1 a cada 4 horas do tempo de crescer da planta (mínimo 1). */
export function reviveCost(obj: FarmObject): number {
  if (obj.kind !== "plot" || !obj.crop) return BOOST_CASH_COST;
  return Math.max(
    BOOST_CASH_COST,
    Math.ceil(CROPS[obj.crop].growMs / (CASH_HOURS_PER_NOTE * 3_600_000)),
  );
}

/** Itens que fazem algo diferente de dar moedas quando ficam prontos (funções novas). */
function collectFx(state: GameState, obj: FarmObject, now: number, roll: number): Result | null {
  if (obj.kind === "plot") return null;
  const done = (s: GameState, coins: number, xp: number, note: string, cash = 0, good?: GoodId) => {
    const res = reward(
      {
        ...s,
        objects: s.objects.map((o) => (o.id === obj.id ? { ...o, lastCollect: now } : o)),
        stats: { ...s.stats, collected: s.stats.collected + 1 },
      },
      coins,
      xp,
      cash,
    );
    return res.ok ? { ...res, coins, xp, note, ...(good ? { good } : {}) } : res;
  };
  const xp = produceOf(obj.kind)?.xp ?? 0;
  const ex = extrasOf(state);
  switch (obj.kind) {
    case "poco": {
      const dry = dryNearWell(state, obj, now);
      if (dry.length === 0) return fail("Nenhum canteiro perto do poço precisa de água agora.");
      let cur = state;
      let gained = 0;
      for (const o of dry) {
        const r = water(cur, o.id, now);
        if (r.ok) {
          cur = r.state;
          gained += r.xp;
        }
      }
      const res = done(
        bump(cur, "poco"),
        0,
        xp,
        `O poço regou ${dry.length} ${dry.length === 1 ? "canteiro" : "canteiros"}.`,
      );
      return res.ok
        ? {
            ...res,
            xp: xp + gained,
            leveledTo: res.state.level > state.level ? res.state.level : null,
          }
        : res;
    }
    case "moinho": {
      if (ex.hopper < HOPPER_SIZE)
        return fail(`O moinho precisa de ${HOPPER_SIZE} trigos colhidos para moer.`);
      const s = bump(addGood(state, "farinha", 1), "farinha");
      const res = done(
        { ...s, extras: { ...extrasOf(s), hopper: 0 } },
        0,
        xp,
        "Saiu 1 saco de farinha para a despensa.",
        0,
        "farinha",
      );
      // Volta a esperar trigo: só conta de novo com mais 5.
      return res.ok
        ? {
            ...res,
            state: { ...res.state, objects: replace(res.state, obj.id, { lastCollect: null }) },
          }
        : res;
    }
    case "casa": {
      if (ex.pantry.farinha < CAKE_NEEDS.farinha || ex.pantry.ovo < CAKE_NEEDS.ovo)
        return fail("A vovó precisa de 1 farinha e 3 ovos na despensa para assar o bolo.");
      const pantry = {
        ...ex.pantry,
        farinha: ex.pantry.farinha - CAKE_NEEDS.farinha,
        ovo: ex.pantry.ovo - CAKE_NEEDS.ovo,
      };
      return done(
        bump({ ...state, extras: { ...ex, pantry: { ...pantry, bolo: pantry.bolo + 1 } } }, "bolo"),
        0,
        xp,
        "A vovó assou um bolo! Ele foi para a despensa.",
        0,
        "bolo",
      );
    }
    case "barraca_feira": {
      if (ex.customer) return fail("O freguês ainda está esperando as colheitas dele.");
      const pool = orderCrops(state.level);
      const crop = pool[Math.floor(roll * pool.length) % pool.length] ?? "trigo";
      const res = done(
        { ...state, extras: { ...ex, customer: { crop, need: CUSTOMER_NEED, have: 0 } } },
        0,
        xp,
        `Chegou um freguês: quer ${CUSTOMER_NEED} ${CROPS[crop].name.toLowerCase()} e paga o dobro.`,
      );
      return res.ok
        ? {
            ...res,
            state: { ...res.state, objects: replace(res.state, obj.id, { lastCollect: null }) },
          }
        : res;
    }
    case "lagoa":
      return done(
        bump(addGood(state, "peixe", 1), "peixe"),
        0,
        xp,
        "Você pescou um peixe!",
        0,
        "peixe",
      );
    case "piquenique": {
      const who = roll < 0.5 ? "O Zé" : "A Dona Clô";
      const coins = produceOf("piquenique")?.coins ?? 60;
      return done(
        bump(state, "presente"),
        coins,
        xp,
        `${who} veio lanchar e deixou ${coins} moedas de presente.`,
      );
    }
    case "cerejeira_flor": {
      state = bump(state, "presente");
      if (roll < 0.05) return done(state, 0, xp, "Presente surpresa: 1 Nota Verde!", 1);
      if (roll < 0.4) {
        const tank = fuelNow(state, now);
        const fuel = Math.min(fuelMax(state.level), tank.fuel + 5);
        return done(
          { ...state, fuel, fuelAt: tank.fuelAt },
          0,
          xp,
          "Presente surpresa: +5 de combustível!",
        );
      }
      const coins = 60 + Math.round(roll * 90);
      return done(state, coins, xp, `Presente surpresa: ${coins} moedas!`);
    }
    default:
      if (FLOWER_SET.has(obj.kind))
        return done(
          bump(addGood(state, "buque", 1), "buque"),
          0,
          xp,
          "Um buquê foi para a despensa.",
          0,
          "buque",
        );
      return null;
  }
}

/** Carrinho de Mão: colhe de uma vez os canteiros prontos encostados nele. */
export function cartHarvest(state: GameState, id: string, now: number, roll = 1): Result {
  const cart = find(state, id);
  if (!cart || cart.kind !== "carrinho_mao") return fail("Carrinho não encontrado.");
  const ready = state.objects.filter(
    (o) =>
      o.kind === "plot" &&
      !!o.crop &&
      cropProgress(o, now) >= 1 &&
      !isWithered(o, now, state) &&
      gap(rectOf(o), rectOf(cart)) <= 1,
  );
  if (ready.length === 0) return fail("Nenhum canteiro pronto encostado no carrinho.");
  let out: Result | null = null;
  let n = 0;
  for (const o of ready) {
    const r = harvest(out?.ok ? out.state : state, o.id, now, reroll(roll, ++n));
    if (!r.ok) continue;
    out =
      out && out.ok
        ? {
            ...r,
            coins: out.coins + r.coins,
            xp: out.xp + r.xp,
            golden: !!out.golden || !!r.golden,
            leveledTo: r.leveledTo ?? out.leveledTo,
          }
        : r;
  }
  if (!out || !out.ok) return fail("Nenhum canteiro pronto encostado no carrinho.");
  return {
    ...out,
    state: bump(out.state, "carrinho"),
    count: n,
    note: `O carrinho levou ${n} ${n === 1 ? "colheita" : "colheitas"} de uma vez.`,
  };
}

/** Resgata o próximo nível de um troféu do mural (bronze, prata ou ouro). */
export function claimTrophy(state: GameState, id: string): Result {
  const t = TROPHIES.find((x) => x.id === id);
  if (!t) return fail("Troféu não encontrado.");
  const claimed = trophyClaimed(state, id);
  if (claimed >= 3) return fail("Esse troféu já está no ouro.");
  if (trophyTier(state, t) <= claimed) return fail("Ainda falta para o próximo nível.");
  const prize = TIER_PRIZES[claimed]!;
  const ex = extrasOf(state);
  const res = reward(
    { ...state, extras: { ...ex, trophies: { ...ex.trophies, [id]: claimed + 1 } } },
    prize.coins,
    0,
    prize.cash,
  );
  return res.ok ? { ...res, note: `${t.name}: ${TIER_NAMES[claimed]}!` } : res;
}

/** Vende um produto da despensa. */
export function sellGood(state: GameState, good: GoodId): Result {
  const ex = extrasOf(state);
  if (ex.pantry[good] < 1) return fail(`Não há ${GOODS[good].name.toLowerCase()} na despensa.`);
  return reward(
    { ...state, extras: { ...ex, pantry: { ...ex.pantry, [good]: ex.pantry[good] - 1 } } },
    GOODS[good].coins,
    GOODS[good].xp,
  );
}

/** Rega a planta: adianta parte do tempo de crescer, uma vez por plantio. */
export function water(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop || plot.plantedAt === null)
    return fail("Regue um canteiro plantado.");
  if (cropProgress(plot, now) >= 1) return fail("Essa já está pronta para colher.");
  if (plot.watered) return fail("Essa planta já foi regada.");
  const ahead = Math.round(CROPS[plot.crop].growMs * waterSpeedup(state));
  return reward(
    {
      ...state,
      objects: replace(state, plotId, { plantedAt: plot.plantedAt - ahead, watered: true }),
      stats: { ...state.stats, watered: state.stats.watered + 1 },
    },
    0,
    WATER_XP,
  );
}

/** Limpa com a foice uma planta que murchou: a terra volta a ser grama e precisa ser arada. */
export function clearWithered(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !isWithered(plot, now, state))
    return fail("Não há planta murcha aqui.");
  return reward({ ...state, objects: state.objects.filter((o) => o.id !== plotId) }, 0, 0);
}

/** Revive com Notas Verdes uma planta que murchou: ela volta pronta para colher. */
export function revive(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop || !isWithered(plot, now, state))
    return fail("Não há planta murcha aqui.");
  const price = reviveCost(plot);
  if (state.cash < price) return fail(`Faltam ${price - state.cash} Notas Verdes.`);
  return reward(
    {
      ...state,
      cash: state.cash - price,
      objects: replace(state, plotId, { plantedAt: now - CROPS[plot.crop].growMs }),
    },
    0,
    0,
  );
}

export function boost(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop) return fail("Nada para acelerar aqui.");
  if (cropProgress(plot, now) >= 1) return fail("Já está pronto para colher.");
  const price = boostCost(plot, now);
  if (state.cash < price) return fail(`Faltam ${price - state.cash} Notas Verdes.`);
  return reward(
    {
      ...state,
      cash: state.cash - price,
      objects: replace(state, plotId, { plantedAt: now - CROPS[plot.crop].growMs }),
    },
    0,
    0,
  );
}

export const protectionLeft = (state: GameState, now: number) =>
  state.protect ? Math.max(0, state.protect.until - now) : 0;

/**
 * Compra horas de proteção contra murchar. Somam com a que ainda vale; se a anterior já venceu,
 * cada planta viva guarda quando o relógio dela recomeçou antes de a nova tomar o lugar.
 */
export function buyProtection(state: GameState, hours: number, now: number): Result {
  const offer = PROTECTIONS.find((p) => p.hours === hours);
  if (!offer) return fail("Essa proteção não existe.");
  if (state.cash < offer.cash) return fail(`Faltam ${offer.cash - state.cash} Notas Verdes.`);
  const ms = hours * 3_600_000;
  const old = state.protect;
  const active = !!old && old.until > now;
  const objects =
    old && !active
      ? state.objects.map((o) => {
          const at = witherAt(o, state);
          if (o.kind !== "plot" || at === null || at <= now || o.plantedAt === null) return o;
          return {
            ...o,
            witherFrom: { at: at - witherAfterMs(CROPS[o.crop!].growMs), planted: o.plantedAt },
          };
        })
      : state.objects;
  const protect = active
    ? { from: old.from, until: old.until + ms }
    : { from: now, until: now + ms };
  return reward({ ...state, objects, cash: state.cash - offer.cash, protect }, 0, 0);
}

/** Acelerador: adianta de uma vez as plantações que estão crescendo ou os animais produzindo. */
export function speedUp(state: GameState, kind: SpeedupKind, now: number): Result {
  const offer = SPEEDUPS[kind];
  if (state.cash < offer.cash) return fail(`Faltam ${offer.cash - state.cash} Notas Verdes.`);
  const ms = offer.hours * 3_600_000;
  let moved = 0;
  const objects = state.objects.map((o) => {
    if (kind === "plantas") {
      if (o.kind !== "plot" || !o.crop || o.plantedAt === null || cropProgress(o, now) >= 1)
        return o;
      moved++;
      return { ...o, plantedAt: Math.max(o.plantedAt - ms, now - CROPS[o.crop].growMs) };
    }
    if (o.kind === "plot" || STRUCTURES[o.kind].tab !== "animais" || o.lastCollect === null)
      return o;
    if (!produceOf(o.kind) || produceProgress(o, now) >= 1) return o;
    moved++;
    return { ...o, lastCollect: Math.max(o.lastCollect - ms, now - cycleMs(o)) };
  });
  if (moved === 0)
    return fail(
      kind === "plantas"
        ? "Nenhuma plantação está crescendo agora."
        : "Nenhum animal está produzindo agora.",
    );
  return {
    ...reward({ ...state, objects, cash: state.cash - offer.cash }, 0, 0),
    count: moved,
  } as Result;
}

export function place(
  state: GameState,
  type: StructureId,
  col: number,
  row: number,
  now: number,
): Result {
  const def = STRUCTURES[type];
  if (state.level < def.level) return fail(`${def.name} libera no nível ${def.level}.`);
  if (state.coins < def.cost) return fail(`Faltam ${def.cost - state.coins} moedas.`);
  const cashPrice = CASH_PRICE[type] ?? 0;
  if (state.cash < cashPrice) return fail(`Faltam ${cashPrice - state.cash} Notas Verdes.`);
  if (!hasRoomFor(state, type)) return fail(noRoomText(type));
  if (!canOccupy(state, col, row, def.w, def.h)) return fail("Não cabe aqui.");
  const obj: FarmObject = {
    id: `o${state.nextId}`,
    kind: type,
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    // Com as funções novas, o Moinho só começa a contar quando recebe os 5 trigos.
    lastCollect: produceOf(type) && !(itemFxOn() && type === "moinho") ? now : null,
    watered: false,
  };
  return reward(
    {
      ...state,
      objects: [...state.objects, obj],
      nextId: state.nextId + 1,
      stats: {
        ...state.stats,
        bought: { ...state.stats.bought, [type]: state.stats.bought[type] + 1 },
      },
    },
    -def.cost,
    0,
    -cashPrice,
  );
}

export function move(state: GameState, id: string, col: number, row: number): Result {
  const obj = find(state, id);
  if (!obj) return fail("Objeto não encontrado.");
  const { w, h } = sizeOf(obj.kind);
  if (!canOccupy(state, col, row, w, h, id)) return fail("Não cabe aqui.");
  return reward({ ...state, objects: replace(state, id, { col, row }) }, 0, 0);
}

export function rotate(state: GameState, id: string): Result {
  const obj = find(state, id);
  if (!obj) return fail("Objeto não encontrado.");
  return reward({ ...state, objects: replace(state, id, { flip: !obj.flip }) }, 0, 0);
}

/** Começa a obra do próximo nível (levels.ts). A construção segue funcionando durante a obra. */
export function upgrade(state: GameState, id: string, now: number): Result {
  const obj = find(state, id);
  if (!obj || obj.kind === "plot") return fail("Construção não encontrada.");
  const next = nextLevel(obj);
  if (!next) return fail(`${STRUCTURES[obj.kind].name} já está no nível máximo.`);
  const block = upgradeBlock(state, obj, now);
  if (block) return fail(block);
  if (state.coins < next.cost) return fail(`Faltam ${next.cost - state.coins} moedas.`);
  return reward(
    { ...state, objects: replace(state, id, { obra: now + next.ms }) },
    -next.cost,
    Math.round(next.cost / 10),
  );
}

/** Termina as obras que já passaram da hora: o nível sobe. */
export function settleWorks(state: GameState, now: number): GameState {
  if (!state.objects.some((o) => workDone(o, now))) return state;
  return {
    ...state,
    objects: state.objects.map((o) => {
      if (!workDone(o, now)) return o;
      const { obra: _done, ...rest } = o;
      return { ...rest, up: (o.up ?? 0) + 1 };
    }),
  };
}

/** Termina a obra na hora com Notas Verdes (1 a cada 4 horas que faltam). */
export function finishWork(state: GameState, id: string, now: number): Result {
  const obj = find(state, id);
  if (!obj || obj.obra === undefined) return fail("Não há obra aqui.");
  const cost = finishWorkCost(obj, now);
  if (state.cash < cost) return fail(`Faltam ${cost - state.cash} Notas Verdes.`);
  const done = settleWorks({ ...state, objects: replace(state, id, { obra: now }) }, now);
  return reward(done, 0, 0, -cost);
}

export function refundOf(obj: FarmObject): number {
  return obj.kind === "plot" ? 0 : Math.floor(STRUCTURES[obj.kind].cost / 2);
}

export function remove(state: GameState, id: string): Result {
  const obj = find(state, id);
  if (!obj) return fail("Nada para remover aqui.");
  if (obj.kind !== "plot" && isHouse(obj.kind)) {
    const left = capacity(state, obj.kind) - slotsOf(obj);
    if (headcount(state, obj.kind) > left)
      return fail("Os bichos ficariam sem casa. Venda ou tire alguns bichos antes.");
  }
  return reward({ ...state, objects: state.objects.filter((o) => o.id !== id) }, refundOf(obj), 0);
}

/** Itens guardados no baú. */
export const storedOf = (state: GameState): FarmObject[] => state.stored ?? [];

/** O que há no baú, agrupado por tipo, na ordem em que foi guardado. */
export function storedKinds(state: GameState): { kind: StructureId; count: number }[] {
  const out: { kind: StructureId; count: number }[] = [];
  for (const o of storedOf(state)) {
    if (o.kind === "plot") continue;
    const row = out.find((r) => r.kind === o.kind);
    if (row) row.count++;
    else out.push({ kind: o.kind, count: 1 });
  }
  return out;
}

/** Tira um item do terreno e guarda no baú, sem vender. */
export function store(state: GameState, id: string): Result {
  const obj = find(state, id);
  if (!obj) return fail("Nada para guardar aqui.");
  if (obj.kind === "plot") return fail("Canteiros não vão para o baú. Use a Pá para remover.");
  if ((obj.housed?.length ?? 0) > 0) return fail("Solte os bichos de dentro antes de guardar.");
  if (isHouse(obj.kind)) {
    const left = capacity(state, obj.kind) - slotsOf(obj);
    if (headcount(state, obj.kind) > left)
      return fail("Os bichos ficariam sem casa. Guarde ou venda alguns bichos antes.");
  }
  return reward(
    {
      ...state,
      objects: state.objects.filter((o) => o.id !== id),
      stored: [...storedOf(state), obj],
    },
    0,
    0,
  );
}

/** Tira um item do baú e coloca de volta no terreno. */
export function placeStored(state: GameState, kind: StructureId, col: number, row: number): Result {
  const obj = storedOf(state).find((o) => o.kind === kind);
  if (!obj) return fail(`Não há ${STRUCTURES[kind].name} no baú.`);
  const roomy =
    kind === "estufa" ? !state.objects.some((o) => o.kind === "estufa") : hasRoomFor(state, kind);
  if (!roomy) return fail(noRoomText(kind));
  const { w, h } = sizeOf(kind);
  if (!canOccupy(state, col, row, w, h)) return fail("Não cabe aqui.");
  return reward(
    {
      ...state,
      objects: [...state.objects, { ...obj, col, row }],
      stored: storedOf(state).filter((o) => o.id !== obj.id),
    },
    0,
    0,
  );
}

export function claimMission(state: GameState, missionId: string): Result {
  const mission = MISSIONS.find((m) => m.id === missionId);
  if (!mission) return fail("Missão não encontrada.");
  if (state.claimed.includes(missionId)) return fail("Missão já resgatada.");
  if (mission.progress(state.stats) < mission.goal) return fail("Missão ainda não concluída.");
  return reward(
    { ...state, claimed: [...state.claimed, missionId] },
    mission.coins,
    mission.xp,
    mission.cash,
  );
}

/** Combustível de agora, somando as recargas desde a última conta. */
export function fuelNow(state: GameState, now: number): { fuel: number; fuelAt: number } {
  const max = fuelMax(state.level);
  if (state.fuel >= max) return { fuel: max, fuelAt: now };
  const gained = Math.max(0, Math.floor((now - state.fuelAt) / FUEL_EVERY_MS));
  const fuel = Math.min(max, state.fuel + gained);
  return { fuel, fuelAt: fuel >= max ? now : state.fuelAt + gained * FUEL_EVERY_MS };
}

/**
 * Pescaria: lançar a linha no laguinho do fundo gasta combustível, e as iscas escolhidas na barra
 * são pagas na hora (moedas ou Notas Verdes).
 */
export function castLine(state: GameState, now: number, baits: readonly BaitId[] = []): Result {
  const tank = fuelNow(state, now);
  if (tank.fuel < FISH_FUEL)
    return fail(
      `Falta combustível: cada lançada gasta ${FISH_FUEL} e ele enche +1 a cada ${FUEL_EVERY_MS / 1000} segundos.`,
    );
  const cost = baitCost(baits);
  if (state.coins < cost.coins)
    return fail(`Faltam ${cost.coins - state.coins} moedas para as iscas.`);
  if (state.cash < cost.cash)
    return fail(`Faltam ${cost.cash - state.cash} Notas Verdes para a ceva.`);
  const full = tank.fuel >= fuelMax(state.level);
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - cost.coins,
      cash: state.cash - cost.cash,
      fuel: tank.fuel - FISH_FUEL,
      fuelAt: full ? now : tank.fuelAt,
    },
    coins: -cost.coins,
    xp: 0,
    leveledTo: null,
  };
}

/**
 * O peixe chegou na margem: paga moedas e XP, conta para o troféu Pescador e entra no álbum; o
 * primeiro de cada espécie rende FISH_FIRST_XP a mais.
 */
export function landFish(state: GameState, fish: FishId): Result {
  const def = FISHES[fish];
  const book = state.fishBook ?? {};
  const first = !book[fish];
  const next = { ...bump(state, "peixe"), fishBook: { ...book, [fish]: (book[fish] ?? 0) + 1 } };
  const res = reward(next, def.coins, def.xp + (first ? FISH_FIRST_XP : 0));
  return res.ok && first ? { ...res, note: `${def.name} entrou no seu álbum de peixes!` } : res;
}

/** Milissegundos até o próximo litro (0 com o tanque cheio). */
export function fuelNextIn(state: GameState, now: number): number {
  const f = fuelNow(state, now);
  return f.fuel >= fuelMax(state.level) ? 0 : f.fuelAt + FUEL_EVERY_MS - now;
}

/** Os 4 quadrados que a máquina alcança, a partir do canto de cima (sem sair do mapa). */
export function machineCells(
  col: number,
  row: number,
  size = GRID_SIZE,
  span = 2,
): { col: number; row: number }[] {
  const c = Math.max(0, Math.min(size - span, col));
  const r = Math.max(0, Math.min(size - span, row));
  const cells: { col: number; row: number }[] = [];
  for (let dr = 0; dr < span; dr++)
    for (let dc = 0; dc < span; dc++) cells.push({ col: c + dc, row: r + dr });
  return cells;
}

/** Lado da área da máquina: com a Colheitadeira no sítio, a ferramenta dela colhe 3x3. */
export function machineSpan(state: GameState, machine: MachineId): number {
  return itemFxOn() &&
    machine === "colheitadeira" &&
    state.objects.some((o) => o.kind === "colheitadeira")
    ? 3
    : 2;
}

/** Quadrados (dos 4) em que a máquina tem o que fazer agora. */
export function machineTargets(
  state: GameState,
  machine: MachineId,
  col: number,
  row: number,
  now: number,
): { col: number; row: number }[] {
  return machineCells(col, row, state.size, machineSpan(state, machine)).filter(
    ({ col: c, row: r }) => {
      const o = objectAt(state, c, r);
      if (machine === "trator") return !o;
      if (!o || o.kind !== "plot") return false;
      if (machine === "semeadeira") return !o.crop;
      return !!o.crop && cropProgress(o, now) >= 1 && !isWithered(o, now, state);
    },
  );
}

/**
 * Usa uma máquina nos 4 canteiros de uma vez, gastando 1 de combustível. Cada canteiro custa o
 * mesmo que o trabalho à mão (arar, semente); para quando as moedas acabam.
 */
export function runMachine(
  state: GameState,
  machine: MachineId,
  col: number,
  row: number,
  now: number,
  options: { crop?: CropId | null; roll?: () => number } = {},
): Result {
  const def = MACHINES[machine];
  if (state.level < def.level) return fail(`${def.name} libera no nível ${def.level}.`);
  const tank = fuelNow(state, now);
  if (tank.fuel < 1)
    return fail(`Sem combustível. Ele enche sozinho: +1 a cada ${FUEL_EVERY_MS / 1000} segundos.`);
  const crop = options.crop ?? null;
  if (machine === "semeadeira") {
    if (!crop) return fail("Escolha a semente da Semeadeira.");
    if (state.level < CROPS[crop].level)
      return fail(`${CROPS[crop].name} libera no nível ${CROPS[crop].level}.`);
  }
  const targets = machineTargets(state, machine, col, row, now);
  if (targets.length === 0) {
    const what =
      machine === "trator"
        ? "grama livre para arar"
        : machine === "semeadeira"
          ? "canteiro vazio para plantar"
          : "planta pronta para colher";
    const n = machineSpan(state, machine) ** 2;
    return fail(`Não há ${what} nesses ${n} quadrados.`);
  }
  let cur = state;
  let coins = 0;
  let xp = 0;
  let count = 0;
  let golden = false;
  let mastery: number | undefined;
  let lastError = "";
  const fx = itemFxOn();
  const finder = fx && machine === "trator" && state.objects.some((o) => o.kind === "trator");
  const replant =
    fx && machine === "colheitadeira" && state.objects.some((o) => o.kind === "semeadeira");
  let foundFuel = 0;
  let foundCoins = 0;
  let replanted = 0;
  for (const { col: c, row: r } of targets) {
    const obj = objectAt(cur, c, r);
    const harvestedCrop = obj?.crop ?? null;
    const res =
      machine === "trator"
        ? plow(cur, c, r)
        : machine === "semeadeira"
          ? plant(cur, obj?.id ?? "", crop as CropId, now)
          : harvest(cur, obj?.id ?? "", now, options.roll ? options.roll() : 1);
    if (!res.ok) {
      lastError = res.reason;
      break;
    }
    cur = res.state;
    coins += res.coins;
    xp += res.xp;
    count += 1;
    golden ||= !!res.golden;
    if (res.mastery) mastery = res.mastery;
    if (finder) {
      const luck = options.roll ? options.roll() : 1;
      if (luck < TRACTOR_FIND_CHANCE / 3) foundFuel += 1;
      else if (luck < TRACTOR_FIND_CHANCE) foundCoins += TRACTOR_FIND_COINS;
    }
    if (replant && harvestedCrop && obj) {
      // A colheita devolve a terra à grama: a semeadeira ara e planta de novo (o arado é cobrado).
      const ready = cur.objects.some((o) => o.id === obj.id) ? cur : null;
      const plowed = ready ? null : plow(cur, c, r);
      const base = ready ?? (plowed?.ok ? plowed.state : null);
      const plotId = ready ? obj.id : base?.objects[base.objects.length - 1]?.id;
      const again = base && plotId ? plant(base, plotId, harvestedCrop, now) : fail("");
      if (again.ok) {
        cur = again.state;
        coins += again.coins + (plowed?.ok ? plowed.coins : 0);
        replanted += 1;
      }
    }
  }
  if (count === 0) return fail(lastError || "Nada para fazer aqui.");
  const left = fuelNow(cur, now);
  const fuelAt = left.fuel >= fuelMax(cur.level) ? now : left.fuelAt;
  const notes: string[] = [];
  if (foundCoins) notes.push(`O trator achou ${foundCoins} moedas na terra.`);
  if (foundFuel) notes.push(`O trator achou ${foundFuel} de combustível.`);
  if (replanted)
    notes.push(
      `A semeadeira replantou ${replanted} ${replanted === 1 ? "canteiro" : "canteiros"}.`,
    );
  return {
    ok: true,
    state: {
      ...(foundFuel || foundCoins
        ? bump(cur, "achado", foundFuel + foundCoins / TRACTOR_FIND_COINS)
        : cur),
      coins: cur.coins + foundCoins,
      fuel: Math.min(fuelMax(cur.level), left.fuel - 1 + foundFuel),
      fuelAt,
    },
    coins: coins + foundCoins,
    xp,
    ...(notes.length ? { note: notes.join(" ") } : {}),
    leveledTo: cur.level > state.level ? cur.level : null,
    golden,
    count,
    ...(mastery ? { mastery } : {}),
  };
}

/** Ajudas de agora, somando as que voltaram com o tempo. */
export function helpsNow(state: GameState, now: number): { helps: number; helpsAt: number } {
  const n = state.neighbor;
  if (n.helps >= HELPS_MAX) return { helps: HELPS_MAX, helpsAt: now };
  const gained = Math.max(0, Math.floor((now - n.helpsAt) / HELP_EVERY_MS));
  const helps = Math.min(HELPS_MAX, n.helps + gained);
  return { helps, helpsAt: helps >= HELPS_MAX ? now : n.helpsAt + gained * HELP_EVERY_MS };
}

export function helpNextIn(state: GameState, now: number): number {
  const h = helpsNow(state, now);
  return h.helps >= HELPS_MAX ? 0 : h.helpsAt + HELP_EVERY_MS - now;
}

/** Só plantações e animais aceitam ajuda (regar ou alimentar), na fazenda do Zé ou de um amigo. */
export function canHelp(piece: Pick<NeighborPiece, "kind"> & { crop?: CropId | null }): boolean {
  if (piece.kind === "plot") return !!piece.crop;
  return STRUCTURES[piece.kind]?.tab === "animais";
}

/**
 * Rega ou alimenta algo na fazenda do Zé. Cada ajuda gasta 1 das 5 e rende moedas e XP; a quinta
 * da rodada traz o bônus e libera tudo para ser ajudado de novo.
 */
export function helpNeighbor(state: GameState, pieceId: string, now: number): Result {
  const piece = NEIGHBOR_FARM.find((p) => p.id === pieceId);
  if (!piece || !canHelp(piece)) return fail("Aqui não precisa de ajuda.");
  return spendHelp(state, pieceId, now);
}

/** Chave da ajuda num amigo: o id do item não se repete com os do Zé nem entre amigos. */
export const friendHelpKey = (friendId: string, objId: string) => `${friendId}:${objId}`;

/**
 * Rega ou alimenta algo na fazenda de um amigo de verdade. Usa as mesmas ajudas e o mesmo bônus
 * do Zé, e só mexe no jogo de quem ajuda: a fazenda do amigo não muda.
 */
export function helpFriend(
  state: GameState,
  friendId: string,
  obj: Pick<FarmObject, "id" | "kind" | "crop">,
  now: number,
): Result {
  if (!canHelp(obj)) return fail("Aqui não precisa de ajuda.");
  return spendHelp(state, friendHelpKey(friendId, obj.id), now);
}

function spendHelp(state: GameState, key: string, now: number): Result {
  if (state.neighbor.helpedIds.includes(key))
    return fail("Você já ajudou aqui. Escolha outra plantação ou animal.");
  const tank = helpsNow(state, now);
  if (tank.helps < 1) return fail("Suas ajudas acabaram. Elas voltam com o tempo.");
  const helpedIds = [...state.neighbor.helpedIds, key];
  const bonus = helpedIds.length >= HELPS_MAX;
  const left = tank.helps - 1;
  const res = reward(
    {
      ...state,
      neighbor: {
        helps: left,
        helpsAt: tank.helps >= HELPS_MAX ? now : tank.helpsAt,
        helpedIds: bonus ? [] : helpedIds,
      },
      stats: { ...state.stats, helped: state.stats.helped + 1 },
    },
    HELP_COINS + (bonus ? HELP_BONUS.coins : 0),
    HELP_XP + (bonus ? HELP_BONUS.xp : 0),
    bonus ? HELP_BONUS.cash : 0,
  );
  return res.ok ? { ...res, bonus } : res;
}

/** Próxima expansão de terreno à venda (null quando já está no máximo). */
export const nextExpansion = (state: GameState) =>
  EXPANSIONS.find((e) => e.size > state.size) ?? null;

/** Compra a próxima expansão: o terreno cresce nas bordas e nada sai do lugar. */
export function buyExpansion(state: GameState): Result {
  const next = nextExpansion(state);
  if (!next) return fail("O terreno já está no tamanho máximo.");
  if (state.level < next.level)
    return fail(`A expansão ${next.size}x${next.size} libera no nível ${next.level}.`);
  if (state.coins < next.cost) return fail(`Faltam ${next.cost - state.coins} moedas.`);
  return reward({ ...state, size: next.size }, -next.cost, Math.round(next.cost / 20));
}

export const orderReady = (order: Order, state?: GameState) =>
  order.items.every((i) => i.have >= i.need) &&
  (order.goods ?? []).every((g) => !state || extrasOf(state).pantry[g.good] >= g.need);

export function deliverOrder(state: GameState, orderId: number): Result {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return fail("Pedido não encontrado.");
  if (!orderReady(order)) return fail("Ainda faltam colheitas para este pedido.");
  if (!orderReady(order, state)) {
    const g = (order.goods ?? []).find((x) => extrasOf(state).pantry[x.good] < x.need)!;
    return fail(`Falta ${GOODS[g.good].name.toLowerCase()} na despensa para este pedido.`);
  }
  const ex = extrasOf(state);
  const pantry = { ...ex.pantry };
  for (const g of order.goods ?? []) pantry[g.good] -= g.need;
  const res = reward(
    {
      ...state,
      ...(order.goods?.length ? { extras: { ...ex, pantry } } : {}),
      orders: state.orders.filter((o) => o.id !== orderId),
      stats: { ...state.stats, orders: state.stats.orders + 1 },
    },
    order.coins,
    order.xp,
    order.cash,
  );
  return res.ok ? { ...res, state: fillOrders(res.state) } : res;
}

/** Dispensa um pedido e recebe outro no lugar, sem custo. */
export function swapOrder(state: GameState, orderId: number): Result {
  if (!state.orders.some((o) => o.id === orderId)) return fail("Pedido não encontrado.");
  return reward(
    fillOrders({ ...state, orders: state.orders.filter((o) => o.id !== orderId) }),
    0,
    0,
  );
}

/** Dia no fuso do jogador, no formato AAAA-MM-DD. */
export function dayKey(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function canClaimDaily(state: GameState, now: number): boolean {
  return state.dailyLast === null || dayKey(now) > state.dailyLast;
}

export function claimDaily(state: GameState, now: number): Result {
  if (!canClaimDaily(state, now)) return fail("O próximo presente chega amanhã.");
  const gift = DAILY_REWARDS[state.dailyCount % DAILY_REWARDS.length] ?? { coins: 50, cash: 0 };
  return reward(
    { ...state, dailyLast: dayKey(now), dailyCount: state.dailyCount + 1 },
    gift.coins,
    0,
    gift.cash,
  );
}

/** Presente do dia em dobro, depois de assistir a um vídeo opcional (versão para portais). */
export function claimDailyDouble(state: GameState, now: number): Result {
  if (!canClaimDaily(state, now)) return fail("O próximo presente chega amanhã.");
  const gift = DAILY_REWARDS[state.dailyCount % DAILY_REWARDS.length] ?? { coins: 50, cash: 0 };
  return reward(
    { ...state, dailyLast: dayKey(now), dailyCount: state.dailyCount + 1 },
    gift.coins * 2,
    0,
    gift.cash * 2,
  );
}

/** Balão que passa voando: tocar nele rende moedas conforme o nível. */
export function popBalloon(state: GameState): Result {
  return reward(state, 20 + state.level * 10, 2 + state.level);
}

/** Quantas plantas e produções estão esperando o jogador. */
export function countReady(state: GameState, now: number): number {
  return state.objects.filter((o) =>
    o.kind === "plot"
      ? !!o.crop && cropProgress(o, now) >= 1 && !isWithered(o, now, state)
      : canCollect(state, o, now),
  ).length;
}

export const SAFETY_GIFT = 30;

/** Evita que o jogador fique travado sem moedas e sem nada crescendo. */
export function safetyNet(
  state: GameState,
  now = Date.now(),
): { state: GameState; gifted: boolean } {
  const growing = state.objects.some(
    (o) => o.kind === "plot" && o.crop && !isWithered(o, now, state),
  );
  const producer = state.objects.some((o) => o.kind !== "plot" && produceOf(o.kind));
  const emptyPlot = state.objects.some(
    (o) => o.kind === "plot" && (!o.crop || isWithered(o, now, state)),
  );
  const needed = emptyPlot ? CROPS.trigo.cost : CROPS.trigo.cost + PLOW_COST;
  if (growing || producer || state.coins >= needed) return { state, gifted: false };
  return { state: { ...state, coins: state.coins + SAFETY_GIFT }, gifted: true };
}

export type TutorialStep = "arar" | "plantar" | "colher";

/** Primeiros passos: arar, plantar e colher. Some depois da primeira colheita ou ao pular. */
export function tutorialStep(state: GameState): TutorialStep | null {
  if (state.tutorialDone) return null;
  if (Object.values(state.stats.harvested).some((n) => n > 0)) return null;
  const plots = state.objects.filter((o) => o.kind === "plot");
  if (plots.length === 0) return "arar";
  return plots.some((o) => o.crop) ? "colher" : "plantar";
}

// ---------- Estufa do Cruzamento (cross.ts) ----------

export const crossBookOf = (state: GameState): CrossBook => state.cross ?? emptyCrossBook();

/** Quantas vezes a planta (comum ou híbrida) já foi colhida. */
export function timesHarvested(state: GameState, id: ParentId): number {
  return isHybrid(id) ? (crossBookOf(state).harvested[id] ?? 0) : state.stats.harvested[id];
}

/** Plantas que já dá para levar à Estufa: as que o jogador colheu pelo menos uma vez. */
export function crossParents(state: GameState): ParentId[] {
  const crops = CROP_ORDER.filter((c) => state.stats.harvested[c] > 0);
  const hybrids = (Object.keys(HYBRIDS) as HybridId[]).filter(
    (h) => (crossBookOf(state).harvested[h] ?? 0) > 0,
  );
  return [...crops, ...hybrids];
}

/** Tempo da híbrida dentro desta Estufa (cai com o nível da Estufa). */
export function crossGrowMs(obj: FarmObject): number {
  return obj.cross ? HYBRIDS[obj.cross.hybrid].growMs * crossTimeFactor(obj) : 0;
}

export function crossProgress(obj: FarmObject, now: number): number {
  if (!obj.cross) return 0;
  const p = (now - obj.cross.startedAt) / crossGrowMs(obj);
  return Math.min(1, Math.max(0, p));
}

export const crossReady = (obj: FarmObject, now: number) =>
  obj.kind === "estufa" && !!obj.cross && crossProgress(obj, now) >= 1;

/** Coloca duas plantas para cruzar na Estufa (as duas precisam já ter sido colhidas). */
export function startCross(
  state: GameState,
  estufaId: string,
  a: ParentId,
  b: ParentId,
  now: number,
): Result {
  const obj = find(state, estufaId);
  if (!obj || obj.kind !== "estufa") return fail("Use a Estufa do Cruzamento.");
  if (obj.cross) return fail("A Estufa já está cruzando uma planta.");
  if (a === b) return fail("Escolha duas plantas diferentes.");
  for (const p of [a, b]) {
    if (timesHarvested(state, p) <= 0)
      return fail(`Colha ${parentName(p)} pelo menos uma vez antes de cruzar.`);
  }
  const recipe = recipeFor(a, b);
  if (!recipe) return fail("Essas duas não cruzam. Veja as dicas no álbum.");
  if (state.level < recipe.level) return fail(`Esse cruzamento libera no nível ${recipe.level}.`);
  if (state.coins < recipe.cost)
    return fail(`Faltam ${recipe.cost - state.coins} moedas para cruzar.`);
  return reward(
    {
      ...state,
      objects: replace(state, estufaId, { cross: { hybrid: recipe.id, startedAt: now } }),
    },
    -recipe.cost,
    0,
  );
}

/** Colhe a planta híbrida pronta. A primeira de cada uma entra no álbum. */
export function collectCross(state: GameState, estufaId: string, now: number): Result {
  const obj = find(state, estufaId);
  if (!obj || obj.kind !== "estufa" || !obj.cross) return fail("A Estufa está vazia.");
  if (crossProgress(obj, now) < 1) return fail("O cruzamento ainda não terminou.");
  const def = HYBRIDS[obj.cross.hybrid];
  const book = crossBookOf(state);
  const isNew = !book.found.includes(def.id);
  const res = reward(
    {
      ...state,
      objects: state.objects.map((o) => {
        if (o.id !== estufaId) return o;
        const { cross: _done, ...rest } = o;
        return rest;
      }),
      cross: {
        found: isNew ? [...book.found, def.id] : book.found,
        harvested: { ...book.harvested, [def.id]: (book.harvested[def.id] ?? 0) + 1 },
      },
    },
    def.coins,
    def.xp,
  );
  if (!res.ok) return res;
  return {
    ...res,
    note: isNew
      ? `Descoberta nova: ${def.name}! Ela foi para o álbum da Estufa.`
      : `${def.name} colhida na Estufa.`,
  };
}
