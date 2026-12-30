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
 * mais rápido de subir de nível. As artes (HYBRID_ART em sitioArt.ts) foram geradas no ElevenLabs
 * em 30/12/2026 com o sim do Guilherme, uma por híbrida.
 */
export type HybridId =
  | "espiga_verde"
  | "espiga_dourada"
  | "morangoura"
  | "tomatinho_laranja"
  | "tomassol"
  | "abobora_sol"
  | "tomelancia"
  | "moranguinha_gigante"
  | "estrela_sitio"
  | "fruta_arco_iris";

export type ParentId = CropId | HybridId;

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
  legendary?: boolean;
}

const MIN = 60_000;
const HOUR = 60 * MIN;

/** Nível em que a Estufa do Cruzamento aparece na loja. */
export const ESTUFA_LEVEL = 4;
export const ESTUFA_COST = 1200;

export const HYBRIDS: Record<HybridId, HybridDef> = {
  espiga_verde: {
    id: "espiga_verde",
    name: "Espiga Verde",
    parents: ["espinafre", "trigo"],
    growMs: 30 * MIN,
    cost: 30,
    coins: 74,
    xp: 10,
    level: ESTUFA_LEVEL,
  },
  espiga_dourada: {
    id: "espiga_dourada",
    name: "Espiga Dourada",
    parents: ["trigo", "milho"],
    growMs: 100 * MIN,
    cost: 90,
    coins: 195,
    xp: 41,
    level: ESTUFA_LEVEL,
  },
  morangoura: {
    id: "morangoura",
    name: "Morangoura",
    parents: ["morango", "cenoura"],
    growMs: 190 * MIN,
    cost: 140,
    coins: 308,
    xp: 70,
    level: ESTUFA_LEVEL,
  },
  tomatinho_laranja: {
    id: "tomatinho_laranja",
    name: "Tomatinho Laranja",
    parents: ["cenoura", "tomate"],
    growMs: 7.5 * HOUR,
    cost: 260,
    coins: 585,
    xp: 140,
    level: 5,
  },
  tomassol: {
    id: "tomassol",
    name: "Tomassol",
    parents: ["tomate", "girassol"],
    growMs: 20 * HOUR,
    cost: 520,
    coins: 1140,
    xp: 275,
    level: 9,
  },
  abobora_sol: {
    id: "abobora_sol",
    name: "Abóbora-Sol",
    parents: ["abobora", "girassol"],
    growMs: 25 * HOUR,
    cost: 600,
    coins: 1350,
    xp: 325,
    level: 9,
  },
  tomelancia: {
    id: "tomelancia",
    name: "Tomelancia",
    parents: ["melancia", "tomate"],
    growMs: 35 * HOUR,
    cost: 760,
    coins: 1650,
    xp: 388,
    level: 11,
  },
  moranguinha_gigante: {
    id: "moranguinha_gigante",
    name: "Moranguinha Gigante",
    parents: ["melancia", "morango"],
    growMs: 31 * HOUR,
    cost: 640,
    coins: 1372,
    xp: 317,
    level: 11,
  },
  // Lendárias: duas híbridas viram uma só, mais rara.
  estrela_sitio: {
    id: "estrela_sitio",
    name: "Estrela do Sítio",
    parents: ["espiga_dourada", "espiga_verde"],
    growMs: 8 * HOUR,
    cost: 300,
    coins: 900,
    xp: 150,
    level: 6,
    legendary: true,
  },
  fruta_arco_iris: {
    id: "fruta_arco_iris",
    name: "Fruta Arco-íris",
    parents: ["tomassol", "moranguinha_gigante"],
    growMs: 48 * HOUR,
    cost: 1500,
    coins: 3600,
    xp: 640,
    level: 12,
    legendary: true,
  },
};

export const HYBRID_ORDER: HybridId[] = [
  "espiga_verde",
  "espiga_dourada",
  "morangoura",
  "tomatinho_laranja",
  "estrela_sitio",
  "tomassol",
  "abobora_sol",
  "tomelancia",
  "moranguinha_gigante",
  "fruta_arco_iris",
];

/**
 * Nomes da primeira versão (30/12/2026, antes das artes do ElevenLabs): o que estiver salvo com
 * eles vira a híbrida nova de mesma receita. A Maçã de Cristal (Melancia + Espinafre) saiu e vira
 * a Moranguinha Gigante, que ficou no lugar dela.
 */
const OLD_IDS: Record<string, HybridId> = {
  maca_vento: "espiga_verde",
  maca_dourada: "espiga_dourada",
  moranguinho_topete: "morangoura",
  cachinho_laranja: "tomatinho_laranja",
  fruta_fogo: "tomassol",
  maca_mel: "abobora_sol",
  melancinha_cacho: "tomelancia",
  maca_cristal: "moranguinha_gigante",
  fruta_estrela: "estrela_sitio",
  maca_arco_iris: "fruta_arco_iris",
};

/** Id salvo (novo ou da primeira versão) para a híbrida atual, ou null. */
export function hybridFromSave(id: unknown): HybridId | null {
  if (typeof id !== "string") return null;
  if (id in HYBRIDS) return id as HybridId;
  return OLD_IDS[id] ?? null;
}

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
    ? [...new Set(r["found"].map(hybridFromSave).filter((h): h is HybridId => h !== null))]
    : [];
  const harvested: Partial<Record<HybridId, number>> = {};
  const rawH = (r["harvested"] ?? {}) as Record<string, unknown>;
  for (const [key, n] of Object.entries(rawH)) {
    const id = hybridFromSave(key);
    if (id && typeof n === "number" && Number.isFinite(n) && n > 0)
      harvested[id] = (harvested[id] ?? 0) + Math.floor(n);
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
  const hybrid = hybridFromSave(r["hybrid"]);
  const startedAt = r["startedAt"];
  if (!hybrid || typeof startedAt !== "number") return null;
  return { hybrid, startedAt };
}

/** Dica do álbum para uma híbrida escondida: mostra uma das plantas e esconde a outra. */
export function hintFor(id: HybridId): string {
  const [a] = HYBRIDS[id].parents;
  return `${parentName(a)} + ?`;
}
