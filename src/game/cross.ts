import { CROPS, type CropId } from "./data";

/**
 * Estufa do Cruzamento (30/12/2026, pedido do Guilherme, no jeito do Dragon City): duas plantas que
 * o jogador já colheu cruzam dentro da Estufa e, depois de um tempo, sai uma planta híbrida nova,
 * que rende mais moedas e XP numa colheita do que as duas de origem juntas. As híbridas crescem na
 * própria Estufa (uma de cada vez) e ficam no álbum. As lendárias saem de duas híbridas.
 *
 * Conta das receitas (testada em cross.test.ts): o tempo é 1,25 vez a soma dos tempos das plantas
 * de origem, o XP também 1,25 vez a soma e as moedas 1,5 vez; o cruzamento custa o dobro das duas
 * sementes. Assim o XP por hora fica na média das plantas de origem e a Estufa nunca vira o jeito
 * mais rápido de subir de nível. As artes são as frutas da Estufa que já estavam guardadas
 * (FRUIT_ART em sitioArt.ts), sem gastar crédito.
 */
export type HybridId =
  | "maca_vento"
  | "maca_dourada"
  | "moranguinho_topete"
  | "cachinho_laranja"
  | "fruta_fogo"
  | "maca_mel"
  | "melancinha_cacho"
  | "maca_cristal"
  | "fruta_estrela"
  | "maca_arco_iris";

export type ParentId = CropId | HybridId;

/** Nome do arquivo em FRUIT_ART. */
export type FruitArt =
  | "vento"
  | "dourada"
  | "moranxi"
  | "laruva"
  | "fogo"
  | "mel"
  | "uvancia"
  | "cristal"
  | "estrela"
  | "arco_iris";

export interface HybridDef {
  id: HybridId;
  name: string;
  parents: [ParentId, ParentId];
  /** Tempo do cruzamento até a planta híbrida ficar pronta para colher. */
  growMs: number;
  /** Moedas para começar o cruzamento. */
  cost: number;
  coins: number;
  xp: number;
  level: number;
  art: FruitArt;
  legendary?: boolean;
}

const MIN = 60_000;
const HOUR = 60 * MIN;

/** Nível em que a Estufa do Cruzamento aparece na loja. */
export const ESTUFA_LEVEL = 4;
export const ESTUFA_COST = 1200;

export const HYBRIDS: Record<HybridId, HybridDef> = {
  maca_vento: {
    id: "maca_vento",
    name: "Maçã do Vento",
    parents: ["espinafre", "trigo"],
    growMs: 30 * MIN,
    cost: 30,
    coins: 74,
    xp: 10,
    level: ESTUFA_LEVEL,
    art: "vento",
  },
  maca_dourada: {
    id: "maca_dourada",
    name: "Maçã Dourada",
    parents: ["trigo", "milho"],
    growMs: 100 * MIN,
    cost: 90,
    coins: 195,
    xp: 41,
    level: ESTUFA_LEVEL,
    art: "dourada",
  },
  moranguinho_topete: {
    id: "moranguinho_topete",
    name: "Moranguinho de Topete",
    parents: ["morango", "cenoura"],
    growMs: 190 * MIN,
    cost: 140,
    coins: 308,
    xp: 70,
    level: ESTUFA_LEVEL,
    art: "moranxi",
  },
  cachinho_laranja: {
    id: "cachinho_laranja",
    name: "Cachinho Laranja",
    parents: ["cenoura", "tomate"],
    growMs: 7.5 * HOUR,
    cost: 260,
    coins: 585,
    xp: 140,
    level: 5,
    art: "laruva",
  },
  fruta_fogo: {
    id: "fruta_fogo",
    name: "Fruta de Fogo",
    parents: ["tomate", "girassol"],
    growMs: 20 * HOUR,
    cost: 520,
    coins: 1140,
    xp: 275,
    level: 9,
    art: "fogo",
  },
  maca_mel: {
    id: "maca_mel",
    name: "Maçã de Mel",
    parents: ["abobora", "girassol"],
    growMs: 25 * HOUR,
    cost: 600,
    coins: 1350,
    xp: 325,
    level: 9,
    art: "mel",
  },
  melancinha_cacho: {
    id: "melancinha_cacho",
    name: "Melancinha em Cacho",
    parents: ["melancia", "tomate"],
    growMs: 35 * HOUR,
    cost: 760,
    coins: 1650,
    xp: 388,
    level: 11,
    art: "uvancia",
  },
  maca_cristal: {
    id: "maca_cristal",
    name: "Maçã de Cristal",
    parents: ["melancia", "espinafre"],
    growMs: 30 * HOUR,
    cost: 610,
    coins: 1311,
    xp: 301,
    level: 11,
    art: "cristal",
  },
  // Lendárias: duas híbridas viram uma só, mais rara.
  fruta_estrela: {
    id: "fruta_estrela",
    name: "Fruta Estrela",
    parents: ["maca_dourada", "maca_vento"],
    growMs: 8 * HOUR,
    cost: 300,
    coins: 900,
    xp: 150,
    level: 6,
    art: "estrela",
    legendary: true,
  },
  maca_arco_iris: {
    id: "maca_arco_iris",
    name: "Maçã Arco-íris",
    parents: ["fruta_fogo", "maca_cristal"],
    growMs: 48 * HOUR,
    cost: 1500,
    coins: 3600,
    xp: 640,
    level: 12,
    art: "arco_iris",
    legendary: true,
  },
};

export const HYBRID_ORDER: HybridId[] = [
  "maca_vento",
  "maca_dourada",
  "moranguinho_topete",
  "cachinho_laranja",
  "fruta_estrela",
  "fruta_fogo",
  "maca_mel",
  "melancinha_cacho",
  "maca_cristal",
  "maca_arco_iris",
];

export const isHybrid = (id: string): id is HybridId => id in HYBRIDS;

export function parentName(id: ParentId): string {
  return isHybrid(id) ? HYBRIDS[id].name : CROPS[id].name;
}

/** Receita da dupla, em qualquer ordem, ou null quando as duas não cruzam. */
export function recipeFor(a: ParentId, b: ParentId): HybridDef | null {
  for (const id of HYBRID_ORDER) {
    const [x, y] = HYBRIDS[id].parents;
    if ((x === a && y === b) || (x === b && y === a)) return HYBRIDS[id];
  }
  return null;
}

/** Álbum e colheitas das híbridas (campo novo do save; saves antigos começam vazios). */
export interface CrossBook {
  found: HybridId[];
  harvested: Partial<Record<HybridId, number>>;
}

export const emptyCrossBook = (): CrossBook => ({ found: [], harvested: {} });

export function parseCrossBook(raw: unknown): CrossBook {
  if (!raw || typeof raw !== "object") return emptyCrossBook();
  const r = raw as Record<string, unknown>;
  const found = Array.isArray(r["found"])
    ? [...new Set(r["found"].filter((h): h is HybridId => typeof h === "string" && isHybrid(h)))]
    : [];
  const harvested: Partial<Record<HybridId, number>> = {};
  const rawH = (r["harvested"] ?? {}) as Record<string, unknown>;
  for (const id of HYBRID_ORDER) {
    const n = rawH[id];
    if (typeof n === "number" && Number.isFinite(n) && n > 0) harvested[id] = Math.floor(n);
  }
  return { found, harvested };
}

/** Planta que está cruzando dentro da Estufa. */
export interface CrossSlot {
  hybrid: HybridId;
  startedAt: number;
}

export function parseCrossSlot(raw: unknown): CrossSlot | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const hybrid = r["hybrid"];
  const startedAt = r["startedAt"];
  if (typeof hybrid !== "string" || !isHybrid(hybrid) || typeof startedAt !== "number") return null;
  return { hybrid, startedAt };
}

/** Dica do álbum para uma híbrida escondida: mostra uma das plantas e esconde a outra. */
export function hintFor(id: HybridId): string {
  const [a] = HYBRIDS[id].parents;
  return `${parentName(a)} + ?`;
}
