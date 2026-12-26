/**
 * MAPA CENTRAL DE VISUAIS DO JOGO
 * --------------------------------
 * Cada entidade/estágio aponta para um objeto:
 *   { imageUrl, fallbackEmoji, scale, offsetY }
 *
 * - imageUrl: null  -> o jogo desenha o visual provisório (emoji ou desenho simples).
 * - imageUrl: "/sprites/trigo_4.png" (ou import de imagem) -> o jogo desenha um <img>
 *   apoiado na ponta de baixo do losango, sem mudar nada na lógica.
 * - scale: multiplica o tamanho (1 = largura do losango ocupado).
 * - offsetY: ajuste fino vertical em pixels (negativo sobe, positivo desce).
 *
 * Campos opcionais usados só pelo visual provisório:
 * - fallbackShape: desenho vetorial simples no lugar do emoji.
 * - fallbackBadge: emoji pequeno sobreposto (ex.: frutos prontos).
 */
export type AssetShape = "cerca" | "celeiro" | "galinheiro";

export interface AssetDef {
  imageUrl: string | null;
  fallbackEmoji: string;
  scale: number;
  offsetY: number;
  fallbackShape?: AssetShape;
  fallbackBadge?: string;
}

export type CropAssetId = "trigo" | "morango" | "milho" | "tomate" | "abobora";
export type CropStage = 1 | 2 | 3 | 4;

export type AssetKey =
  | "grama"
  | "terra_arada"
  | `${CropAssetId}_${CropStage}`
  | "cerca"
  | "arvore"
  | "arvore_frutos"
  | "galinheiro"
  | "galinheiro_ovos"
  | "celeiro"
  | "flores"
  | "pinheiro"
  | "cogumelos"
  | "moeda"
  | "nota_verde"
  | "estrela_xp";

export const ASSETS: Record<AssetKey, AssetDef> = {
  // Chão
  grama: { imageUrl: null, fallbackEmoji: "🟩", scale: 1, offsetY: 0 },
  terra_arada: { imageUrl: null, fallbackEmoji: "🟫", scale: 1, offsetY: 0 },

  // Trigo
  trigo_1: { imageUrl: null, fallbackEmoji: "🌰", scale: 0.45, offsetY: -16 },
  trigo_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.7, offsetY: -14 },
  trigo_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.9, offsetY: -12 },
  trigo_4: { imageUrl: null, fallbackEmoji: "🌾", scale: 1.1, offsetY: -12 },

  // Morango
  morango_1: { imageUrl: null, fallbackEmoji: "🌰", scale: 0.45, offsetY: -16 },
  morango_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.7, offsetY: -14 },
  morango_3: { imageUrl: null, fallbackEmoji: "☘️", scale: 0.9, offsetY: -12 },
  morango_4: { imageUrl: null, fallbackEmoji: "🍓", scale: 1.05, offsetY: -12 },

  // Milho
  milho_1: { imageUrl: null, fallbackEmoji: "🌰", scale: 0.45, offsetY: -16 },
  milho_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.7, offsetY: -14 },
  milho_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 1, offsetY: -12 },
  milho_4: { imageUrl: null, fallbackEmoji: "🌽", scale: 1.15, offsetY: -12 },

  // Tomate
  tomate_1: { imageUrl: null, fallbackEmoji: "🌰", scale: 0.45, offsetY: -16 },
  tomate_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.7, offsetY: -14 },
  tomate_3: { imageUrl: null, fallbackEmoji: "🪴", scale: 0.95, offsetY: -12 },
  tomate_4: { imageUrl: null, fallbackEmoji: "🍅", scale: 1.05, offsetY: -12 },

  // Abóbora
  abobora_1: { imageUrl: null, fallbackEmoji: "🌰", scale: 0.45, offsetY: -16 },
  abobora_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.7, offsetY: -14 },
  abobora_3: { imageUrl: null, fallbackEmoji: "🍃", scale: 0.95, offsetY: -12 },
  abobora_4: { imageUrl: null, fallbackEmoji: "🎃", scale: 1.15, offsetY: -12 },

  // Estruturas e decorações
  cerca: { imageUrl: null, fallbackEmoji: "🪵", scale: 1, offsetY: 0, fallbackShape: "cerca" },
  arvore: { imageUrl: null, fallbackEmoji: "🌳", scale: 1.9, offsetY: -16 },
  arvore_frutos: {
    imageUrl: null,
    fallbackEmoji: "🌳",
    scale: 1.9,
    offsetY: -16,
    fallbackBadge: "🍎",
  },
  galinheiro: {
    imageUrl: null,
    fallbackEmoji: "🐔",
    scale: 1,
    offsetY: 0,
    fallbackShape: "galinheiro",
  },
  galinheiro_ovos: {
    imageUrl: null,
    fallbackEmoji: "🐔",
    scale: 1,
    offsetY: 0,
    fallbackShape: "galinheiro",
    fallbackBadge: "🥚",
  },
  celeiro: { imageUrl: null, fallbackEmoji: "🏠", scale: 1, offsetY: 0, fallbackShape: "celeiro" },
  flores: { imageUrl: null, fallbackEmoji: "🌷", scale: 0.95, offsetY: -12 },
  pinheiro: { imageUrl: null, fallbackEmoji: "🌲", scale: 1.6, offsetY: -16 },
  cogumelos: { imageUrl: null, fallbackEmoji: "🍄", scale: 0.8, offsetY: -12 },

  // Ícones da interface
  moeda: { imageUrl: null, fallbackEmoji: "🟡", scale: 1, offsetY: 0 },
  nota_verde: { imageUrl: null, fallbackEmoji: "💵", scale: 1, offsetY: 0 },
  estrela_xp: { imageUrl: null, fallbackEmoji: "⭐", scale: 1, offsetY: 0 },
};

export function getAsset(key: AssetKey): AssetDef {
  return ASSETS[key];
}
