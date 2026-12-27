import type { AssetKey } from "@/config/assetsConfig";

export const GRID_SIZE = 12;
export const PLOW_COST = 5;
export const PLOW_XP = 1;
export const START_COINS = 200;
export const START_CASH = 5;
export const BOOST_CASH_COST = 1;
export const BARN_BONUS = 0.1;

export type CropId = "trigo" | "morango" | "milho" | "tomate" | "abobora";
export type StructureId =
  | "cerca"
  | "arvore"
  | "galinheiro"
  | "celeiro"
  | "flores"
  | "pinheiro"
  | "cogumelos";

export interface CropDef {
  id: CropId;
  name: string;
  growMs: number;
  cost: number;
  coins: number;
  xp: number;
  level: number;
}

export const CROPS: Record<CropId, CropDef> = {
  trigo: { id: "trigo", name: "Trigo", growMs: 15_000, cost: 10, coins: 25, xp: 5, level: 1 },
  morango: { id: "morango", name: "Morango", growMs: 45_000, cost: 25, coins: 60, xp: 12, level: 2 },
  milho: { id: "milho", name: "Milho", growMs: 120_000, cost: 50, coins: 120, xp: 25, level: 3 },
  tomate: { id: "tomate", name: "Tomate", growMs: 300_000, cost: 100, coins: 250, xp: 50, level: 5 },
  abobora: {
    id: "abobora",
    name: "Abóbora",
    growMs: 600_000,
    cost: 200,
    coins: 520,
    xp: 100,
    level: 7,
  },
};
export const CROP_ORDER: CropId[] = ["trigo", "morango", "milho", "tomate", "abobora"];

export interface ProduceDef {
  everyMs: number;
  coins: number;
  xp: number;
  label: string;
  readyAsset: AssetKey;
}

export interface StructureDef {
  id: StructureId;
  name: string;
  description: string;
  cost: number;
  level: number;
  w: number;
  h: number;
  tab: "animais" | "decoracoes";
  asset: AssetKey;
  produce?: ProduceDef;
}

export const STRUCTURES: Record<StructureId, StructureDef> = {
  cerca: {
    id: "cerca",
    name: "Cerca de Madeira",
    description: "Delimita a fazenda. Gire para mudar a direção.",
    cost: 30,
    level: 1,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "cerca",
  },
  flores: {
    id: "flores",
    name: "Canteiro de Flores",
    description: "Um toque de cor no terreno.",
    cost: 20,
    level: 1,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "flores",
  },
  cogumelos: {
    id: "cogumelos",
    name: "Cogumelos do Bosque",
    description: "Enfeite para os cantinhos.",
    cost: 45,
    level: 2,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "cogumelos",
  },
  pinheiro: {
    id: "pinheiro",
    name: "Pinheirinho",
    description: "Árvore decorativa, sempre verde.",
    cost: 90,
    level: 3,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "pinheiro",
  },
  celeiro: {
    id: "celeiro",
    name: "Celeiro Vermelho",
    description: "Ocupa 2x2. Colheitas rendem +10% de moedas.",
    cost: 1200,
    level: 6,
    w: 2,
    h: 2,
    tab: "decoracoes",
    asset: "celeiro",
  },
  arvore: {
    id: "arvore",
    name: "Árvore Frutífera",
    description: "Dá frutos a cada 1m 30s.",
    cost: 150,
    level: 2,
    w: 1,
    h: 1,
    tab: "animais",
    asset: "arvore",
    produce: { everyMs: 90_000, coins: 30, xp: 6, label: "Frutos", readyAsset: "arvore_frutos" },
  },
  galinheiro: {
    id: "galinheiro",
    name: "Galinheiro",
    description: "Ocupa 2x2. Dá ovos a cada 2 minutos.",
    cost: 450,
    level: 4,
    w: 2,
    h: 2,
    tab: "animais",
    asset: "galinheiro",
    produce: { everyMs: 120_000, coins: 70, xp: 12, label: "Ovos", readyAsset: "galinheiro_ovos" },
  },
};
export const STRUCTURE_ORDER: StructureId[] = [
  "arvore",
  "galinheiro",
  "cerca",
  "flores",
  "cogumelos",
  "pinheiro",
  "celeiro",
];

// XP total necessário para alcançar cada nível (índice 0 = nível 1).
const LEVEL_XP = [0, 40, 110, 230, 420, 700, 1100, 1650, 2400, 3400];
const EXTRA_LEVEL_STEP = 1500;

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  const last = LEVEL_XP[LEVEL_XP.length - 1] ?? 0;
  if (level <= LEVEL_XP.length) return LEVEL_XP[level - 1] ?? last;
  return last + (level - LEVEL_XP.length) * EXTRA_LEVEL_STEP;
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

export interface Stats {
  plowed: number;
  harvested: Record<CropId, number>;
  bought: Record<StructureId, number>;
  collected: number;
}

export interface MissionDef {
  id: string;
  title: string;
  goal: number;
  progress: (stats: Stats) => number;
  coins: number;
  xp: number;
  cash: number;
}

// As 3 primeiras são as missões iniciais; as seguintes aparecem conforme são resgatadas.
export const MISSIONS: MissionDef[] = [
  { id: "arar3", title: "Are 3 canteiros", goal: 3, progress: (s) => s.plowed, coins: 30, xp: 10, cash: 0 },
  {
    id: "trigo5",
    title: "Colha 5 Trigos",
    goal: 5,
    progress: (s) => s.harvested.trigo,
    coins: 60,
    xp: 20,
    cash: 0,
  },
  {
    id: "cerca1",
    title: "Compre 1 Cerca",
    goal: 1,
    progress: (s) => s.bought.cerca,
    coins: 40,
    xp: 5,
    cash: 1,
  },
  {
    id: "morango3",
    title: "Colha 3 Morangos",
    goal: 3,
    progress: (s) => s.harvested.morango,
    coins: 80,
    xp: 25,
    cash: 0,
  },
  { id: "arar10", title: "Are 10 canteiros", goal: 10, progress: (s) => s.plowed, coins: 100, xp: 30, cash: 0 },
  {
    id: "arvore1",
    title: "Plante 1 Árvore Frutífera",
    goal: 1,
    progress: (s) => s.bought.arvore,
    coins: 100,
    xp: 20,
    cash: 1,
  },
  {
    id: "milho5",
    title: "Colha 5 Milhos",
    goal: 5,
    progress: (s) => s.harvested.milho,
    coins: 250,
    xp: 60,
    cash: 0,
  },
  {
    id: "galinheiro1",
    title: "Construa 1 Galinheiro",
    goal: 1,
    progress: (s) => s.bought.galinheiro,
    coins: 300,
    xp: 50,
    cash: 2,
  },
  { id: "arar25", title: "Are 25 canteiros", goal: 25, progress: (s) => s.plowed, coins: 200, xp: 60, cash: 0 },
  {
    id: "coletar10",
    title: "Colete frutos ou ovos 10 vezes",
    goal: 10,
    progress: (s) => s.collected,
    coins: 300,
    xp: 80,
    cash: 1,
  },
  {
    id: "tomate5",
    title: "Colha 5 Tomates",
    goal: 5,
    progress: (s) => s.harvested.tomate,
    coins: 500,
    xp: 120,
    cash: 0,
  },
  {
    id: "enfeites5",
    title: "Compre 5 enfeites",
    goal: 5,
    progress: (s) => s.bought.flores + s.bought.cogumelos + s.bought.pinheiro,
    coins: 200,
    xp: 60,
    cash: 1,
  },
  {
    id: "celeiro1",
    title: "Construa o Celeiro Vermelho",
    goal: 1,
    progress: (s) => s.bought.celeiro,
    coins: 600,
    xp: 150,
    cash: 2,
  },
  {
    id: "abobora5",
    title: "Colha 5 Abóboras",
    goal: 5,
    progress: (s) => s.harvested.abobora,
    coins: 1000,
    xp: 250,
    cash: 2,
  },
  {
    id: "trigo50",
    title: "Colha 50 Trigos",
    goal: 50,
    progress: (s) => s.harvested.trigo,
    coins: 400,
    xp: 150,
    cash: 1,
  },
  {
    id: "colheita100",
    title: "Faça 100 colheitas",
    goal: 100,
    progress: (s) => Object.values(s.harvested).reduce((a, b) => a + b, 0),
    coins: 1500,
    xp: 400,
    cash: 3,
  },
];
export const VISIBLE_MISSIONS = 3;

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s}s`;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}
