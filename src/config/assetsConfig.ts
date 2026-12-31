/**
 * MAPA CENTRAL DE VISUAIS DO JOGO
 * --------------------------------
 * Cada entidade/estágio aponta para um objeto:
 *   { imageUrl, fallbackEmoji, scale, offsetY }
 *
 * - imageUrl: null  -> o jogo desenha o visual provisório (emoji ou desenho simples).
 * - imageUrl: img("nome") -> usa o desenho de `src/assets/sprites/nome.asset.json`.
 * - imageUrl: "/sprites/trigo_4.png" (ou import de imagem) -> o jogo desenha um <img>
 *   apoiado na ponta de baixo do losango, sem mudar nada na lógica.
 * - scale: multiplica o tamanho (1 = largura do losango ocupado).
 * - offsetY: ajuste fino vertical em pixels (negativo sobe, positivo desce).
 *
 * Campos opcionais usados só pelo visual provisório:
 * - fallbackShape: desenho vetorial simples no lugar do emoji.
 * - fallbackBadge: emoji pequeno sobreposto (ex.: frutos prontos).
 */
import { NEW_ART, type NewArtName } from "./sitioArt";

export type AssetShape =
  | "cerca"
  | "celeiro"
  | "galinheiro"
  | "cenoura_3"
  | "cenoura_4"
  | "girassol_3"
  | "girassol_4"
  | "melancia_3"
  | "melancia_4"
  | "vaca"
  | "moinho"
  | "espantalho"
  | "balao";

export interface AssetDef {
  imageUrl: string | null;
  fallbackEmoji: string;
  scale: number;
  offsetY: number;
  /** Pé da sombra acima do pé da imagem (artes v2, ver sitioArt). */
  lift?: number;
  fallbackShape?: AssetShape;
  fallbackBadge?: string;
}

export type CropAssetId =
  | "espinafre"
  | "trigo"
  | "morango"
  | "milho"
  | "cenoura"
  | "tomate"
  | "abobora"
  | "girassol"
  | "melancia"
  | "alface"
  | "trevo_da_sorte"
  | "margarida"
  | "berinjela"
  | "pimenta"
  | "batata"
  | "cebola"
  | "rosa_vermelha"
  | "repolho"
  | "tulipa"
  | "abacaxi"
  | "lirio"
  | "uva"
  | "orquidea";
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
  | "vaca"
  | "vaca_leite"
  | "moinho"
  | "moinho_farinha"
  | "espantalho"
  | "balao"
  | "vizinho_marta"
  | "vizinho_tiao"
  | "vizinho_bia"
  | "vizinho_chico"
  | "moeda"
  | "nota_verde"
  | "estrela_xp"
  | "fundo"
  | "icone_seta"
  | "icone_enxada"
  | "icone_pa"
  | "icone_mover"
  | "icone_loja"
  | NewArtName;

/**
 * Desenhos guardados em `src/assets/sprites/<nome>.asset.json`.
 * Para trocar um desenho basta substituir o arquivo de mesmo nome;
 * se o arquivo não existir, o jogo volta ao visual provisório.
 */
const SPRITE_URLS = import.meta.glob<string>("../assets/sprites/*.asset.json", {
  eager: true,
  import: "url",
});
const img = (name: string): string | null =>
  SPRITE_URLS[`../assets/sprites/${name}.asset.json`] ?? null;

// Cada arte nova vira um visual próprio (usado pelos itens novos da loja); as chaves que já
// existiam recebem a arte nova logo abaixo, em NEW_ART_FOR.
const NEW_ASSETS = Object.fromEntries(
  (Object.keys(NEW_ART) as NewArtName[]).map((name) => [
    name,
    {
      imageUrl: NEW_ART[name].url,
      fallbackEmoji: "🌿",
      scale: NEW_ART[name].scale,
      offsetY: NEW_ART[name].offsetY,
      ...(NEW_ART[name].lift !== undefined ? { lift: NEW_ART[name].lift } : {}),
    },
  ]),
) as Record<NewArtName, AssetDef>;

export const ASSETS: Record<AssetKey, AssetDef> = {
  ...NEW_ASSETS,
  // Chão
  grama: { imageUrl: img("grama"), fallbackEmoji: "🟩", scale: 1, offsetY: 0 },
  terra_arada: { imageUrl: img("terra_arada"), fallbackEmoji: "🟫", scale: 1, offsetY: 0 },
  // Fundo do cenário (scale = largura em múltiplos do losango do mapa inteiro)
  fundo: { imageUrl: img("fundo"), fallbackEmoji: "🌳", scale: 1, offsetY: 0 },

  // espinafre (28/12/2026): semente e broto aproveitam desenhos prontos
  espinafre_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  espinafre_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  espinafre_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  espinafre_4: { imageUrl: null, fallbackEmoji: "🥬", scale: 0.7, offsetY: -10 },

  // trigo
  trigo_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  trigo_2: { imageUrl: img("trigo_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  trigo_3: { imageUrl: img("trigo_3"), fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  trigo_4: { imageUrl: img("trigo_4"), fallbackEmoji: "🌾", scale: 0.75, offsetY: -10 },

  // morango
  morango_1: { imageUrl: img("morango_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  morango_2: { imageUrl: img("morango_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  morango_3: { imageUrl: img("morango_3"), fallbackEmoji: "☘️", scale: 0.8, offsetY: -10 },
  morango_4: { imageUrl: img("morango_4"), fallbackEmoji: "🍓", scale: 0.9, offsetY: -10 },

  // milho
  milho_1: { imageUrl: img("milho_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  milho_2: { imageUrl: img("milho_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  milho_3: { imageUrl: img("milho_3"), fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  milho_4: { imageUrl: img("milho_4"), fallbackEmoji: "🌽", scale: 0.7, offsetY: -10 },

  // tomate
  tomate_1: { imageUrl: img("tomate_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  tomate_2: { imageUrl: img("tomate_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  tomate_3: { imageUrl: img("tomate_3"), fallbackEmoji: "🪴", scale: 0.62, offsetY: -10 },
  tomate_4: { imageUrl: img("tomate_4"), fallbackEmoji: "🍅", scale: 0.72, offsetY: -10 },

  // abobora
  abobora_1: { imageUrl: img("abobora_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  abobora_2: { imageUrl: img("abobora_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  abobora_3: { imageUrl: img("abobora_3"), fallbackEmoji: "🍃", scale: 0.85, offsetY: -10 },
  abobora_4: { imageUrl: img("abobora_4"), fallbackEmoji: "🎃", scale: 0.95, offsetY: -10 },

  // Culturas novas: semente e broto aproveitam desenhos prontos; o resto é vetorial.
  cenoura_1: { imageUrl: img("cenoura_1") ?? img("tomate_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  cenoura_2: { imageUrl: img("cenoura_2") ?? img("tomate_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  cenoura_3: { imageUrl: img("cenoura_3"), fallbackEmoji: "🌿", scale: 0.62, offsetY: -12, fallbackShape: "cenoura_3" },
  cenoura_4: { imageUrl: img("cenoura_4"), fallbackEmoji: "🥕", scale: 0.72, offsetY: -12, fallbackShape: "cenoura_4" },
  girassol_1: { imageUrl: img("girassol_1") ?? img("tomate_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  girassol_2: { imageUrl: img("girassol_2") ?? img("tomate_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  girassol_3: { imageUrl: img("girassol_3"), fallbackEmoji: "🌿", scale: 0.6, offsetY: -12, fallbackShape: "girassol_3" },
  girassol_4: { imageUrl: img("girassol_4"), fallbackEmoji: "🌻", scale: 0.72, offsetY: -12, fallbackShape: "girassol_4" },
  melancia_1: { imageUrl: img("melancia_1") ?? img("tomate_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  melancia_2: { imageUrl: img("melancia_2") ?? img("tomate_2"), fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  melancia_3: { imageUrl: img("melancia_3"), fallbackEmoji: "🍃", scale: 0.8, offsetY: -12, fallbackShape: "melancia_3" },
  melancia_4: { imageUrl: img("melancia_4"), fallbackEmoji: "🍉", scale: 0.88, offsetY: -12, fallbackShape: "melancia_4" },

  // Plantas novas (30/12/2026): semente e broto aproveitam desenhos prontos; 3 e 4 vêm de NEW_ART_FOR.
  alface_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  alface_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  alface_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  alface_4: { imageUrl: null, fallbackEmoji: "🥬", scale: 0.72, offsetY: -10 },
  trevo_da_sorte_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  trevo_da_sorte_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  trevo_da_sorte_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  trevo_da_sorte_4: { imageUrl: null, fallbackEmoji: "☘️", scale: 0.72, offsetY: -10 },
  margarida_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  margarida_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  margarida_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  margarida_4: { imageUrl: null, fallbackEmoji: "🌼", scale: 0.72, offsetY: -10 },
  berinjela_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  berinjela_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  berinjela_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  berinjela_4: { imageUrl: null, fallbackEmoji: "🍆", scale: 0.72, offsetY: -10 },
  pimenta_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  pimenta_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  pimenta_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  pimenta_4: { imageUrl: null, fallbackEmoji: "🌶️", scale: 0.72, offsetY: -10 },
  batata_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  batata_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  batata_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  batata_4: { imageUrl: null, fallbackEmoji: "🥔", scale: 0.72, offsetY: -10 },
  cebola_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  cebola_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  cebola_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  cebola_4: { imageUrl: null, fallbackEmoji: "🧅", scale: 0.72, offsetY: -10 },
  rosa_vermelha_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  rosa_vermelha_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  rosa_vermelha_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  rosa_vermelha_4: { imageUrl: null, fallbackEmoji: "🌹", scale: 0.72, offsetY: -10 },
  repolho_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  repolho_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  repolho_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  repolho_4: { imageUrl: null, fallbackEmoji: "🥬", scale: 0.72, offsetY: -10 },
  tulipa_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  tulipa_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  tulipa_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  tulipa_4: { imageUrl: null, fallbackEmoji: "🌷", scale: 0.72, offsetY: -10 },
  abacaxi_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  abacaxi_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  abacaxi_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  abacaxi_4: { imageUrl: null, fallbackEmoji: "🍍", scale: 0.72, offsetY: -10 },
  lirio_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  lirio_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  lirio_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  lirio_4: { imageUrl: null, fallbackEmoji: "💮", scale: 0.72, offsetY: -10 },
  uva_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  uva_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  uva_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  uva_4: { imageUrl: null, fallbackEmoji: "🍇", scale: 0.72, offsetY: -10 },
  orquidea_1: { imageUrl: img("trigo_1"), fallbackEmoji: "🌰", scale: 0.5, offsetY: -11 },
  orquidea_2: { imageUrl: null, fallbackEmoji: "🌱", scale: 0.55, offsetY: -12 },
  orquidea_3: { imageUrl: null, fallbackEmoji: "🌿", scale: 0.62, offsetY: -10 },
  orquidea_4: { imageUrl: null, fallbackEmoji: "🌸", scale: 0.72, offsetY: -10 },

  // Estruturas e decorações
  vaca: { imageUrl: img("vaca"), fallbackEmoji: "🐄", scale: 0.85, offsetY: -12, fallbackShape: "vaca" },
  vaca_leite: { imageUrl: img("vaca_leite"), fallbackEmoji: "🐄", scale: 0.85, offsetY: -12, fallbackShape: "vaca", fallbackBadge: "🥛" },
  moinho: { imageUrl: img("moinho"), fallbackEmoji: "🏠", scale: 0.8, offsetY: -14, fallbackShape: "moinho" },
  moinho_farinha: { imageUrl: img("moinho_farinha"), fallbackEmoji: "🏠", scale: 0.8, offsetY: -14, fallbackShape: "moinho", fallbackBadge: "🍞" },
  espantalho: { imageUrl: img("espantalho"), fallbackEmoji: "🧍", scale: 0.78, offsetY: -12, fallbackShape: "espantalho" },
  balao: { imageUrl: img("balao"), fallbackEmoji: "🎈", scale: 1, offsetY: 0, fallbackShape: "balao" },

  // Vizinhos que fazem pedidos
  vizinho_marta: { imageUrl: img("vizinho_marta"), fallbackEmoji: "👵", scale: 1, offsetY: 0 },
  vizinho_tiao: { imageUrl: img("vizinho_tiao"), fallbackEmoji: "👨‍🌾", scale: 1, offsetY: 0 },
  vizinho_bia: { imageUrl: img("vizinho_bia"), fallbackEmoji: "👧", scale: 1, offsetY: 0 },
  vizinho_chico: { imageUrl: img("vizinho_chico"), fallbackEmoji: "👦", scale: 1, offsetY: 0 },
  cerca: { imageUrl: img("cerca"), fallbackEmoji: "🪵", scale: 0.9, offsetY: -4, fallbackShape: "cerca" },
  arvore: { imageUrl: img("arvore"), fallbackEmoji: "🌳", scale: 1.5, offsetY: -14 },
  arvore_frutos: { imageUrl: img("arvore_frutos"), fallbackEmoji: "🌳", scale: 1.5, offsetY: -14, fallbackBadge: "🍎" },
  galinheiro: { imageUrl: img("galinheiro"), fallbackEmoji: "🐔", scale: 0.85, offsetY: -8, fallbackShape: "galinheiro" },
  galinheiro_ovos: { imageUrl: img("galinheiro_ovos"), fallbackEmoji: "🐔", scale: 0.85, offsetY: -8, fallbackShape: "galinheiro", fallbackBadge: "🥚" },
  celeiro: { imageUrl: img("celeiro"), fallbackEmoji: "🏠", scale: 0.98, offsetY: -4, fallbackShape: "celeiro" },
  flores: { imageUrl: img("flores"), fallbackEmoji: "🌷", scale: 0.8, offsetY: -10 },
  pinheiro: { imageUrl: img("pinheiro"), fallbackEmoji: "🌲", scale: 1, offsetY: -12 },
  cogumelos: { imageUrl: img("cogumelos"), fallbackEmoji: "🍄", scale: 0.6, offsetY: -12 },

  // Ícones da interface
  moeda: { imageUrl: img("moeda"), fallbackEmoji: "🟡", scale: 1, offsetY: 0 },
  nota_verde: { imageUrl: img("nota_verde"), fallbackEmoji: "💵", scale: 1, offsetY: 0 },
  estrela_xp: { imageUrl: img("estrela_xp"), fallbackEmoji: "⭐", scale: 1, offsetY: 0 },
  icone_seta: { imageUrl: img("icone_seta"), fallbackEmoji: "👆", scale: 1, offsetY: 0 },
  icone_enxada: { imageUrl: img("icone_enxada"), fallbackEmoji: "⛏️", scale: 1, offsetY: 0 },
  icone_pa: { imageUrl: img("icone_pa"), fallbackEmoji: "🧹", scale: 1, offsetY: 0 },
  icone_mover: { imageUrl: img("icone_mover"), fallbackEmoji: "✥", scale: 1, offsetY: 0 },
  icone_loja: { imageUrl: img("icone_loja"), fallbackEmoji: "🏪", scale: 1, offsetY: 0 },
};

/** Visuais antigos que passam a usar as artes novas (o resto continua como estava). */
const NEW_ART_FOR: Partial<Record<AssetKey, NewArtName>> = {
  grama: "grama",
  terra_arada: "terra_arada",
  espinafre_2: "planta_broto",
  espinafre_3: "planta_espinafre_c",
  espinafre_4: "planta_espinafre_d",
  trigo_2: "planta_trigo_a",
  trigo_3: "planta_trigo_b",
  trigo_4: "planta_trigo_c",
  morango_2: "planta_broto",
  morango_3: "planta_morango_c",
  morango_4: "planta_morango_d",
  milho_2: "planta_broto",
  cenoura_2: "planta_broto",
  tomate_2: "planta_broto",
  abobora_2: "planta_broto",
  girassol_2: "planta_broto",
  melancia_2: "planta_broto",
  alface_3: "planta_alface_c",
  alface_4: "planta_alface_d",
  trevo_da_sorte_3: "planta_trevo_da_sorte_c",
  trevo_da_sorte_4: "planta_trevo_da_sorte_d",
  margarida_3: "planta_margarida_c",
  margarida_4: "planta_margarida_d",
  berinjela_3: "planta_berinjela_c",
  berinjela_4: "planta_berinjela_d",
  pimenta_3: "planta_pimenta_c",
  pimenta_4: "planta_pimenta_d",
  batata_3: "planta_batata_c",
  batata_4: "planta_batata_d",
  cebola_3: "planta_cebola_c",
  cebola_4: "planta_cebola_d",
  rosa_vermelha_3: "planta_rosa_vermelha_c",
  rosa_vermelha_4: "planta_rosa_vermelha_d",
  repolho_3: "planta_repolho_c",
  repolho_4: "planta_repolho_d",
  tulipa_3: "planta_tulipa_c",
  tulipa_4: "planta_tulipa_d",
  abacaxi_3: "planta_abacaxi_c",
  abacaxi_4: "planta_abacaxi_d",
  lirio_3: "planta_lirio_c",
  lirio_4: "planta_lirio_d",
  uva_3: "planta_uva_c",
  uva_4: "planta_uva_d",
  orquidea_3: "planta_orquidea_c",
  orquidea_4: "planta_orquidea_d",
  cenoura_3: "planta_cenoura_c",
  cenoura_4: "planta_cenoura_d",
  melancia_3: "planta_melancia_c",
  melancia_4: "planta_melancia_d",
  milho_3: "planta_milho_c",
  milho_4: "planta_milho_d",
  tomate_3: "planta_tomate_c",
  tomate_4: "planta_tomate_d",
  abobora_3: "planta_abobora_c",
  abobora_4: "planta_abobora_d",
  girassol_3: "planta_girassol_c",
  girassol_4: "planta_girassol_d",
  alface_2: "planta_broto",
  trevo_da_sorte_2: "planta_broto",
  margarida_2: "planta_broto",
  berinjela_2: "planta_broto",
  pimenta_2: "planta_broto",
  batata_2: "planta_broto",
  cebola_2: "planta_broto",
  rosa_vermelha_2: "planta_broto",
  repolho_2: "planta_broto",
  tulipa_2: "planta_broto",
  abacaxi_2: "planta_broto",
  lirio_2: "planta_broto",
  uva_2: "planta_broto",
  orquidea_2: "planta_broto",
  cerca: "cerca",
  celeiro: "celeiro",
  galinheiro: "galinheiro",
  galinheiro_ovos: "galinheiro",
  moinho: "moinho",
  moinho_farinha: "moinho",
  vaca: "vaca",
  vaca_leite: "vaca",
  espantalho: "espantalho",
  flores: "tulipas",
  moeda: "i_moeda",
  nota_verde: "i_dinheiro",
  estrela_xp: "i_estrela",
  icone_enxada: "i_enxada",
  icone_mover: "i_mover",
  icone_loja: "i_barraca",
  fundo: "fundo",
};
for (const [key, name] of Object.entries(NEW_ART_FOR) as [AssetKey, NewArtName][]) {
  const art = NEW_ART[name];
  const { lift: _oldLift, ...prev } = ASSETS[key];
  ASSETS[key] = {
    ...prev,
    imageUrl: art.url,
    scale: art.scale,
    offsetY: art.offsetY,
    ...(art.lift !== undefined ? { lift: art.lift } : {}),
  };
}

