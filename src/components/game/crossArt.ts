import { HYBRID_ART } from "@/config/sitioArt";
import type { HybridId } from "@/game/cross";
import type { FarmObject } from "@/game/logic";

/** Desenho da fruta híbrida (HYBRID_ART em sitioArt.ts). */
export const fruitUrl = (id: HybridId): string => HYBRID_ART[id];

/** Fruta que aparece em cima da Estufa quando o cruzamento termina. */
export function readyFruit(obj: FarmObject, ready: boolean): string | undefined {
  return obj.kind === "estufa" && ready && obj.cross ? fruitUrl(obj.cross.hybrid) : undefined;
}
