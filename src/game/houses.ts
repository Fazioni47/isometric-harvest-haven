import { STRUCTURES, type StructureId } from "./data";
import type { FarmObject, GameState } from "./logic";

/**
 * Casas dos bichos (28/12/2026, pedido do Guilherme): cada animal só pode ser comprado se houver
 * vaga livre numa casa do tipo dele. As vagas de todas as casas iguais somam, e cada nível da casa
 * (levels.ts) dá mais vagas.
 */
export type HouseKind =
  | "galinheiro"
  | "coelheira"
  | "casinha_cachorro"
  | "casa_gato"
  | "aprisco"
  | "chiqueiro"
  | "estabulo"
  | "curral";

export interface HouseDef {
  /** Vagas da casa nova. */
  slots: number;
  /** Vagas a mais em cada nível (levels.ts). */
  step: number;
  /** Quantos níveis acima do 1 dão vagas. */
  maxUp: number;
  /** Quem mora nela, para os textos. */
  who: string;
}

export const HOUSES: Record<HouseKind, HouseDef> = {
  galinheiro: {
    slots: 6,
    step: 3,
    maxUp: 9,
    who: "galinhas, patos, gansos, perus, avestruz e pavão",
  },
  coelheira: { slots: 4, step: 2, maxUp: 9, who: "coelhos" },
  casinha_cachorro: { slots: 1, step: 0, maxUp: 0, who: "o cachorro" },
  casa_gato: { slots: 1, step: 0, maxUp: 0, who: "o gato" },
  aprisco: { slots: 4, step: 2, maxUp: 9, who: "ovelhas, a cabra e a lhama" },
  chiqueiro: { slots: 3, step: 2, maxUp: 9, who: "porcos" },
  estabulo: { slots: 4, step: 2, maxUp: 9, who: "cavalos e potrinhos" },
  curral: { slots: 3, step: 2, maxUp: 9, who: "vacas e o búfalo" },
};

/** A casa de cada bicho. A colmeia não precisa de casa. */
export const HOUSE_OF: Partial<Record<StructureId, HouseKind>> = {
  galinha: "galinheiro",
  galinha_marrom: "galinheiro",
  galinha_dourada: "galinheiro",
  pato: "galinheiro",
  ganso: "galinheiro",
  peru: "galinheiro",
  avestruz: "galinheiro",
  pavao: "galinheiro",
  coelho: "coelheira",
  coelho_marrom: "coelheira",
  cachorro: "casinha_cachorro",
  gato: "casa_gato",
  ovelha: "aprisco",
  ovelha_negra: "aprisco",
  cabra: "aprisco",
  lhama: "aprisco",
  porco: "chiqueiro",
  porco_preto: "chiqueiro",
  cavalo: "estabulo",
  cavalo_pintado: "estabulo",
  cavalo_branco: "estabulo",
  cavalo_preto: "estabulo",
  potrinho: "estabulo",
  vaca: "curral",
  vaca_marrom: "curral",
  bufalo: "curral",
};

export const isHouse = (kind: string): kind is HouseKind => kind in HOUSES;

export function houseOf(kind: string): HouseKind | null {
  return HOUSE_OF[kind as StructureId] ?? null;
}

/**
 * Vagas de uma casa com `up` níveis acima do 1: `step` vagas por nível até o 3 e metade disso
 * (arredondada para cima) dali em diante, até `maxUp`.
 */
export function slotsAt(def: HouseDef, up: number): number {
  const n = Math.min(Math.max(up, 0), def.maxUp);
  return def.slots + Math.min(n, 2) * def.step + Math.max(0, n - 2) * Math.ceil(def.step / 2);
}

/** Vagas de uma casa já colocada (com os níveis). */
export function slotsOf(obj: FarmObject): number {
  if (!isHouse(obj.kind)) return 0;
  return slotsAt(HOUSES[obj.kind], obj.up ?? 0);
}

/** Vagas de todas as casas daquele tipo no sítio. */
export function capacity(state: GameState, house: HouseKind): number {
  return state.objects.reduce((sum, o) => sum + (o.kind === house ? slotsOf(o) : 0), 0);
}

/** Bichos daquele tipo de casa: os soltos no terreno e os guardados dentro dos abrigos. */
export function headcount(state: GameState, house: HouseKind): number {
  let n = 0;
  for (const o of state.objects) {
    if (o.kind !== "plot" && houseOf(o.kind) === house) n++;
    for (const k of o.housed ?? []) if (houseOf(k) === house) n++;
  }
  return n;
}

export function freeSlots(state: GameState, house: HouseKind): number {
  return capacity(state, house) - headcount(state, house);
}

/** Pode comprar mais um deste bicho? (Itens que não são bichos sempre podem.) */
export function hasRoomFor(state: GameState, kind: StructureId): boolean {
  // Estufa do Cruzamento e Celeiro (o centro do sítio): só 1 por sítio, contando o do baú.
  if (kind === "estufa" || kind === "celeiro")
    return ![...state.objects, ...(state.stored ?? [])].some((o) => o.kind === kind);
  const house = houseOf(kind);
  return !house || freeSlots(state, house) > 0;
}

/** O que dizer quando falta vaga. */
export function noRoomText(kind: StructureId): string {
  if (kind === "estufa") return "Você já tem uma Estufa do Cruzamento.";
  if (kind === "celeiro") return "Você já tem o Celeiro, o centro do sítio.";
  const house = houseOf(kind);
  if (!house) return "";
  return `Sem vaga: construa ou evolua ${article(house)} ${STRUCTURES[house].name}.`;
}

/** Texto curto para a loja: "Precisa de Coelheira" ou "Vagas: 2 de 4". */
export function shopRoomText(state: GameState, kind: StructureId): string | null {
  if (kind === "estufa" || kind === "celeiro") return "Só 1 por sítio";
  const house = houseOf(kind);
  if (!house) return null;
  const cap = capacity(state, house);
  if (cap === 0) return `Precisa de ${STRUCTURES[house].name}`;
  return `Vagas: ${Math.max(0, cap - headcount(state, house))} de ${cap}`;
}

const FEMININE = new Set<HouseKind>(["coelheira", "casinha_cachorro", "casa_gato"]);
const article = (house: HouseKind) => (FEMININE.has(house) ? "uma" : "um");
