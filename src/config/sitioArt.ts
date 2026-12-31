// Artes do Sítio feitas pelo Guilherme no Nano Banana (folhas de 27/12/2026), recortadas do
// fundo branco e servidas de `public/sitio-arte/`. scale e offsetY seguem as regras do
// assetsConfig: largura = losango ocupado x scale; a base fica na ponta de baixo do losango.
export interface NewArt {
  url: string;
  scale: number;
  offsetY: number;
  /**
   * Quantos pontos acima do pé da imagem fica o ponto em que a peça toca o chão (de onde a sombra
   * sai). Só nas artes v2; nas antigas o jogo calcula pela base de grama.
   */
  lift?: number;
}

const a = (name: string, scale: number, offsetY: number): NewArt => ({
  url: `/sitio-arte/${name}.webp`,
  scale,
  offsetY,
});

/** Arte de um nível de construção (public/sitio-arte/v2/niveis/), com o ponto da sombra. */
const lv = (name: string, scale: number, offsetY: number, lift: number): NewArt => ({
  url: `/sitio-arte/v2/niveis/${name}.webp`,
  scale,
  offsetY,
  lift,
});

export const NEW_ART_V1 = {
  laranjeira: a("laranjeira", 1.006, 10),
  limoeiro: a("limoeiro", 1.006, 10),
  bananeira: a("bananeira", 1.018, 10),
  cerejeira: a("cerejeira", 1.006, 10),
  coqueiro: a("coqueiro", 1.007, 10),
  mangueira: a("mangueira", 1.014, 10),
  pessegueiro: a("pessegueiro", 1.007, 10),
  abacateiro: a("abacateiro", 1.007, 10),
  margaridas: a("margaridas", 1.015, 10),
  rosas: a("rosas", 1.01, 10),
  tulipas: a("tulipas", 1.005, 10),
  cerejeira_flor: a("cerejeira_flor", 1.005, 10),
  cerca: a("cerca", 0.95, -8),
  cerca_branca: a("cerca_branca", 0.95, -8),
  porteira: a("porteira", 0.95, -8),
  cerca_canto: a("cerca_canto", 0.9, -6),
  piso_pedra: a("piso_pedra", 1.29, 10),
  caminho_terra: a("caminho_terra", 1.299, 10),
  lagoa: a("lagoa", 1.198, 10),
  ponte: a("ponte", 1.212, 10),
  espantalho: a("espantalho", 0.8, -14),
  feno: a("feno", 1.005, 10),
  carrinho_mao: a("carrinho_mao", 0.8, -14),
  piquenique: a("piquenique", 1.005, 10),
  grama: a("grama", 1, 0),
  // Cenário em volta da fazenda, enviado pelo Guilherme (fundo branco removido). A versão com
  // mata (28/12/2026) tem árvores da mata por cima da beirada, para o cenário se emendar nela.
  fundo: a("fundo_mata", 1, 0),
  terra_arada: a("terra_arada", 1, 0),
  semeado: a("semeado", 1.25, 10),
  terra_seca: a("terra_seca", 1.258, 10),
  trigo_murcho: a("trigo_murcho", 1.058, 10),
  morango_a: a("morango_a", 1.242, 10),
  morango_c: a("morango_c", 1.036, 10),
  morango_d: a("morango_d", 1.036, 10),
  trigo_a: a("trigo_a", 1.105, 10),
  trigo_b: a("trigo_b", 1.005, 10),
  trigo_c: a("trigo_c", 1.005, 10),
  // Só as plantas, sem o bloco de terra (a terra do canteiro é desenhada pelo jogo). Mesmo
  // quadro da arte de origem: a base do bloco tem 19 px de espessura, que viram 9 px no jogo.
  planta_broto: a("plantas/broto", 1, 9),
  planta_trigo_a: a("plantas/trigo_a", 1, 9),
  planta_trigo_b: a("plantas/trigo_b", 1, 9),
  planta_trigo_c: a("plantas/trigo_c", 1, 9),
  planta_morango_c: a("plantas/morango_c", 1, 9),
  planta_morango_d: a("plantas/morango_d", 1, 9),
  planta_espinafre_c: a("plantas/espinafre_c", 1, 9),
  planta_espinafre_d: a("plantas/espinafre_d", 1, 9),
  // Plantas e árvores novas (30/12/2026, ElevenLabs com o sim do Guilherme): só existem no visual v2.
  planta_alface_c: a("v2/plantas/alface_c", 1, 9),
  planta_alface_d: a("v2/plantas/alface_d", 1, 9),
  planta_trevo_da_sorte_c: a("v2/plantas/trevo_da_sorte_c", 1, 9),
  planta_trevo_da_sorte_d: a("v2/plantas/trevo_da_sorte_d", 1, 9),
  planta_margarida_c: a("v2/plantas/margarida_c", 1, 9),
  planta_margarida_d: a("v2/plantas/margarida_d", 1, 9),
  planta_berinjela_c: a("v2/plantas/berinjela_c", 1, 9),
  planta_berinjela_d: a("v2/plantas/berinjela_d", 1, 9),
  planta_pimenta_c: a("v2/plantas/pimenta_c", 1, 9),
  planta_pimenta_d: a("v2/plantas/pimenta_d", 1, 9),
  planta_batata_c: a("v2/plantas/batata_c", 1, 9),
  planta_batata_d: a("v2/plantas/batata_d", 1, 9),
  planta_cebola_c: a("v2/plantas/cebola_c", 1, 9),
  planta_cebola_d: a("v2/plantas/cebola_d", 1, 9),
  planta_rosa_vermelha_c: a("v2/plantas/rosa_vermelha_c", 1, 9),
  planta_rosa_vermelha_d: a("v2/plantas/rosa_vermelha_d", 1, 9),
  planta_repolho_c: a("v2/plantas/repolho_c", 1, 9),
  planta_repolho_d: a("v2/plantas/repolho_d", 1, 9),
  planta_tulipa_c: a("v2/plantas/tulipa_c", 1, 9),
  planta_tulipa_d: a("v2/plantas/tulipa_d", 1, 9),
  planta_abacaxi_c: a("v2/plantas/abacaxi_c", 1, 9),
  planta_abacaxi_d: a("v2/plantas/abacaxi_d", 1, 9),
  planta_lirio_c: a("v2/plantas/lirio_c", 1, 9),
  planta_lirio_d: a("v2/plantas/lirio_d", 1, 9),
  planta_uva_c: a("v2/plantas/uva_c", 1, 9),
  planta_uva_d: a("v2/plantas/uva_d", 1, 9),
  planta_orquidea_c: a("v2/plantas/orquidea_c", 1, 9),
  planta_orquidea_d: a("v2/plantas/orquidea_d", 1, 9),
  // Plantações da escada antiga, refeitas no mesmo estilo (31/12/2026, ElevenLabs com o sim do Guilherme).
  planta_cenoura_c: a("v2/plantas/cenoura_c", 1, 9),
  planta_cenoura_d: a("v2/plantas/cenoura_d", 1, 9),
  planta_melancia_c: a("v2/plantas/melancia_c", 1, 9),
  planta_melancia_d: a("v2/plantas/melancia_d", 1, 9),
  planta_milho_c: a("v2/plantas/milho_c", 1, 9),
  planta_milho_d: a("v2/plantas/milho_d", 1, 9),
  planta_tomate_c: a("v2/plantas/tomate_c", 1, 9),
  planta_tomate_d: a("v2/plantas/tomate_d", 1, 9),
  planta_abobora_c: a("v2/plantas/abobora_c", 1, 9),
  planta_abobora_d: a("v2/plantas/abobora_d", 1, 9),
  planta_girassol_c: a("v2/plantas/girassol_c", 1, 9),
  planta_girassol_d: a("v2/plantas/girassol_d", 1, 9),
  macieira: { url: "/sitio-arte/v2/macieira.webp", scale: 0.784, offsetY: -21, lift: 3 },
  jabuticabeira: { url: "/sitio-arte/v2/jabuticabeira.webp", scale: 0.784, offsetY: -21, lift: 3 },
  i_enxada: a("i_enxada", 1, 0),
  ze: a("ze", 1, 0),
  ovo_bronze: a("ovo_bronze", 1, 0),
  ovo_prata: a("ovo_prata", 1, 0),
  ovo_ouro: a("ovo_ouro", 1, 0),
  ovo_platina: a("ovo_platina", 1, 0),
  i_prancheta: a("i_prancheta", 1, 0),
  i_vizinho: a("i_vizinho", 1, 0),
  i_presente_aberto: a("i_presente_aberto", 1, 0),
  i_regador: a("i_regador", 1, 0),
  i_foice: a("i_foice", 1, 0),
  i_raio: a("i_raio", 1, 0),
  i_presente: a("i_presente", 1, 0),
  i_caixa: a("i_caixa", 1, 0),
  i_proibido: a("i_proibido", 1, 0),
  i_moeda: a("i_moeda", 1, 0),
  i_dinheiro: a("i_dinheiro", 1, 0),
  i_estrela: a("i_estrela", 1, 0),
  i_barraca: a("i_barraca", 1, 0),
  i_mover: a("i_mover", 1, 0),
  celeiro: a("celeiro", 1.003, 19),
  galinheiro: a("galinheiro", 1.003, 19),
  estabulo: a("estabulo", 1.056, 19),
  silo: a("silo", 1.006, 10),
  moinho: a("moinho", 1.005, 19),
  caixa_dagua: a("caixa_dagua", 1.007, 10),
  casa: a("casa", 1.003, 19),
  trator: a("trator", 0.95, -14),
  // Arte enviada à parte pelo Guilherme (27/12/2026), só com o fundo branco removido.
  semeadeira: a("semeadeira", 1.1, -14),
  colheitadeira: a("colheitadeira", 0.95, -20),
  barraca_feira: a("barraca_feira", 1.005, 10),
  poco: a("poco", 1.006, 10),
  casinha_cachorro: a("casinha_cachorro", 1.042, 10),
  // Casas dos bichos (28/12/2026): só existem na arte v2.
  coelheira: a("v2/coelheira", 0.815, -15.6),
  casa_gato: a("v2/casa_gato", 0.72, -15.9),
  aprisco: a("v2/aprisco", 0.671, -34.5),
  chiqueiro: a("v2/chiqueiro", 0.67, -35.6),
  curral: a("v2/curral", 0.748, -35.5),
  galinheiro_grande: a("v2/galinheiro_grande", 0.679, -33.8),
  // Bichos especiais (28/12/2026), só na arte v2.
  pavao: a("v2/pavao", 0.75, -16),
  bufalo: a("v2/bufalo", 0.86, -16),
  lhama: a("v2/lhama", 0.66, -16),
  vaca: a("vaca", 0.85, -16),
  porco: a("porco", 0.72, -16),
  ovelha: a("ovelha", 0.72, -16),
  galinha: a("galinha", 0.5, -18),
  cavalo: a("cavalo", 0.9, -16),
  coelho: a("coelho", 0.48, -18),
  cabra: a("cabra", 0.7, -16),
  pato: a("pato", 0.5, -18),
  cachorro: a("cachorro", 0.6, -16),
  gato: a("gato", 0.52, -18),
  peru: a("peru", 0.62, -16),
  colmeia: a("colmeia", 0.62, -14),
  vaca_marrom: a("vaca_marrom", 0.85, -16),
  porco_preto: a("porco_preto", 0.72, -16),
  ovelha_negra: a("ovelha_negra", 0.72, -16),
  galinha_dourada: a("galinha_dourada", 0.5, -18),
  cavalo_branco: a("cavalo_branco", 0.9, -16),
  cavalo_preto: a("cavalo_preto", 0.9, -16),
  cavalo_pintado: a("cavalo_pintado", 0.9, -16),
  potrinho: a("potrinho", 0.68, -16),
  galinha_marrom: a("galinha_marrom", 0.5, -18),
  coelho_marrom: a("coelho_marrom", 0.48, -18),
  ganso: a("ganso", 0.55, -18),
  avestruz: a("avestruz", 0.7, -16),
  // Gerados no ElevenLabs (Nano Banana) em 27/12/2026 com as folhas dele como referência.
  estufa: a("estufa", 1.003, 19),
  celeiro_azul: a("celeiro_azul", 1.003, 19),
  casa_pedra: a("casa_pedra", 1.003, 19),
  moinho_arco_iris: a("moinho_arco_iris", 1.005, 19),
  vaca_dourada: a("vaca_dourada", 0.85, -16),
  ovelha_rosa: a("ovelha_rosa", 0.72, -16),
  galinha_azul: a("galinha_azul", 0.5, -18),
  cavalo_prateado: a("cavalo_prateado", 0.9, -16),
  // Níveis 2 e 3 das construções (levels.ts), feitos no ElevenLabs em 31/12/2026 com a arte do
  // nível 1 como referência. Mesma base e sombra do nível 1; a escala acerta o tamanho do chão.
  celeiro_n2: lv("celeiro_2", 0.712, -27.7, 20.3),
  celeiro_n3: lv("celeiro_3", 0.719, -27.7, 20.3),
  casa_n2: lv("casa_2", 0.677, -25.6, 22.4),
  casa_n3: lv("casa_3", 0.685, -25.6, 22.4),
  galinheiro_n2: lv("galinheiro_2", 0.682, -37.0, 11.0),
  galinheiro_n3: lv("galinheiro_3", 0.682, -37.0, 11.0),
  estabulo_n2: lv("estabulo_2", 0.695, -32.3, 15.7),
  estabulo_n3: lv("estabulo_3", 0.695, -32.3, 15.7),
  estufa_n2: lv("estufa_2", 0.667, -30.2, 17.8),
  estufa_n3: lv("estufa_3", 0.67, -30.2, 17.8),
  moinho_n2: lv("moinho_2", 0.858, -17.8, 30.2),
  moinho_n3: lv("moinho_3", 0.832, -17.8, 30.2),
  poco_n2: lv("poco_2", 0.751, -10.7, 13.3),
  poco_n3: lv("poco_3", 0.85, -10.7, 13.3),
  silo_n2: lv("silo_2", 0.691, -11.0, 13.0),
  silo_n3: lv("silo_3", 0.69, -11.0, 13.0),
  caixa_dagua_n2: lv("caixa_dagua_2", 0.687, -7.7, 16.3),
  caixa_dagua_n3: lv("caixa_dagua_3", 0.893, -7.7, 16.3),
  coelheira_n2: lv("coelheira_2", 0.803, -15.6, 8.4),
  coelheira_n3: lv("coelheira_3", 0.803, -15.6, 8.4),
  aprisco_n2: lv("aprisco_2", 0.671, -34.5, 13.5),
  aprisco_n3: lv("aprisco_3", 0.671, -34.5, 13.5),
  chiqueiro_n2: lv("chiqueiro_2", 0.67, -35.6, 12.4),
  chiqueiro_n3: lv("chiqueiro_3", 0.671, -35.6, 12.4),
  curral_n2: lv("curral_2", 0.715, -35.5, 12.5),
  curral_n3: lv("curral_3", 0.716, -35.5, 12.5),
  barraca_feira_n2: lv("barraca_feira_2", 0.94, -14.1, 9.9),
  barraca_feira_n3: lv("barraca_feira_3", 0.94, -14.1, 9.9),
} as const;

/**
 * Artes v2 (28/12/2026): cada peça gerada sozinha no ElevenLabs (Nano Banana 3), sobre fundo
 * liso, com a arte antiga como referência. Sem base de grama nem sombra pintada: o chão e a
 * sombra são do jogo. As antigas continuam em public/sitio-arte/ e voltam com ART_V2 = false.
 * Canteiros, pisos e ícones são as mesmas artes de antes, só com a borda clara limpa.
 */
export const ART_V2 = true;

const b = (name: string, scale: number, offsetY: number, lift?: number): NewArt => ({
  url: `/sitio-arte/v2/${name}.webp`,
  scale,
  offsetY,
  ...(lift !== undefined ? { lift } : {}),
});

const NEW_ART_V2: Partial<Record<keyof typeof NEW_ART_V1, NewArt>> = {
  vaca: b("vaca", 0.851, -16.0, 0),
  vaca_dourada: b("vaca_dourada", 0.851, -16.0, 0),
  vaca_marrom: b("vaca_marrom", 0.851, -16.0, 0),
  galinha: b("galinha", 0.501, -18.0, 0),
  galinha_azul: b("galinha_azul", 0.501, -18.0, 0),
  galinha_dourada: b("galinha_dourada", 0.501, -18.0, 0),
  galinha_marrom: b("galinha_marrom", 0.501, -18.0, 0),
  ovelha: b("ovelha", 0.721, -16.0, 0),
  ovelha_negra: b("ovelha_negra", 0.721, -16.0, 0),
  ovelha_rosa: b("ovelha_rosa", 0.721, -16.0, 0),
  porco: b("porco", 0.721, -16.0, 0),
  porco_preto: b("porco_preto", 0.721, -16.0, 0),
  cavalo: b("cavalo", 0.901, -16.0, 0),
  cavalo_branco: b("cavalo_branco", 0.901, -16.0, 0),
  cavalo_pintado: b("cavalo_pintado", 0.901, -16.0, 0),
  cavalo_prateado: b("cavalo_prateado", 0.901, -16.0, 0),
  cavalo_preto: b("cavalo_preto", 0.901, -16.0, 0),
  potrinho: b("potrinho", 0.681, -16.0, 0),
  pato: b("pato", 0.501, -18.0, 0),
  ganso: b("ganso", 0.551, -18.0, 0),
  avestruz: b("avestruz", 0.701, -16.0, 0),
  cachorro: b("cachorro", 0.601, -16.0, 0),
  coelho: b("coelho", 0.481, -18.0, 0),
  coelho_marrom: b("coelho_marrom", 0.481, -18.0, 0),
  gato: b("gato", 0.521, -18.0, 0),
  peru: b("peru", 0.621, -16.0, 0),
  cabra: b("cabra", 0.701, -16.0, 0),
  colmeia: b("colmeia", 0.621, -14.0, 0),
  espantalho: b("espantalho", 0.801, -14.0, 0),
  carrinho_mao: b("carrinho_mao", 0.801, -14.0, 0),
  trator: b("trator", 0.951, -14.0, 0),
  semeadeira: b("semeadeira", 1.101, -14.0, 0),
  cerca: b("cerca", 0.951, -8.0, 0),
  cerca_branca: b("cerca_branca", 0.951, -8.0, 0),
  cerca_canto: b("cerca_canto", 0.901, -6.0, 0),
  porteira: b("porteira", 0.951, -8.0, 0),
  colheitadeira: b("colheitadeira", 0.951, -20.0, 0),
  laranjeira: b("laranjeira", 0.784, -21, 3),
  limoeiro: b("limoeiro", 0.785, -21, 3),
  mangueira: b("mangueira", 1.036, -21, 3),
  abacateiro: b("abacateiro", 0.958, -21, 3),
  cerejeira: b("cerejeira", 0.787, -21, 3),
  pessegueiro: b("pessegueiro", 0.954, -21, 3),
  cerejeira_flor: b("cerejeira_flor", 0.742, -21, 3),
  bananeira: b("bananeira", 0.902, -21, 3),
  coqueiro: b("coqueiro", 1.09, -21, 3),
  celeiro: b("celeiro", 0.737, -27.7, 20.3),
  casa: b("casa", 0.761, -25.6, 22.4),
  celeiro_azul: b("celeiro_azul", 0.733, -27.9, 20.1),
  casa_pedra: b("casa_pedra", 0.878, -22.2, 25.8),
  galinheiro: b("galinheiro", 0.682, -37.0, 11.0),
  estabulo: b("estabulo", 0.779, -32.3, 15.7),
  estufa: b("estufa", 0.702, -30.2, 17.8),
  moinho: b("moinho", 0.86, -17.8, 30.2),
  moinho_arco_iris: b("moinho_arco_iris", 0.859, -17.9, 30.1),
  poco: b("poco", 0.803, -10.7, 13.3),
  silo: b("silo", 0.699, -11.0, 13.0),
  caixa_dagua: b("caixa_dagua", 0.687, -7.7, 16.3),
  casinha_cachorro: b("casinha_cachorro", 0.949, -9.4, 14.6),
  coelheira: b("coelheira", 0.815, -15.6, 8.4),
  casa_gato: b("casa_gato", 0.72, -15.9, 8.1),
  aprisco: b("aprisco", 0.671, -34.5, 13.5),
  chiqueiro: b("chiqueiro", 0.67, -35.6, 12.4),
  curral: b("curral", 0.748, -35.5, 12.5),
  galinheiro_grande: b("galinheiro_grande", 0.679, -33.8, 14.2),
  pavao: b("pavao", 0.75, -16.0, 0),
  bufalo: b("bufalo", 0.86, -16.0, 0),
  lhama: b("lhama", 0.66, -16.0, 0),
  barraca_feira: b("barraca_feira", 0.94, -14.1, 9.9),
  feno: b("feno", 0.71, -15.5, 8.5),
  piquenique: b("piquenique", 0.841, -20.3, 3.7),
  rosas: b("rosas", 0.808, -17.7, 6.3),
  margaridas: b("margaridas", 0.799, -15.0, 9.0),
  tulipas: b("tulipas", 0.761, -15.4, 8.6),
  ovo_bronze: b("ovo_bronze", 1, 0, 0),
  ovo_prata: b("ovo_prata", 1, 0, 0),
  ovo_ouro: b("ovo_ouro", 1, 0, 0),
  ovo_platina: b("ovo_platina", 1, 0, 0),
  ze: b("ze", 1, 0, 0),
  // Mesmas artes, só com a borda clara limpa.
  planta_broto: b("plantas/broto", 1, 9),
  planta_morango_c: b("plantas/morango_c", 1, 9),
  planta_morango_d: b("plantas/morango_d", 1, 9),
  planta_espinafre_c: b("plantas/espinafre_c", 1, 9),
  planta_espinafre_d: b("plantas/espinafre_d", 1, 9),
  planta_trigo_a: b("plantas/trigo_a", 1, 9),
  planta_trigo_b: b("plantas/trigo_b", 1, 9),
  planta_trigo_c: b("plantas/trigo_c", 1, 9),
  caminho_terra: b("caminho_terra", 1.299, 10),
  grama: b("grama", 1, 0),
  i_barraca: b("i_barraca", 1, 0),
  i_caixa: b("i_caixa", 1, 0),
  i_dinheiro: b("i_dinheiro", 1, 0),
  i_enxada: b("i_enxada", 1, 0),
  i_estrela: b("i_estrela", 1, 0),
  i_foice: b("i_foice", 1, 0),
  i_moeda: b("i_moeda", 1, 0),
  i_mover: b("i_mover", 1, 0),
  i_prancheta: b("i_prancheta", 1, 0),
  i_presente: b("i_presente", 1, 0),
  i_presente_aberto: b("i_presente_aberto", 1, 0),
  i_proibido: b("i_proibido", 1, 0),
  i_raio: b("i_raio", 1, 0),
  i_regador: b("i_regador", 1, 0),
  i_vizinho: b("i_vizinho", 1, 0),
  lagoa: b("lagoa", 1.198, 10),
  piso_pedra: b("piso_pedra", 1.29, 10),
  ponte: b("ponte", 1.212, 10),
  terra_arada: b("terra_arada", 1, 0),
};

export const NEW_ART: Record<keyof typeof NEW_ART_V1, NewArt> = ART_V2
  ? { ...NEW_ART_V1, ...NEW_ART_V2 }
  : NEW_ART_V1;

/** Fundos dos temas especiais, no mesmo enquadramento do fundo.webp. */
export const THEME_SCENES = {
  tema_inverno: "/sitio-arte/fundo_inverno.webp",
  tema_junina: "/sitio-arte/fundo_junina.webp",
  tema_praia: "/sitio-arte/fundo_praia.webp",
} as const;

/**
 * Frutas da Estufa de Cruzamento (ícones), guardadas para quando o sistema de cruzamento for
 * montado. Ordem: iniciais, híbridas, raras e lendárias.
 */
const FRUIT_DIR = ART_V2 ? "/sitio-arte/v2/frutas" : "/sitio-arte/frutas";

export const FRUIT_ART = {
  morango: `${FRUIT_DIR}/morango.webp`,
  abacaxi: `${FRUIT_DIR}/abacaxi.webp`,
  banana: `${FRUIT_DIR}/banana.webp`,
  laranja: `${FRUIT_DIR}/laranja.webp`,
  uva: `${FRUIT_DIR}/uva.webp`,
  melancia: `${FRUIT_DIR}/melancia.webp`,
  moranxi: `${FRUIT_DIR}/moranxi.webp`,
  morana: `${FRUIT_DIR}/morana.webp`,
  bananja: `${FRUIT_DIR}/bananja.webp`,
  laruva: `${FRUIT_DIR}/laruva.webp`,
  uvancia: `${FRUIT_DIR}/uvancia.webp`,
  abacancia: `${FRUIT_DIR}/abacancia.webp`,
  arco_iris: `${FRUIT_DIR}/arco_iris.webp`,
  fogo: `${FRUIT_DIR}/fogo.webp`,
  mel: `${FRUIT_DIR}/mel.webp`,
  cristal: `${FRUIT_DIR}/cristal.webp`,
  lua: `${FRUIT_DIR}/lua.webp`,
  dourada: `${FRUIT_DIR}/dourada.webp`,
  estrela: `${FRUIT_DIR}/estrela.webp`,
  vento: `${FRUIT_DIR}/vento.webp`,
} as const;

/**
 * Frutas híbridas da Estufa do Cruzamento (30/12/2026, ElevenLabs com o sim do Guilherme), uma por
 * híbrida de cross.ts, recortadas do fundo branco.
 */
const HYB = (name: string) => `/sitio-arte/v2/hibridas/${name}.webp`;
export const HYBRID_ART = {
  espiga_verde: HYB("espiga_verde"),
  espiga_dourada: HYB("espiga_dourada"),
  morangoura: HYB("morangoura"),
  tomatinho_laranja: HYB("tomatinho_laranja"),
  tomassol: HYB("tomassol"),
  abobora_sol: HYB("abobora_sol"),
  tomelancia: HYB("tomelancia"),
  moranguinha_gigante: HYB("moranguinha_gigante"),
  estrela_sitio: HYB("estrela_sitio"),
  fruta_arco_iris: HYB("fruta_arco_iris"),
} as const;

export type NewArtName = keyof typeof NEW_ART_V1;

/**
 * Mata que se repete em volta do cenário (28/12/2026, ElevenLabs). Cada ladrilho mede esta
 * fração do cenário e começa no canto de cima à esquerda dele, para casar com as árvores
 * pintadas na beirada do fundo_mata.
 */
export const MATA = { url: "/sitio-arte/mata.webp", w: 816 / 1728, h: 672 / 2304 };
