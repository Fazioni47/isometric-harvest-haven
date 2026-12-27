import {
  BARN_BONUS,
  BOOST_CASH_COST,
  COMBO_MAX_BONUS,
  COMBO_STEP,
  COMBO_WINDOW_MS,
  CROPS,
  CROP_ORDER,
  EGGS,
  FOAL_CHANCE,
  SHELTERS,
  HELPS_MAX,
  HELP_BONUS,
  HELP_COINS,
  HELP_EVERY_MS,
  HELP_XP,
  FUEL_EVERY_MS,
  FUEL_MAX,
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
}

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

export function makeOrder(id: number, level: number): Order {
  const unlocked = CROP_ORDER.filter((c) => CROPS[c].level <= level);
  // Só as culturas mais recentes, para o pedido acompanhar o nível.
  const pool = unlocked.slice(-4);
  const first = Math.floor(hash01(id) * pool.length);
  const picks = [pool[first] ?? "trigo"];
  if (pool.length > 1 && hash01(id + 0.5) > 0.45) {
    const step = 1 + Math.floor(hash01(id + 0.25) * (pool.length - 1));
    picks.push(pool[(first + step) % pool.length] ?? "trigo");
  }
  const items = picks.map((crop, i) => {
    const slow = CROPS[crop].growMs >= 300_000;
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
export function fillOrders(state: GameState): GameState {
  if (state.orders.length >= VISIBLE_ORDERS) return state;
  const orders = [...state.orders];
  let nextOrder = state.nextOrder;
  while (orders.length < VISIBLE_ORDERS) orders.push(makeOrder(nextOrder++, state.level));
  return { ...state, orders, nextOrder };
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
    lastCollect: kind !== "plot" && STRUCTURES[kind].produce ? now : null,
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
  ];
  return { ...base, objects, nextId: n + 1, witherSince: now + STARTER_GRACE_MS };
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

/** Hora em que a planta pronta murcha se ninguém colher. */
export function witherAt(obj: FarmObject, witherSince: number): number | null {
  if (!obj.crop || obj.plantedAt === null) return null;
  const grow = CROPS[obj.crop].growMs;
  return Math.max(obj.plantedAt + grow, witherSince) + witherAfterMs(grow);
}

export function isWithered(obj: FarmObject, now: number, witherSince: number): boolean {
  const at = witherAt(obj, witherSince);
  return at !== null && now >= at;
}

/** Plantada, ainda crescendo e sem água: o regador ajuda. */
export function needsWater(obj: FarmObject, now: number): boolean {
  return obj.kind === "plot" && !!obj.crop && !obj.watered && cropProgress(obj, now) < 1;
}

export function waterSpeedup(state: GameState): number {
  return state.objects.some((o) => o.kind === "caixa_dagua") ? WATER_SPEEDUP_TANK : WATER_SPEEDUP;
}

/** Tempo de cada produção: abrigos com bichos dentro seguem o próprio ritmo. */
export function cycleMs(obj: FarmObject): number {
  if (obj.kind === "plot") return 0;
  const shelter = SHELTERS[obj.kind];
  if (shelter && obj.housed?.length) return shelter.everyMs;
  return STRUCTURES[obj.kind].produce?.everyMs ?? 0;
}

export function produceProgress(obj: FarmObject, now: number): number {
  if (obj.kind === "plot") return 0;
  const produce = STRUCTURES[obj.kind].produce;
  if (!produce || obj.lastCollect === null) return 0;
  return Math.min(1, Math.max(0, (now - obj.lastCollect) / cycleMs(obj)));
}

/** Quanto a coleta rende: o do próprio abrigo mais o de cada bicho guardado. */
export function yieldOf(obj: FarmObject): { coins: number; xp: number } {
  if (obj.kind === "plot") return { coins: 0, xp: 0 };
  const base = STRUCTURES[obj.kind].produce ?? { coins: 0, xp: 0 };
  let coins = base.coins;
  let xp = base.xp;
  for (const kind of obj.housed ?? []) {
    const p = STRUCTURES[kind].produce;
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
  if (isWithered(plot, now, state.witherSince))
    return fail("Essa planta murchou. Limpe o canteiro com a foice.");
  const def = CROPS[plot.crop];
  const hasBarn = state.objects.some((o) => o.kind === "celeiro");
  const { combo, comboAt, bestCombo } = nextCombo(state, now);
  const before = state.stats.harvested[def.id];
  const stars = masteryStars(before);
  const newStars = masteryStars(before + 1);
  const golden = roll < goldenChance(state);
  const bonus = (hasBarn ? BARN_BONUS : 0) + stars * MASTERY_BONUS + comboBonus(combo);
  const coins = Math.round(def.coins * (1 + bonus)) * (golden ? GOLDEN_MULTIPLIER : 1);
  const res = reward(
    {
      ...state,
      combo,
      comboAt,
      objects: replace(state, plotId, { crop: null, plantedAt: null, watered: false }),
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
  return res.ok ? { ...res, golden, ...(newStars > stars ? { mastery: newStars } : {}) } : res;
}

/**
 * Coleta a produção pronta. Abrigos com bichos dentro somam o rendimento de todos e sorteiam um
 * bônus (`roll` de 0 a 1): Ovo Misterioso no Galinheiro, chance de Potrinho no Estábulo.
 */
export function collect(state: GameState, id: string, now: number, roll = 1): Result {
  const obj = find(state, id);
  if (!obj || obj.kind === "plot") return fail("Nada para coletar aqui.");
  const produce = STRUCTURES[obj.kind].produce;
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
      if (housed.length < shelter.slots) housed = [...housed, "potrinho"];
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

/** Limpa com a foice uma planta que murchou, deixando o canteiro arado e vazio. */
export function clearWithered(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !isWithered(plot, now, state.witherSince))
    return fail("Não há planta murcha aqui.");
  return reward(
    { ...state, objects: replace(state, plotId, { crop: null, plantedAt: null, watered: false }) },
    0,
    0,
  );
}

/** Revive com Notas Verdes uma planta que murchou: ela volta pronta para colher. */
export function revive(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop || !isWithered(plot, now, state.witherSince))
    return fail("Não há planta murcha aqui.");
  if (state.cash < BOOST_CASH_COST) return fail("Notas Verdes insuficientes.");
  return reward(
    {
      ...state,
      cash: state.cash - BOOST_CASH_COST,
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
  if (state.cash < BOOST_CASH_COST) return fail("Notas Verdes insuficientes.");
  return reward(
    {
      ...state,
      cash: state.cash - BOOST_CASH_COST,
      objects: replace(state, plotId, { plantedAt: now - CROPS[plot.crop].growMs }),
    },
    0,
    0,
  );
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
  if (!canOccupy(state, col, row, def.w, def.h)) return fail("Não cabe aqui.");
  const obj: FarmObject = {
    id: `o${state.nextId}`,
    kind: type,
    col,
    row,
    flip: false,
    crop: null,
    plantedAt: null,
    lastCollect: def.produce ? now : null,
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

export function refundOf(obj: FarmObject): number {
  return obj.kind === "plot" ? 0 : Math.floor(STRUCTURES[obj.kind].cost / 2);
}

export function remove(state: GameState, id: string): Result {
  const obj = find(state, id);
  if (!obj) return fail("Nada para remover aqui.");
  return reward({ ...state, objects: state.objects.filter((o) => o.id !== id) }, refundOf(obj), 0);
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
): { col: number; row: number }[] {
  const c = Math.max(0, Math.min(size - 2, col));
  const r = Math.max(0, Math.min(size - 2, row));
  return [
    { col: c, row: r },
    { col: c + 1, row: r },
    { col: c, row: r + 1 },
    { col: c + 1, row: r + 1 },
  ];
}

/** Quadrados (dos 4) em que a máquina tem o que fazer agora. */
export function machineTargets(
  state: GameState,
  machine: MachineId,
  col: number,
  row: number,
  now: number,
): { col: number; row: number }[] {
  return machineCells(col, row, state.size).filter(({ col: c, row: r }) => {
    const o = objectAt(state, c, r);
    if (machine === "trator") return !o;
    if (!o || o.kind !== "plot") return false;
    if (machine === "semeadeira") return !o.crop;
    return !!o.crop && cropProgress(o, now) >= 1 && !isWithered(o, now, state.witherSince);
  });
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
  if (tank.fuel < 1) return fail("Sem combustível. Espere encher um pouco.");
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
    return fail(`Não há ${what} nesses 4 quadrados.`);
  }
  let cur = state;
  let coins = 0;
  let xp = 0;
  let count = 0;
  let golden = false;
  let mastery: number | undefined;
  let lastError = "";
  for (const { col: c, row: r } of targets) {
    const obj = objectAt(cur, c, r);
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
  }
  if (count === 0) return fail(lastError || "Nada para fazer aqui.");
  const left = fuelNow(cur, now);
  const fuelAt = left.fuel >= fuelMax(cur.level) ? now : left.fuelAt;
  return {
    ok: true,
    state: { ...cur, fuel: left.fuel - 1, fuelAt },
    coins,
    xp,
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

/** Só plantações e animais do Zé aceitam ajuda (regar ou alimentar). */
export function canHelp(piece: NeighborPiece): boolean {
  if (piece.kind === "plot") return !!piece.crop;
  return STRUCTURES[piece.kind].tab === "animais";
}

/**
 * Rega ou alimenta algo na fazenda do Zé. Cada ajuda gasta 1 das 5 e rende moedas e XP; a quinta
 * da rodada traz o bônus e libera tudo para ser ajudado de novo.
 */
export function helpNeighbor(state: GameState, pieceId: string, now: number): Result {
  const piece = NEIGHBOR_FARM.find((p) => p.id === pieceId);
  if (!piece || !canHelp(piece)) return fail("Aqui não precisa de ajuda.");
  if (state.neighbor.helpedIds.includes(pieceId))
    return fail("Você já ajudou aqui. Escolha outra plantação ou animal.");
  const tank = helpsNow(state, now);
  if (tank.helps < 1) return fail("Suas ajudas acabaram. Elas voltam com o tempo.");
  const helpedIds = [...state.neighbor.helpedIds, pieceId];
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

export const orderReady = (order: Order) => order.items.every((i) => i.have >= i.need);

export function deliverOrder(state: GameState, orderId: number): Result {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return fail("Pedido não encontrado.");
  if (!orderReady(order)) return fail("Ainda faltam colheitas para este pedido.");
  const res = reward(
    {
      ...state,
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

/** Balão que passa voando: tocar nele rende moedas conforme o nível. */
export function popBalloon(state: GameState): Result {
  return reward(state, 20 + state.level * 10, 2 + state.level);
}

/** Quantas plantas e produções estão esperando o jogador. */
export function countReady(state: GameState, now: number): number {
  return state.objects.filter((o) =>
    o.kind === "plot"
      ? !!o.crop && cropProgress(o, now) >= 1 && !isWithered(o, now, state.witherSince)
      : produceProgress(o, now) >= 1,
  ).length;
}

export const SAFETY_GIFT = 30;

/** Evita que o jogador fique travado sem moedas e sem nada crescendo. */
export function safetyNet(
  state: GameState,
  now = Date.now(),
): { state: GameState; gifted: boolean } {
  const growing = state.objects.some(
    (o) => o.kind === "plot" && o.crop && !isWithered(o, now, state.witherSince),
  );
  const producer = state.objects.some((o) => o.kind !== "plot" && STRUCTURES[o.kind].produce);
  const emptyPlot = state.objects.some(
    (o) => o.kind === "plot" && (!o.crop || isWithered(o, now, state.witherSince)),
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
