import type { AssetKey } from "@/config/assetsConfig";
import { STRUCTURES, type StructureId } from "./data";
import { HOUSES, isHouse } from "./houses";
import type { FarmObject, GameState } from "./logic";

/**
 * Níveis das construções (31/12/2026, pedido do Guilherme, no estilo de Clash of Clans): cada
 * construção vai do nível 1 ao 3. Evoluir custa moedas e leva um tempo de obra; durante a obra a
 * construção continua funcionando no nível de antes. O nível fica em `FarmObject.up` (nível - 1),
 * o mesmo campo que a ampliação das casas de bichos já usava, e a obra em `FarmObject.obra`.
 */
export const MAX_LEVEL = 3;

/** Construções que rendem mais por coleta a cada nível. */
const PRODUCERS = ["poco", "barraca_feira", "caixa_dagua", "silo", "casa", "moinho"] as const;
/** Casas de bichos que ganham vagas a cada nível. */
const HOMES = ["galinheiro", "coelheira", "aprisco", "chiqueiro", "estabulo", "curral"] as const;

export type LeveledKind =
  (typeof PRODUCERS)[number] | (typeof HOMES)[number] | "celeiro" | "estufa";

export const LEVELED: readonly LeveledKind[] = [...PRODUCERS, "celeiro", "estufa", ...HOMES];

export const isLeveled = (kind: string): kind is LeveledKind =>
  (LEVELED as readonly string[]).includes(kind);

/** Rende por coleta: nível 1 100%, nível 2 150%, nível 3 200%. */
const YIELD = [1, 1.5, 2];
/** Bônus do Celeiro nas colheitas. */
export const BARN_BONUS_BY_LEVEL = [0.1, 0.15, 0.2];
/** Quanto o regador adianta a planta com a Caixa-d'água. */
export const TANK_SPEEDUP_BY_LEVEL = [0.35, 0.4, 0.45];
/** Tempo da planta híbrida na Estufa. */
const CROSS_TIME = [1, 0.85, 0.7];

/** Preço da obra (x o preço da construção), tempo e quantos níveis acima o jogador precisa. */
const STEPS: Record<2 | 3, { price: number; ms: number; above: number }> = {
  2: { price: 0.5, ms: 3_600_000, above: 2 },
  3: { price: 1.5, ms: 4 * 3_600_000, above: 5 },
};
/** Notas Verdes para terminar uma obra na hora. */
export const FINISH_WORK_CASH = 1;

export function levelOf(obj: Pick<FarmObject, "kind" | "up">): number {
  if (!isLeveled(obj.kind)) return 1;
  return 1 + Math.min(Math.max(obj.up ?? 0, 0), MAX_LEVEL - 1);
}

export interface NextLevel {
  level: 2 | 3;
  cost: number;
  ms: number;
  /** Nível do jogador para liberar. */
  needs: number;
}

/** A próxima evolução, ou null se a construção já está no máximo (ou não tem níveis). */
export function nextLevel(obj: Pick<FarmObject, "kind" | "up">): NextLevel | null {
  if (!isLeveled(obj.kind)) return null;
  const now = levelOf(obj);
  if (now >= MAX_LEVEL) return null;
  const level = (now + 1) as 2 | 3;
  const s = STEPS[level];
  const def = STRUCTURES[obj.kind];
  return {
    level,
    cost: Math.round(def.cost * s.price),
    ms: s.ms,
    needs: def.level + s.above,
  };
}

export function yieldMult(obj: Pick<FarmObject, "kind" | "up">): number {
  return (PRODUCERS as readonly string[]).includes(obj.kind) ? YIELD[levelOf(obj) - 1]! : 1;
}

/** O melhor nível entre as construções daquele tipo no sítio (0 se não houver nenhuma). */
export function bestLevel(state: GameState, kind: LeveledKind): number {
  let best = 0;
  for (const o of state.objects) if (o.kind === kind) best = Math.max(best, levelOf(o));
  return best;
}

export const crossTimeFactor = (obj: Pick<FarmObject, "kind" | "up">) =>
  CROSS_TIME[levelOf(obj) - 1]!;

/** Vagas de uma casa de bichos no nível dado. */
export function homeSlots(kind: StructureId, level: number): number {
  if (!isHouse(kind)) return 0;
  const def = HOUSES[kind];
  return def.slots + Math.min(level - 1, def.maxUp) * def.step;
}

/** O que o nível dá, em uma linha, para a janela de evoluir. */
export function levelPerk(kind: LeveledKind, level: number): string {
  if ((HOMES as readonly string[]).includes(kind)) return `${homeSlots(kind, level)} vagas`;
  if (kind === "celeiro")
    return `Colheitas rendem +${Math.round(BARN_BONUS_BY_LEVEL[level - 1]! * 100)}%`;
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

/** Arte de cada nível: o nível 1 é a arte de sempre. */
export const levelArt = (kind: LeveledKind, level: number): AssetKey =>
  level <= 1 ? STRUCTURES[kind].asset : (`${kind}_n${level === 2 ? 2 : 3}` as const);

/** Obra pronta? */
export const workDone = (obj: Pick<FarmObject, "obra">, now: number) =>
  obj.obra !== undefined && now >= obj.obra;
