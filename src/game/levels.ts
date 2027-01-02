import type { AssetKey } from "@/config/assetsConfig";
import { CASH_HOURS_PER_NOTE, STRUCTURES, type StructureId } from "./data";
import { HOUSES, isHouse, slotsAt } from "./houses";
import type { FarmObject, GameState } from "./logic";

/**
 * Níveis das construções (31/12/2026, pedidos do Guilherme, no estilo de Clash of Clans): cada
 * construção vai do nível 1 ao 10. O Celeiro é o centro do sítio (como o Centro de Vila): nenhuma
 * construção passa do nível dele, e sem Celeiro nada evolui. Algumas evoluções pedem também outra
 * construção num certo nível. Os níveis 1 a 3 são rápidos e baratos, do 4 ao 6 a obra leva horas
 * e do 7 ao 10 leva dias; o preço sobe 1,6 vez a cada nível. Há 2 construtores: no máximo 2 obras
 * ao mesmo tempo. Durante a obra a construção continua funcionando no nível de antes.
 * O nível fica em `FarmObject.up` (nível - 1) e a obra em `FarmObject.obra` (quando termina).
 */
export const MAX_LEVEL = 10;
/** Obras ao mesmo tempo. */
export const BUILDERS = 2;

/** Construções que rendem mais por coleta a cada nível. */
const PRODUCERS = ["poco", "barraca_feira", "caixa_dagua", "silo", "casa", "moinho"] as const;
/** Casas de bichos que ganham vagas a cada nível. */
const HOMES = ["galinheiro", "coelheira", "aprisco", "chiqueiro", "estabulo", "curral"] as const;

export type LeveledKind =
  (typeof PRODUCERS)[number] | (typeof HOMES)[number] | "celeiro" | "estufa";

export const LEVELED: readonly LeveledKind[] = [...PRODUCERS, "celeiro", "estufa", ...HOMES];

export const isLeveled = (kind: string): kind is LeveledKind =>
  (LEVELED as readonly string[]).includes(kind);

// Efeitos por nível (índice 0 = nível 1). Os primeiros níveis rendem muito; os últimos, menos por
// moeda gasta, como no Clash.
/** Rende por coleta. */
const YIELD = [1, 1.5, 2, 2.3, 2.6, 2.9, 3.2, 3.5, 3.8, 4.2];
/** Bônus do Celeiro nas colheitas. */
export const BARN_BONUS_BY_LEVEL = [0.1, 0.15, 0.2, 0.23, 0.26, 0.29, 0.32, 0.35, 0.38, 0.4];
/** Quanto o regador adianta a planta com a Caixa-d'água. */
export const TANK_SPEEDUP_BY_LEVEL = [0.35, 0.4, 0.45, 0.48, 0.5, 0.52, 0.54, 0.56, 0.58, 0.6];
/** Tempo da planta híbrida na Estufa. */
const CROSS_TIME = [1, 0.85, 0.7, 0.65, 0.6, 0.56, 0.52, 0.48, 0.45, 0.42];

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Tempo da obra para chegar a cada nível (índice 0 = nível 2). */
const WORK_MS = [15 * MIN, HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 1.5 * DAY, 2 * DAY, 3 * DAY];
/** Quantos níveis acima do nível de loja da construção o jogador precisa (índice 0 = nível 2). */
const ABOVE = [2, 5, 7, 9, 11, 13, 15, 17, 19];
/** Preço do nível 2 (x o preço da construção); cada nível seguinte custa 1,6 vez o anterior. */
const FIRST_PRICE = 0.5;
const PRICE_STEP = 1.6;

/** Evoluções que pedem outra construção num certo nível (além do Celeiro). */
const REQUIRES: Partial<Record<LeveledKind, Partial<Record<number, [LeveledKind, number]>>>> = {
  moinho: { 4: ["silo", 3], 7: ["silo", 6] },
  casa: { 4: ["moinho", 3], 7: ["moinho", 6] },
  caixa_dagua: { 4: ["poco", 3], 7: ["poco", 6] },
  estufa: { 4: ["caixa_dagua", 3], 7: ["caixa_dagua", 6] },
  barraca_feira: { 4: ["silo", 3], 7: ["casa", 6] },
  galinheiro: { 5: ["moinho", 4] },
  curral: { 5: ["silo", 4] },
  estabulo: { 5: ["silo", 4] },
  chiqueiro: { 5: ["silo", 4] },
  aprisco: { 5: ["silo", 4] },
  coelheira: { 5: ["poco", 4] },
};

/**
 * Níveis que têm arte própria (a dos outros é a do nível de arte abaixo, com detalhes desenhados
 * no código). As artes dos níveis 4, 7 e 10 entram aqui conforme forem feitas.
 */
export const ART_LEVELS: readonly number[] = [2, 3, 4];

export function levelOf(obj: Pick<FarmObject, "kind" | "up">): number {
  if (!isLeveled(obj.kind)) return 1;
  return 1 + Math.min(Math.max(obj.up ?? 0, 0), MAX_LEVEL - 1);
}

export interface NextLevel {
  level: number;
  cost: number;
  ms: number;
  /** Nível do jogador para liberar. */
  needs: number;
  /** Outra construção que precisa estar num certo nível. */
  requires: [LeveledKind, number] | null;
}

/** A próxima evolução, ou null se a construção já está no máximo (ou não tem níveis). */
export function nextLevel(obj: Pick<FarmObject, "kind" | "up">): NextLevel | null {
  if (!isLeveled(obj.kind)) return null;
  const cur = levelOf(obj);
  if (cur >= MAX_LEVEL) return null;
  const level = cur + 1;
  const def = STRUCTURES[obj.kind];
  return {
    level,
    cost: Math.round(def.cost * FIRST_PRICE * PRICE_STEP ** (level - 2)),
    ms: WORK_MS[level - 2]!,
    needs: def.level + ABOVE[level - 2]!,
    requires: REQUIRES[obj.kind]?.[level] ?? null,
  };
}

/** O melhor nível entre as construções daquele tipo no sítio (0 se não houver nenhuma). */
export function bestLevel(state: GameState, kind: LeveledKind): number {
  let best = 0;
  for (const o of state.objects) if (o.kind === kind) best = Math.max(best, levelOf(o));
  return best;
}

/** Obras em andamento agora (cada uma ocupa um construtor). */
export const worksOn = (state: GameState, now: number) =>
  state.objects.filter((o) => o.obra !== undefined && o.obra > now).length;

/** O que impede a próxima evolução, em uma frase, ou null se dá para evoluir (fora as moedas). */
export function upgradeBlock(state: GameState, obj: FarmObject, now: number): string | null {
  const next = nextLevel(obj);
  if (!next || obj.kind === "plot") return "Já está no nível máximo.";
  if (obj.obra !== undefined && obj.obra > now) return "A obra ainda não terminou.";
  if (state.level < next.needs) return `O nível ${next.level} libera no seu nível ${next.needs}.`;
  if (obj.kind !== "celeiro") {
    const barn = bestLevel(state, "celeiro");
    if (barn === 0) return "Construa o Celeiro, o centro do sítio, para evoluir.";
    if (barn < next.level) return `Evolua o Celeiro para o nível ${next.level} antes.`;
  }
  if (next.requires) {
    const [kind, lvl] = next.requires;
    if (bestLevel(state, kind) < lvl) return `Precisa de ${STRUCTURES[kind].name} no nível ${lvl}.`;
  }
  if (worksOn(state, now) >= BUILDERS)
    return `Os ${BUILDERS} construtores estão ocupados. Espere uma obra terminar.`;
  return null;
}

/** Um requisito da próxima evolução, para a lista "Necessidades para evoluir". */
export interface UpgradeNeed {
  id: "nivel" | "celeiro" | "outra" | "moedas" | "construtor";
  /** O que é pedido, ex.: "Celeiro no nível 2". */
  label: string;
  /** Como está agora, ex.: "o seu está no nível 1". */
  have: string;
  ok: boolean;
  /** Construção que falta evoluir ou construir (para o atalho da janela). */
  goTo?: LeveledKind;
}

/**
 * Tudo o que a próxima evolução pede, cumprido ou não (02/01/2027, pedido do Guilherme: a janela
 * do Poço só dizia "Evolua o Celeiro..." e sumia com o botão, e ele achou que não dava para
 * evoluir). Vazia se não há próximo nível ou a obra está em andamento. Tudo ok = `upgrade` aceita.
 */
export function upgradeNeeds(state: GameState, obj: FarmObject, now: number): UpgradeNeed[] {
  const next = nextLevel(obj);
  if (!next || obj.kind === "plot" || (obj.obra !== undefined && obj.obra > now)) return [];
  const built = (kind: LeveledKind, name: string): string => {
    const best = bestLevel(state, kind);
    return best === 0 ? `você ainda não tem ${name}` : `o seu está no nível ${best}`;
  };
  const needs: UpgradeNeed[] = [
    {
      id: "nivel",
      label: `Você no nível ${next.needs}`,
      have: `você está no nível ${state.level}`,
      ok: state.level >= next.needs,
    },
  ];
  if (obj.kind !== "celeiro") {
    needs.push({
      id: "celeiro",
      label: `Celeiro no nível ${next.level}`,
      have: built("celeiro", "Celeiro"),
      ok: bestLevel(state, "celeiro") >= next.level,
      goTo: "celeiro",
    });
  }
  if (next.requires) {
    const [kind, lvl] = next.requires;
    const name = STRUCTURES[kind].name;
    needs.push({
      id: "outra",
      label: `${name} no nível ${lvl}`,
      have: built(kind, name),
      ok: bestLevel(state, kind) >= lvl,
      goTo: kind,
    });
  }
  const free = BUILDERS - worksOn(state, now);
  needs.push(
    {
      id: "moedas",
      label: `${next.cost.toLocaleString("pt-BR")} moedas`,
      have: `você tem ${state.coins.toLocaleString("pt-BR")}`,
      ok: state.coins >= next.cost,
    },
    {
      id: "construtor",
      label: "1 construtor livre",
      have: `${Math.max(0, free)} de ${BUILDERS} livres`,
      ok: free > 0,
    },
  );
  return needs;
}

/** Notas Verdes para terminar a obra na hora: 1 a cada 4 horas que faltam, no mínimo 1. */
export function finishWorkCost(obj: Pick<FarmObject, "obra">, now: number): number {
  if (obj.obra === undefined) return 0;
  return Math.max(1, Math.ceil((obj.obra - now) / (CASH_HOURS_PER_NOTE * HOUR)));
}

export function yieldMult(obj: Pick<FarmObject, "kind" | "up">): number {
  return (PRODUCERS as readonly string[]).includes(obj.kind) ? YIELD[levelOf(obj) - 1]! : 1;
}

export const crossTimeFactor = (obj: Pick<FarmObject, "kind" | "up">) =>
  CROSS_TIME[levelOf(obj) - 1]!;

/** Vagas de uma casa de bichos no nível dado. */
export function homeSlots(kind: StructureId, level: number): number {
  if (!isHouse(kind)) return 0;
  return slotsAt(HOUSES[kind], level - 1);
}

/** O que o nível dá, em uma linha, para a janela de evoluir. */
export function levelPerk(kind: LeveledKind, level: number): string {
  if ((HOMES as readonly string[]).includes(kind)) return `${homeSlots(kind, level)} vagas`;
  if (kind === "celeiro")
    return `Colheitas +${Math.round(BARN_BONUS_BY_LEVEL[level - 1]! * 100)}% · libera o nível ${level}`;
  if (kind === "estufa") {
    const cut = Math.round((1 - CROSS_TIME[level - 1]!) * 100);
    return cut ? `Híbridas crescem ${cut}% mais rápido` : "Cruza duas plantas";
  }
  const p = STRUCTURES[kind].produce;
  const coins = p ? Math.round(p.coins * YIELD[level - 1]!) : 0;
  const extra =
    kind === "caixa_dagua"
      ? ` · regador adianta ${Math.round(TANK_SPEEDUP_BY_LEVEL[level - 1]! * 100)}%`
      : "";
  return `${coins} moedas por coleta${extra}`;
}

/** O nível cuja arte a construção usa (o maior nível com arte própria até o dela). */
export function artLevel(level: number): number {
  let best = 1;
  for (const l of ART_LEVELS) if (l <= level && l > best) best = l;
  return best;
}

/** Arte de cada nível: o nível 1 é a arte de sempre. */
export const levelArt = (kind: LeveledKind, level: number): AssetKey => {
  const a = artLevel(level);
  return a <= 1 ? STRUCTURES[kind].asset : (`${kind}_n${a}` as AssetKey);
};

/** Faixa do nível para a bandeirinha desenhada no código: bronze, prata ou ouro. */
export function levelTier(level: number): "bronze" | "prata" | "ouro" | null {
  if (level >= 10) return "ouro";
  if (level >= 7) return "prata";
  if (level >= 4) return "bronze";
  return null;
}

/** Obra pronta? */
export const workDone = (obj: Pick<FarmObject, "obra">, now: number) =>
  obj.obra !== undefined && now >= obj.obra;
