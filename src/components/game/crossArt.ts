import { FRUIT_ART } from "@/config/sitioArt";
import { HYBRIDS, type HybridId } from "@/game/cross";
import type { FarmObject } from "@/game/logic";

/** Desenho da fruta híbrida (as frutas da Estufa guardadas em sitioArt.ts). */
export const fruitUrl = (id: HybridId): string => FRUIT_ART[HYBRIDS[id].art];

/** Fruta que aparece em cima da Estufa quando o cruzamento termina. */
export function readyFruit(obj: FarmObject, ready: boolean): string | undefined {
  return obj.kind === "estufa" && ready && obj.cross ? fruitUrl(obj.cross.hybrid) : undefined;
}
