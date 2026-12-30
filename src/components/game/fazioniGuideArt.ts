import { BONECO_ROSTO } from "@/game/fazioniFarm";
import type { GuideFace } from "@/game/guide";

/**
 * Rosto do Fazioni em cada cara do guia. Hoje todas usam o rosto do bonequinho
 * (opção 4 do ElevenLabs); trocar uma cara é só apontar outro arquivo aqui.
 */
export const GUIDE_FACES: Record<GuideFace, string> = {
  acenando: BONECO_ROSTO,
  explicando: BONECO_ROSTO,
  pensando: BONECO_ROSTO,
  joinha: BONECO_ROSTO,
};
