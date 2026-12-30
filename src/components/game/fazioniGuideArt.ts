import type { GuideFace } from "@/game/guide";

/**
 * Artes do Fazioni guia (óculos, barba e camisa verde, como a foto do Guilherme), feitas no
 * ElevenLabs em 30/12/2026 a partir do bonequinho (opção 4) e recortadas do fundo branco.
 * Cada cara é ele da cintura para cima; trocar uma é só apontar outro arquivo aqui.
 */
const DIR = "/sitio-arte/fazioni/guia";

export const GUIDE_FACES: Record<GuideFace, string> = {
  acenando: `${DIR}/acenando.webp`,
  explicando: `${DIR}/explicando.webp`,
  pensando: `${DIR}/pensando.webp`,
  joinha: `${DIR}/joinha.webp`,
};

/** Só a cabeça, para o botão redondo do Como jogar. */
export const GUIDE_HEAD = `${DIR}/rosto.webp`;
