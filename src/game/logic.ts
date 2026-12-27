import {
  BARN_BONUS,
  BOOST_CASH_COST,
  CROPS,
  GRID_SIZE,
  MISSIONS,
  PLOW_COST,
  PLOW_XP,
  START_CASH,
  START_COINS,
  STRUCTURES,
  levelForXp,
  type CropId,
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
}

export type Result =
  | { ok: true; state: GameState; coins: number; xp: number; leveledTo: number | null }
  | { ok: false; reason: string };

export function emptyStats(): Stats {
  return {
    plowed: 0,
    harvested: { trigo: 0, morango: 0, milho: 0, tomate: 0, abobora: 0 },
    bought: {
      cerca: 0,
      arvore: 0,
      galinheiro: 0,
      celeiro: 0,
      flores: 0,
      pinheiro: 0,
      cogumelos: 0,
    },
    collected: 0,
  };
}

export function createInitialState(): GameState {
  return {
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
  };
}

const fail = (reason: string): Result => ({ ok: false, reason });

function reward(state: GameState, coins: number, xp: number, cash = 0): Result {
  const newXp = state.xp + xp;
  const newLevel = levelForXp(newXp);
  const gained = Math.max(0, newLevel - state.level);
  return {
    ok: true,
    state: {
      ...state,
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
  if (col < 0 || row < 0 || col + w > GRID_SIZE || row + h > GRID_SIZE) return false;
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

export function produceProgress(obj: FarmObject, now: number): number {
  if (obj.kind === "plot") return 0;
  const produce = STRUCTURES[obj.kind].produce;
  if (!produce || obj.lastCollect === null) return 0;
  return Math.min(1, Math.max(0, (now - obj.lastCollect) / produce.everyMs));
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
  if (state.coins < def.cost) return fail(`Faltam ${def.cost - state.coins} moedas para ${def.name}.`);
  return reward({ ...state, objects: replace(state, plotId, { crop, plantedAt: now }) }, -def.cost, 0);
}

export function harvest(state: GameState, plotId: string, now: number): Result {
  const plot = find(state, plotId);
  if (!plot || plot.kind !== "plot" || !plot.crop) return fail("Nada para colher aqui.");
  if (cropProgress(plot, now) < 1) return fail("Ainda não está pronto.");
  const def = CROPS[plot.crop];
  const hasBarn = state.objects.some((o) => o.kind === "celeiro");
  const coins = hasBarn ? Math.round(def.coins * (1 + BARN_BONUS)) : def.coins;
  return reward(
    {
      ...state,
      objects: replace(state, plotId, { crop: null, plantedAt: null }),
      stats: {
        ...state.stats,
        harvested: { ...state.stats.harvested, [def.id]: state.stats.harvested[def.id] + 1 },
      },
    },
    coins,
    def.xp,
  );
}

export function collect(state: GameState, id: string, now: number): Result {
  const obj = find(state, id);
  if (!obj || obj.kind === "plot") return fail("Nada para coletar aqui.");
  const produce = STRUCTURES[obj.kind].produce;
  if (!produce) return fail("Nada para coletar aqui.");
  if (produceProgress(obj, now) < 1) return fail("Ainda não está pronto.");
  return reward(
    {
      ...state,
      objects: replace(state, id, { lastCollect: now }),
      stats: { ...state.stats, collected: state.stats.collected + 1 },
    },
    produce.coins,
    produce.xp,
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
  };
  return reward(
    {
      ...state,
      objects: [...state.objects, obj],
      nextId: state.nextId + 1,
      stats: { ...state.stats, bought: { ...state.stats.bought, [type]: state.stats.bought[type] + 1 } },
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

export const SAFETY_GIFT = 30;

/** Evita que o jogador fique travado sem moedas e sem nada crescendo. */
export function safetyNet(state: GameState): { state: GameState; gifted: boolean } {
  const growing = state.objects.some((o) => o.kind === "plot" && o.crop);
  const producer = state.objects.some((o) => o.kind !== "plot" && STRUCTURES[o.kind].produce);
  const emptyPlot = state.objects.some((o) => o.kind === "plot" && !o.crop);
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
