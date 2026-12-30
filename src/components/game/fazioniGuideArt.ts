import type { GuideFace } from "@/game/guide";

/**
 * Artes do Fazioni guia (óculos, barba e camisa verde, como a foto do Guilherme), feitas no
 * ElevenLabs em 30/12/2026 a partir do bonequinho (opção 4) e recortadas do fundo branco.
 * Cada cara é ele da cintura para cima. `_boca` é a mesma arte com a boca fechada (para falar)
 * e `_pisca` com os olhos fechados; as três têm o mesmo tamanho e encaixam uma sobre a outra.
 */
const DIR = "/sitio-arte/fazioni/guia";

const face = (id: GuideFace) => ({
  base: `${DIR}/${id}.webp`,
  boca: `${DIR}/${id}_boca.webp`,
  pisca: `${DIR}/${id}_pisca.webp`,
});

export const GUIDE_ART: Record<GuideFace, { base: string; boca: string; pisca: string }> = {
  acenando: face("acenando"),
  explicando: face("explicando"),
  pensando: face("pensando"),
  joinha: face("joinha"),
};

/** Mantido para quem só quer a arte parada de cada cara. */
export const GUIDE_FACES: Record<GuideFace, string> = {
  acenando: GUIDE_ART.acenando.base,
  explicando: GUIDE_ART.explicando.base,
  pensando: GUIDE_ART.pensando.base,
  joinha: GUIDE_ART.joinha.base,
};

/** Só a cabeça, para o botão redondo do Como jogar. */
export const GUIDE_HEAD = `${DIR}/rosto.webp`;

/** Pulo de comemoração (4 quadros, mesmo tamanho), usado quando o jogador sobe de nível. */
export const GUIDE_PARTY = [1, 2, 3, 4].map((n) => `${DIR}/festa_${n}.webp`);
