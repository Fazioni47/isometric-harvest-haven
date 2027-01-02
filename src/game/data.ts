import type { AssetKey } from "@/config/assetsConfig";

/** Maior terreno possível; o mapa do mundo é desenhado para ele. */
export const GRID_SIZE = 30;
/** Terreno de quem começa agora; fazendas de antes das expansões já tinham 12x12. */
export const START_SIZE = 10;
export const LEGACY_SIZE = 12;

export interface ExpansionDef {
  size: number;
  cost: number;
  level: number;
}
/** Expansões de terreno: as fileiras novas entram nas bordas, sem mover nada. */
export const EXPANSIONS: ExpansionDef[] = [
  { size: 12, cost: 800, level: 2 },
  { size: 14, cost: 1800, level: 4 },
  { size: 16, cost: 3500, level: 6 },
  { size: 18, cost: 6000, level: 8 },
  // 30/12/2026, aprovado pelo Guilherme: de 2 em 2 até 30x30, como a Mini Fazenda.
  { size: 20, cost: 10000, level: 10 },
  { size: 22, cost: 16000, level: 12 },
  { size: 24, cost: 25000, level: 14 },
  { size: 26, cost: 40000, level: 16 },
  { size: 28, cost: 60000, level: 18 },
  { size: 30, cost: 90000, level: 20 },
];
export const PLOW_COST = 5;
export const PLOW_XP = 1;
export const START_COINS = 200;
export const START_CASH = 5;
export const BOOST_CASH_COST = 1;
/**
 * Adubar e reviver custam 1 Nota Verde a cada tantas horas de planta (mínimo BOOST_CASH_COST).
 * Era 8 quando a Melancia levava 48h; com a escada de 29/12/2026 (Melancia 24h) passou a 4,
 * para a Melancia continuar custando 6 e as plantações de minutos custarem 1.
 */
export const CASH_HOURS_PER_NOTE = 4;
export const BARN_BONUS = 0.1;
/**
 * Zerar todos os sítios: ligado em 1 em 01/01/2027, quando o Guilherme pediu "Zerar todas". Toda
 * fazenda salva sem esse `era` vira uma fazenda nova ao abrir (o save antigo fica nas cópias de
 * segurança do aparelho como "recomecar"; os da conta estão em sitio-teste/ nos arquivos do
 * projeto). Para zerar de novo depois, basta subir o número.
 */
export const RESET_ERA = 1;

/**
 * Proteção contra murchar (pedido do Guilherme, 31/12/2026), paga com Notas Verdes: enquanto
 * vale, nenhuma planta pronta murcha, e a contagem para murchar recomeça quando ela acaba.
 * Mais horas saem mais baratas por hora, e o preço fica abaixo de reviver uma Melancia (6).
 */
export const PROTECTIONS = [
  { hours: 24, cash: 3 },
  { hours: 36, cash: 4 },
  { hours: 48, cash: 5 },
] as const;
/** Aceleradores: adiantam de uma vez tudo o que está crescendo (plantações) ou produzindo (animais). */
export const SPEEDUPS = {
  plantas: { hours: 6, cash: 4 },
  animais: { hours: 12, cash: 4 },
} as const;
export type SpeedupKind = keyof typeof SPEEDUPS;

/** Abrigos: o Galinheiro guarda aves e o Estábulo guarda cavalos. */
export interface ShelterDef {
  slots: number;
  accepts: StructureId[];
  /** Com bichos dentro, o abrigo fica pronto a cada este tempo. */
  everyMs: number;
}
export const SHELTERS: Partial<Record<StructureId, ShelterDef>> = {
  galinheiro: {
    slots: 6,
    accepts: ["galinha", "galinha_marrom", "galinha_dourada", "pato", "ganso", "peru", "avestruz"],
    everyMs: 8 * 3_600_000,
  },
  estabulo: {
    slots: 4,
    accepts: ["cavalo", "cavalo_pintado", "cavalo_branco", "cavalo_preto", "potrinho"],
    everyMs: 12 * 3_600_000,
  },
};

/** Ovo Misterioso do Galinheiro: sorteado a cada coleta com aves dentro. */
export type EggTier = "bronze" | "prata" | "ouro" | "platina";
export const EGGS: {
  tier: EggTier;
  name: string;
  chance: number;
  coins: number;
  xp: number;
  cash: number;
}[] = [
  { tier: "platina", name: "Ovo de Platina", chance: 0.03, coins: 500, xp: 0, cash: 2 },
  { tier: "ouro", name: "Ovo de Ouro", chance: 0.12, coins: 300, xp: 30, cash: 0 },
  { tier: "prata", name: "Ovo de Prata", chance: 0.3, coins: 120, xp: 15, cash: 0 },
  { tier: "bronze", name: "Ovo de Bronze", chance: 0.55, coins: 50, xp: 0, cash: 0 },
];
/** Chance de nascer um Potrinho a cada coleta do Estábulo com cavalos dentro. */
export const FOAL_CHANCE = 0.15;

/** Visita ao vizinho, o Fazendeiro Zé: ajudas que recarregam com o tempo. */
export const HELPS_MAX = 5;
/** Cada ajuda volta em 1 hora (era 30 segundos, e virava a maior fonte de moedas). */
export const HELP_EVERY_MS = 3_600_000;
export const HELP_COINS = 15;
export const HELP_XP = 5;
/** Bônus ao completar as 5 ajudas de uma rodada. */
export const HELP_BONUS = { coins: 60, xp: 20, cash: 1 };

export interface NeighborPiece {
  id: string;
  kind: "plot" | StructureId;
  col: number;
  row: number;
  crop?: CropId;
  /** Quanto a plantação já cresceu (0 a 1), para a fazenda dele estar sempre bonita. */
  grown?: number;
  flip?: boolean;
}

/** Fazenda pronta do Zé: plantações e animais para ajudar, e o resto para enfeitar. */
export const NEIGHBOR_FARM: NeighborPiece[] = [
  ...(
    [
      ["trigo", 0.7],
      ["trigo", 0.4],
      ["milho", 0.6],
      ["morango", 0.75],
      ["morango", 0.3],
      ["milho", 0.25],
      ["cenoura", 0.6],
      ["tomate", 0.45],
      ["trigo", 0.8],
    ] as const
  ).map(([crop, grown], i) => ({
    id: `ze-p${i}`,
    kind: "plot" as const,
    col: 2 + (i % 3),
    row: 2 + Math.floor(i / 3),
    crop,
    grown,
  })),
  { id: "ze-vaca", kind: "vaca", col: 7, row: 2 },
  { id: "ze-galinha", kind: "galinha", col: 8, row: 3 },
  { id: "ze-ovelha", kind: "ovelha", col: 9, row: 2 },
  { id: "ze-porco", kind: "porco", col: 7, row: 4 },
  { id: "ze-cavalo", kind: "cavalo", col: 9, row: 4, flip: true },
  { id: "ze-pato", kind: "pato", col: 6, row: 3 },
  { id: "ze-laranjeira", kind: "laranjeira", col: 1, row: 7 },
  { id: "ze-mangueira", kind: "mangueira", col: 2, row: 9 },
  { id: "ze-casa", kind: "casa", col: 7, row: 6 },
  { id: "ze-celeiro", kind: "celeiro", col: 3, row: 7 },
  { id: "ze-poco", kind: "poco", col: 6, row: 10 },
  { id: "ze-espantalho", kind: "espantalho", col: 5, row: 3 },
  { id: "ze-moinho", kind: "moinho", col: 9, row: 9 },
  { id: "ze-feno", kind: "feno", col: 10, row: 6 },
  { id: "ze-rosas", kind: "rosas", col: 6, row: 7 },
  { id: "ze-margaridas", kind: "margaridas", col: 6, row: 8 },
  ...[0, 1, 2, 3, 4].map((i) => ({
    id: `ze-cerca${i}`,
    kind: "cerca_branca" as const,
    col: 6 + i,
    row: 0,
  })),
];

/** Combustível das máquinas 2x2: cada uso gasta 1 e ele volta sozinho com o tempo. */
export const FUEL_MAX = 20;
/** Cada nível acima do 1 aumenta o tanque em 2. */
export const fuelMax = (level: number) => FUEL_MAX + 2 * Math.max(0, level - 1);
export const FUEL_EVERY_MS = 6_000;

/**
 * Pescaria (31/12/2026): no laguinho do fundo do cenário, onde antes ficavam o celeiro, a casa e o
 * moinho pintados. Jogo de tempo e mão, sem sorteio pago. Cada lançada gasta combustível, o que
 * segura a pescaria em cerca de 1 lançada a cada 30 segundos.
 */
export const FISH_FUEL = 5;
/** Primeira vez que um peixe entra no álbum. */
export const FISH_FIRST_XP = 10;
export type FishId = "lambari" | "tilapia" | "tucunare" | "bagre" | "traira" | "pintado";
/** Fundura onde o peixe nada: 1 raso, 2 meio, 3 fundo (o maior). */
export type FishTier = 1 | 2 | 3;
export interface FishDef {
  id: FishId;
  name: string;
  tier: FishTier;
  night: boolean;
  coins: number;
  xp: number;
}
const fish = (id: FishId, name: string, tier: FishTier, night: boolean): FishDef => ({
  id,
  name,
  tier,
  night,
  coins: [2, 5, 10][tier - 1]!,
  xp: [0, 1, 2][tier - 1]!,
});
/** De dia saem os três primeiros; das 18h às 6h, os peixes da noite. */
export const FISHES: Record<FishId, FishDef> = {
  lambari: fish("lambari", "Lambari", 1, false),
  tilapia: fish("tilapia", "Tilápia", 2, false),
  tucunare: fish("tucunare", "Tucunaré", 3, false),
  bagre: fish("bagre", "Bagre", 1, true),
  traira: fish("traira", "Traíra", 2, true),
  pintado: fish("pintado", "Pintado", 3, true),
};
export const FISH_ORDER: FishId[] = [
  "lambari",
  "tilapia",
  "tucunare",
  "bagre",
  "traira",
  "pintado",
];
/** Noite no relógio do aparelho: das 18h às 6h. */
export const isFishNight = (hour: number) => hour >= 18 || hour < 6;
/** O peixe de cada fundura (1 raso, 2 meio, 3 fundo), pelo período do dia. */
export function fishOf(tier: FishTier, night: boolean): FishId {
  return FISH_ORDER.find((id) => FISHES[id].tier === tier && FISHES[id].night === night)!;
}

/**
 * Pescaria de lado (01/01/2027, pedido do Guilherme com um jogo de referência): o anzol sobe e
 * desce sozinho e o jogador toca quando ele passa num peixe. Cada lançada dá FISH_TRIES chances.
 * As iscas da barra de baixo são compradas na hora da lançada e valem só para ela; nada é
 * sorteado: cada uma faz sempre a mesma coisa.
 */
export const FISH_TRIES = 3;
export type BaitId = "minhoca" | "anzol" | "ceva";
export interface BaitDef {
  id: BaitId;
  name: string;
  desc: string;
  coins: number;
  cash: number;
}
export const BAITS: Record<BaitId, BaitDef> = {
  minhoca: {
    id: "minhoca",
    name: "Minhoca",
    desc: "Os peixes nadam mais devagar nesta lançada.",
    coins: 2,
    cash: 0,
  },
  anzol: {
    id: "anzol",
    name: "Anzol extra",
    desc: "Mais 2 chances de fisgar nesta lançada.",
    coins: 3,
    cash: 0,
  },
  ceva: {
    id: "ceva",
    name: "Ceva",
    desc: "Mais 3 peixões no fundo nesta lançada.",
    coins: 0,
    cash: 1,
  },
};
export const BAIT_ORDER: BaitId[] = ["minhoca", "anzol", "ceva"];
/** Com minhoca, cada peixe leva este tanto a mais de tempo para cruzar o lago. */
export const BAIT_SLOW = 1.6;
export const baitCost = (baits: readonly BaitId[]) => ({
  coins: baits.reduce((n, b) => n + BAITS[b].coins, 0),
  cash: baits.reduce((n, b) => n + BAITS[b].cash, 0),
});
export const fishTries = (baits: readonly BaitId[]) =>
  FISH_TRIES + (baits.includes("anzol") ? 2 : 0);

export type MachineId = "trator" | "semeadeira" | "colheitadeira";
export interface MachineDef {
  id: MachineId;
  name: string;
  level: number;
  /** O que faz nos 4 canteiros. */
  action: string;
}
export const MACHINES: Record<MachineId, MachineDef> = {
  trator: { id: "trator", name: "Trator", level: 2, action: "ara" },
  semeadeira: { id: "semeadeira", name: "Semeadeira", level: 3, action: "planta" },
  colheitadeira: { id: "colheitadeira", name: "Colheitadeira", level: 4, action: "colhe" },
};
export const MACHINE_ORDER: MachineId[] = ["trator", "semeadeira", "colheitadeira"];

/** Regar uma planta que está crescendo adianta parte do tempo (uma vez por plantio). */
export const WATER_SPEEDUP = 0.25;
/** Com uma Caixa-d'água no sítio, o regador adianta mais. */
export const WATER_SPEEDUP_TANK = 0.35;
export const WATER_XP = 1;
/** Regra clássica (guia do Guilherme, 28/12/2026): pronta, a planta murcha depois do mesmo tempo que levou para crescer. */
export const WITHER_FACTOR = 1;
export const witherAfterMs = (growMs: number) => growMs * WITHER_FACTOR;

/** Tempo para emendar a próxima colheita e manter a sequência. */
export const COMBO_WINDOW_MS = 2_500;
/** A sequência rende +1% por colheita emendada, até +10% (antes era +5% até +50%). */
export const COMBO_STEP = 0.01;
export const COMBO_MAX_BONUS = 0.1;
/** Chance de uma colheita sair dourada (rende o triplo de moedas). */
export const GOLDEN_CHANCE = 0.04;
export const GOLDEN_MULTIPLIER = 3;

export type CropId =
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
export type StructureId = BaseStructureId | TreeId | AnimalId | BuildingId | DecorId;

// Itens novos (folhas de arte de 27/12/2026), com preços, tempos e níveis do catálogo do Guilherme.
export type TreeId =
  | "laranjeira"
  | "limoeiro"
  | "bananeira"
  | "cerejeira"
  | "coqueiro"
  | "mangueira"
  | "pessegueiro"
  | "abacateiro"
  | "macieira"
  | "jabuticabeira";
export type AnimalId =
  | "galinha"
  | "coelho"
  | "pato"
  | "ovelha"
  | "cabra"
  | "cachorro"
  | "gato"
  | "porco"
  | "peru"
  | "colmeia"
  | "cavalo"
  | "galinha_marrom"
  | "coelho_marrom"
  | "ganso"
  | "galinha_dourada"
  | "ovelha_negra"
  | "porco_preto"
  | "vaca_marrom"
  | "avestruz"
  | "potrinho"
  | "cavalo_pintado"
  | "cavalo_branco"
  | "cavalo_preto"
  | "pavao"
  | "bufalo"
  | "lhama";
export type BuildingId =
  | "poco"
  | "casinha_cachorro"
  | "barraca_feira"
  | "caixa_dagua"
  | "silo"
  | "casa"
  | "estabulo"
  | "trator"
  | "semeadeira"
  | "colheitadeira"
  | "estufa"
  | HouseId;
/** Casas dos bichos (28/12/2026): cada animal só entra no sítio se tiver vaga na casa dele. */
export type HouseId = "coelheira" | "casa_gato" | "aprisco" | "chiqueiro" | "curral";
export type DecorId =
  | "cerca_branca"
  | "porteira"
  | "cerca_canto"
  | "piso_pedra"
  | "caminho_terra"
  | "lagoa"
  | "ponte"
  | "feno"
  | "carrinho_mao"
  | "piquenique"
  | "margaridas"
  | "rosas"
  | "cerejeira_flor";

export type ShopSection = "arvores" | "animais" | "construcoes" | "decoracoes";

export interface CropDef {
  id: CropId;
  name: string;
  growMs: number;
  cost: number;
  coins: number;
  xp: number;
  level: number;
}

const HOUR = 3_600_000;

const MIN = 60_000;

/**
 * Escada de plantações (29/12/2026, pedido do Guilherme): as do começo levam de 20 a 30 minutos
 * e cada nível novo traz uma mais demorada, que paga mais moedas e XP por colheita. Por hora, as
 * curtas rendem mais (para quem está jogando) e as longas menos (para quem fica fora mais tempo,
 * já que a planta murcha depois do mesmo tempo que levou para crescer). Contando o XP de arar, o
 * Espinafre dá 24 XP por hora de canteiro, menos que Trigo (27), Morango (30) e Milho (26).
 */
export const CROPS: Record<CropId, CropDef> = {
  // Semente rápida do começo (28/12/2026): rende pouco, mas murcha em 5 minutos se não colher.
  espinafre: {
    id: "espinafre",
    name: "Espinafre",
    growMs: 5 * MIN,
    cost: 5,
    coins: 14,
    // Era 2: com 5 minutos, ela virava o jeito mais rápido de subir de nível o jogo todo.
    xp: 1,
    level: 1,
  },
  trigo: { id: "trigo", name: "Trigo", growMs: 20 * MIN, cost: 10, coins: 35, xp: 8, level: 1 },
  morango: {
    id: "morango",
    name: "Morango",
    growMs: 30 * MIN,
    cost: 20,
    coins: 55,
    xp: 14,
    level: 2,
  },
  milho: { id: "milho", name: "Milho", growMs: 1 * HOUR, cost: 35, coins: 95, xp: 25, level: 3 },
  cenoura: {
    id: "cenoura",
    name: "Cenoura",
    growMs: 2 * HOUR,
    cost: 50,
    coins: 150,
    xp: 42,
    level: 4,
  },
  tomate: {
    id: "tomate",
    name: "Tomate",
    growMs: 4 * HOUR,
    cost: 80,
    coins: 240,
    xp: 70,
    level: 5,
  },
  abobora: {
    id: "abobora",
    name: "Abóbora",
    growMs: 8 * HOUR,
    cost: 120,
    coins: 380,
    xp: 110,
    level: 7,
  },
  girassol: {
    id: "girassol",
    name: "Girassol",
    growMs: 12 * HOUR,
    cost: 180,
    coins: 520,
    xp: 150,
    level: 9,
  },
  melancia: {
    id: "melancia",
    name: "Melancia",
    growMs: 24 * HOUR,
    cost: 300,
    coins: 860,
    xp: 240,
    level: 11,
  },
  // Plantas novas (30/12/2026): ideias do catálogo da Mini Fazenda que o Guilherme colou,
  // encaixadas nos tempos que faltavam na escada de 29/12 (que ficou igual). Lucro e XP por
  // colheita sobem com o tempo; por hora, caem, como nas outras.
  alface: { id: "alface", name: "Alface", growMs: 10 * MIN, cost: 8, coins: 22, xp: 3, level: 1 },
  trevo_da_sorte: {
    id: "trevo_da_sorte",
    name: "Trevo da Sorte",
    growMs: 45 * MIN,
    cost: 28,
    coins: 75,
    xp: 20,
    level: 3,
  },
  margarida: {
    id: "margarida",
    name: "Margarida",
    growMs: 90 * MIN,
    cost: 42,
    coins: 125,
    xp: 34,
    level: 4,
  },
  berinjela: {
    id: "berinjela",
    name: "Berinjela",
    growMs: 3 * HOUR,
    cost: 65,
    coins: 200,
    xp: 57,
    level: 5,
  },
  pimenta: {
    id: "pimenta",
    name: "Pimenta",
    growMs: 6 * HOUR,
    cost: 100,
    coins: 315,
    xp: 92,
    level: 6,
  },
  batata: {
    id: "batata",
    name: "Batata",
    growMs: 10 * HOUR,
    cost: 150,
    coins: 455,
    xp: 131,
    level: 8,
  },
  cebola: {
    id: "cebola",
    name: "Cebola",
    growMs: 16 * HOUR,
    cost: 220,
    coins: 640,
    xp: 185,
    level: 10,
  },
  rosa_vermelha: {
    id: "rosa_vermelha",
    name: "Rosa Vermelha",
    growMs: 20 * HOUR,
    cost: 260,
    coins: 755,
    xp: 215,
    level: 10,
  },
  repolho: {
    id: "repolho",
    name: "Repolho",
    growMs: 30 * HOUR,
    cost: 360,
    coins: 995,
    xp: 275,
    level: 12,
  },
  tulipa: {
    id: "tulipa",
    name: "Tulipa",
    growMs: 36 * HOUR,
    cost: 420,
    coins: 1125,
    xp: 309,
    level: 13,
  },
  abacaxi: {
    id: "abacaxi",
    name: "Abacaxi",
    growMs: 48 * HOUR,
    cost: 520,
    coins: 1340,
    xp: 364,
    level: 14,
  },
  lirio: {
    id: "lirio",
    name: "Lírio",
    growMs: 60 * HOUR,
    cost: 620,
    coins: 1555,
    xp: 413,
    level: 15,
  },
  uva: { id: "uva", name: "Uva", growMs: 72 * HOUR, cost: 720, coins: 1735, xp: 453, level: 16 },
  orquidea: {
    id: "orquidea",
    name: "Orquídea",
    growMs: 96 * HOUR,
    cost: 900,
    coins: 2055,
    xp: 518,
    level: 18,
  },
};
export const CROP_ORDER: CropId[] = [
  "espinafre",
  "alface",
  "trigo",
  "morango",
  "trevo_da_sorte",
  "milho",
  "margarida",
  "cenoura",
  "berinjela",
  "tomate",
  "pimenta",
  "abobora",
  "batata",
  "girassol",
  "cebola",
  "rosa_vermelha",
  "melancia",
  "repolho",
  "tulipa",
  "abacaxi",
  "lirio",
  "uva",
  "orquidea",
];

/** Estrelas de maestria: colheitas acumuladas de uma mesma cultura. */
export const MASTERY_GOALS = [25, 100, 300];
export const MASTERY_BONUS = 0.05;

export function masteryStars(harvested: number): number {
  return MASTERY_GOALS.filter((goal) => harvested >= goal).length;
}

export interface ProduceDef {
  everyMs: number;
  coins: number;
  xp: number;
  label: string;
  readyAsset: AssetKey;
}

export interface StructureDef {
  id: StructureId;
  name: string;
  description: string;
  cost: number;
  level: number;
  w: number;
  h: number;
  /** Tipo do item para as regras do jogo (bichos contam como "animais"). */
  tab: ShopSection;
  /** Aba da loja, quando não é a do tipo: o Galinheiro e a Colmeia contam como bichos, mas ficam em Construções. */
  shop?: ShopSection;
  asset: AssetKey;
  produce?: ProduceDef;
  /** Item do visual antigo: some da loja, e o que estiver salvo vira o equivalente novo. */
  hidden?: boolean;
}

/** Itens do visual antigo sem arte nova e o que viram ao abrir a fazenda. */
export const LEGACY_KIND: Partial<Record<StructureId, StructureId>> = {
  arvore: "laranjeira",
  pinheiro: "cerejeira_flor",
  cogumelos: "rosas",
};

type BaseStructureId =
  | "cerca"
  | "arvore"
  | "galinheiro"
  | "celeiro"
  | "flores"
  | "pinheiro"
  | "cogumelos"
  | "vaca"
  | "moinho"
  | "espantalho";

const BASE_STRUCTURES: Record<BaseStructureId, StructureDef> = {
  cerca: {
    id: "cerca",
    name: "Cerca de Madeira",
    description: "Delimita a fazenda. Gire para mudar a direção.",
    cost: 30,
    level: 1,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "cerca",
  },
  flores: {
    id: "flores",
    name: "Canteiro de Flores",
    description: "Um toque de cor no terreno.",
    cost: 20,
    level: 1,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "flores",
  },
  cogumelos: {
    id: "cogumelos",
    name: "Cogumelos do Bosque",
    description: "Enfeite para os cantinhos.",
    cost: 45,
    level: 2,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "cogumelos",
  },
  pinheiro: {
    id: "pinheiro",
    name: "Pinheirinho",
    description: "Árvore decorativa, sempre verde.",
    cost: 90,
    level: 3,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "pinheiro",
  },
  celeiro: {
    id: "celeiro",
    name: "Celeiro Vermelho",
    description:
      "Ocupa 3x3. O centro do sítio: nenhuma construção passa do nível dele. Colheitas rendem +10% de moedas. Só 1 por sítio.",
    cost: 1200,
    level: 1,
    w: 3,
    h: 3,
    tab: "construcoes",
    asset: "celeiro",
  },
  arvore: {
    id: "arvore",
    name: "Árvore Frutífera",
    description: "Dá frutos a cada 1m 30s.",
    cost: 150,
    level: 2,
    w: 1,
    h: 1,
    tab: "arvores",
    asset: "arvore",
    produce: { everyMs: 90_000, coins: 30, xp: 6, label: "Frutos", readyAsset: "arvore_frutos" },
  },
  galinheiro: {
    id: "galinheiro",
    name: "Galinheiro",
    description: "Ocupa 2x2. Dá ovos a cada 2 minutos.",
    cost: 450,
    level: 1,
    w: 2,
    h: 2,
    tab: "animais",
    shop: "construcoes",
    asset: "galinheiro",
    produce: { everyMs: 120_000, coins: 70, xp: 12, label: "Ovos", readyAsset: "galinheiro_ovos" },
  },
  vaca: {
    id: "vaca",
    name: "Vaca Mimosa",
    description: "Dá leite a cada 3 dias.",
    cost: 1000,
    level: 5,
    w: 1,
    h: 1,
    tab: "animais",
    asset: "vaca",
    produce: { everyMs: 180_000, coins: 110, xp: 18, label: "Leite", readyAsset: "vaca_leite" },
  },
  moinho: {
    id: "moinho",
    name: "Moinho de Vento",
    description: "Ocupa 2x2. Mói farinha a cada 5 minutos.",
    cost: 2500,
    level: 8,
    w: 2,
    h: 2,
    tab: "construcoes",
    asset: "moinho",
    produce: {
      everyMs: 300_000,
      coins: 300,
      xp: 45,
      label: "Farinha",
      readyAsset: "moinho_farinha",
    },
  },
  espantalho: {
    id: "espantalho",
    name: "Espantalho da Sorte",
    description: "Dobra a chance de colheita dourada.",
    cost: 600,
    level: 5,
    w: 1,
    h: 1,
    tab: "decoracoes",
    asset: "espantalho",
  },
};
const sec = (s: number) => s * 1000;

function tree(
  id: TreeId,
  name: string,
  fruit: string,
  cost: number,
  level: number,
  coins: number,
  xp: number,
  every: number,
): StructureDef {
  return {
    id,
    name,
    description: `Dá ${fruit.toLowerCase()} a cada ${formatTime(sec(every))}.`,
    cost,
    level,
    w: 1,
    h: 1,
    tab: "arvores",
    asset: id,
    produce: { everyMs: sec(every), coins, xp, label: fruit, readyAsset: id },
  };
}

function animal(
  id: AnimalId,
  name: string,
  label: string,
  cost: number,
  level: number,
  coins: number,
  xp: number,
  every: number,
): StructureDef {
  return {
    id,
    name,
    description: `${label} a cada ${formatTime(sec(every))}.`,
    cost,
    level,
    w: 1,
    h: 1,
    tab: "animais",
    asset: id,
    produce: { everyMs: sec(every), coins, xp, label, readyAsset: id },
  };
}

/** Construção que produz algo para coletar, como os animais, mas em ciclos mais longos. */
function building(
  id: BuildingId,
  name: string,
  verb: string,
  label: string,
  cost: number,
  level: number,
  coins: number,
  xp: number,
  every: number,
  size = 1,
): StructureDef {
  return {
    id,
    name,
    description: `${verb} ${label.toLowerCase()} a cada ${formatTime(sec(every))}.`,
    cost,
    level,
    w: size,
    h: size,
    tab: "construcoes",
    asset: id,
    produce: { everyMs: sec(every), coins, xp, label, readyAsset: id },
  };
}

function house(
  id: HouseId,
  name: string,
  description: string,
  cost: number,
  level: number,
  size: number,
): StructureDef {
  return { id, name, description, cost, level, w: size, h: size, tab: "construcoes", asset: id };
}

function thing(
  id: DecorId,
  tab: "decoracoes",
  name: string,
  description: string,
  cost: number,
  level: number,
  size = 1,
): StructureDef {
  return { id, name, description, cost, level, w: size, h: size, tab, asset: id };
}

const NEW_STRUCTURES: StructureDef[] = [
  tree("laranjeira", "Laranjeira", "Laranjas", 220, 2, 55, 12, 55),
  tree("limoeiro", "Limoeiro", "Limões", 260, 2, 65, 14, 60),
  tree("bananeira", "Bananeira", "Bananas", 320, 3, 80, 18, 70),
  tree("cerejeira", "Cerejeira", "Cerejas", 400, 4, 100, 22, 85),
  tree("coqueiro", "Coqueiro", "Cocos", 450, 4, 110, 24, 90),
  tree("mangueira", "Mangueira", "Mangas", 500, 5, 125, 26, 95),
  tree("pessegueiro", "Pessegueiro", "Pêssegos", 550, 5, 140, 28, 100),
  tree("abacateiro", "Abacateiro", "Abacates", 600, 6, 150, 30, 110),
  // Árvores novas (30/12/2026) do catálogo da Mini Fazenda que o Guilherme colou. A
  // Jabuticabeira é paga em Notas Verdes (CASH_PRICE) e por isso tem as moedas fixas em TREE_COINS.
  tree("macieira", "Macieira", "Maçãs", 180, 1, 45, 10, 48),
  tree("jabuticabeira", "Jabuticabeira", "Jabuticabas", 0, 10, 450, 50, 48),

  animal("galinha", "Galinha Branca", "Ovos", 100, 1, 25, 6, 30),
  animal("galinha_marrom", "Galinha Marrom", "Ovos", 130, 1, 35, 8, 35),
  animal("coelho", "Coelho Branco", "Filhotes", 140, 1, 35, 8, 35),
  animal("pato", "Pato", "Ovos", 160, 1, 40, 10, 40),
  animal("coelho_marrom", "Coelho Marrom", "Filhotes", 170, 2, 45, 10, 40),
  animal("ovelha", "Ovelha Branca", "Novelos de lã", 220, 2, 55, 12, 45),
  animal("ganso", "Ganso Branco", "Ovos de ouro", 1200, 5, 840, 100, 72 * 3600),
  animal("cabra", "Cabra", "Queijos", 260, 2, 65, 14, 50),
  animal("cachorro", "Cachorro", "Ossos achados", 300, 2, 75, 15, 50),
  animal("gato", "Gato Laranja", "Ronrons", 300, 2, 75, 15, 50),
  animal("porco", "Porco Rosa", "Petiscos", 350, 3, 90, 18, 60),
  animal("galinha_dourada", "Galinha Dourada", "Ovos dourados", 380, 3, 95, 20, 55),
  animal("peru", "Peru", "Ovos", 400, 3, 100, 20, 65),
  animal("ovelha_negra", "Ovelha Negra", "Novelos de lã", 420, 3, 105, 22, 60),
  { ...animal("colmeia", "Colmeia", "Potes de mel", 450, 3, 115, 22, 70), shop: "construcoes" },
  animal("porco_preto", "Porco Preto", "Petiscos", 480, 3, 120, 24, 65),
  animal("vaca_marrom", "Vaca Marrom", "Baldes de leite", 600, 4, 155, 30, 80),
  animal("avestruz", "Avestruz", "Ovos gigantes", 0, 4, 600, 70, 72 * 3600),
  animal("potrinho", "Potrinho", "Passeios", 750, 4, 190, 35, 85),
  animal("cavalo", "Cavalo Marrom", "Passeios", 800, 4, 200, 35, 90),
  animal("cavalo_pintado", "Cavalo Pintado", "Passeios", 950, 5, 240, 42, 95),
  animal("cavalo_branco", "Cavalo Branco", "Passeios", 1100, 5, 280, 48, 100),
  animal("cavalo_preto", "Garanhão Negro", "Passeios", 1350, 6, 340, 55, 110),
  animal("pavao", "Pavão", "Penas", 0, 4, 650, 75, 72 * 3600),
  animal("lhama", "Lhama", "Lã fina", 0, 5, 680, 80, 72 * 3600),
  animal("bufalo", "Búfalo", "Leite", 0, 6, 700, 85, 72 * 3600),

  building(
    "casinha_cachorro",
    "Casinha do Cachorro",
    "O cachorro acha ossinhos",
    "Ossinhos",
    120,
    1,
    30,
    6,
    45,
  ),
  building("poco", "Poço", "Tira água fresquinha", "Baldes d'água", 200, 1, 50, 10, 60),
  building(
    "barraca_feira",
    "Barraca de Feira",
    "Vende na porteira",
    "Trocados da feira",
    350,
    2,
    90,
    18,
    75,
  ),
  building(
    "caixa_dagua",
    "Caixa-d'água",
    "Faz o regador adiantar mais as plantas e enche",
    "Galões d'água",
    400,
    2,
    100,
    20,
    80,
  ),
  building("silo", "Silo", "Enche", "Sacos de ração", 750, 3, 190, 36, 120),
  building("estabulo", "Estábulo", "Ocupa 2x2. Junta", "Fardos de feno", 900, 4, 225, 42, 130, 2),
  building("casa", "Casa do Sítio", "Ocupa 3x3. A vovó assa", "Bolos", 1000, 3, 250, 45, 140, 3),
  building("trator", "Trator", "Faz", "Fretes", 1500, 5, 375, 65, 180),
  building("semeadeira", "Semeadeira", "Separa", "Sacos de semente", 1700, 5, 425, 75, 200),
  building(
    "colheitadeira",
    "Colheitadeira",
    "Ocupa 2x2. Enche",
    "Sacos de grãos",
    2000,
    6,
    500,
    85,
    240,
    2,
  ),
  // Estufa do Cruzamento (30/12/2026): sem produção própria; cruza plantas (ver cross.ts).
  {
    id: "estufa",
    name: "Estufa do Cruzamento",
    description:
      "Ocupa 2x2. Cruza duas plantas que você já colheu e cria plantas híbridas, que rendem mais. Só 1 por sítio.",
    cost: 1200,
    level: 4,
    w: 2,
    h: 2,
    tab: "construcoes",
    asset: "estufa",
  },
  house("coelheira", "Coelheira", "Casa dos coelhos.", 150, 1, 1),
  house("casa_gato", "Casa do Gato", "Casinha para o gato.", 200, 2, 1),
  house("aprisco", "Aprisco", "Ocupa 2x2. Casa das ovelhas e da cabra.", 350, 2, 2),
  house("chiqueiro", "Chiqueiro", "Ocupa 2x2. Casa dos porcos.", 400, 3, 2),
  house("curral", "Curral", "Ocupa 2x2. Casa das vacas.", 900, 4, 2),

  thing(
    "caminho_terra",
    "decoracoes",
    "Caminho de Terra",
    "Trilha batida entre os canteiros.",
    15,
    1,
  ),
  thing("piso_pedra", "decoracoes", "Piso de Pedra", "Calçamento de pedras.", 20, 1),
  thing("margaridas", "decoracoes", "Canteiro de Margaridas", "Flores brancas e alegres.", 25, 1),
  thing("cerca_canto", "decoracoes", "Canto de Cerca", "Fecha a cerca nas esquinas.", 30, 1),
  thing(
    "cerca_branca",
    "decoracoes",
    "Cerca Branca",
    "Cerquinha pintada de branco. Gire para mudar a direção.",
    35,
    1,
  ),
  thing("rosas", "decoracoes", "Roseiral", "Rosas vermelhas.", 35, 1),
  thing("porteira", "decoracoes", "Porteira", "A entrada da fazenda.", 60, 1),
  thing("carrinho_mao", "decoracoes", "Carrinho de Mão", "Cheio de legumes da horta.", 70, 1),
  thing("feno", "decoracoes", "Fardos de Feno", "Feno empilhado.", 90, 1),
  thing("piquenique", "decoracoes", "Mesa de Piquenique", "Para o lanche da tarde.", 120, 2),
  thing("ponte", "decoracoes", "Pontezinha", "Ponte de madeira sobre o riacho.", 200, 3),
  thing("lagoa", "decoracoes", "Lagoa", "Laguinho com taboas e vitórias-régias.", 280, 2),
  thing(
    "cerejeira_flor",
    "decoracoes",
    "Cerejeira em Flor",
    "Árvore florida, só para enfeitar.",
    300,
    3,
  ),
];
for (const id of Object.keys(LEGACY_KIND) as BaseStructureId[]) BASE_STRUCTURES[id].hidden = true;
// A cerca rústica agora contorna o terreno sozinha; os pedaços soltos saem da loja.
BASE_STRUCTURES.cerca.hidden = true;

/**
 * Animais de Produção (28/12/2026, especificação do Guilherme): ativos fixos com ciclos longos, de
 * 8h a 72h, contados por relógio real (o tempo corre com o navegador fechado). Na coleta, o jogador
 * recebe o Valor de Venda em moedas e o XP, e o ciclo recomeça do zero.
 */
export interface AnimalProduction {
  hours: number;
  /** Valor de Venda do produto, em moedas. */
  coins: number;
  xp: number;
  product: string;
  /** Ícone do produto pronto, que aparece parado acima do bicho. */
  icon: string;
}
const prod = (n: string) => `/sitio-arte/produtos/${n}.webp`;
const OVO = prod("ovo");
export const ANIMAL_PRODUCTION: Partial<Record<StructureId, AnimalProduction>> = {
  // Inicial: retorno diário
  galinha: { hours: 24, coins: 50, xp: 10, product: "Ovos", icon: OVO },
  galinha_marrom: { hours: 24, coins: 65, xp: 12, product: "Ovos", icon: OVO },
  coelho: { hours: 24, coins: 70, xp: 12, product: "Ovos de chocolate", icon: prod("chocolate") },
  pato: { hours: 24, coins: 80, xp: 14, product: "Penas e ovos", icon: OVO },
  coelho_marrom: {
    hours: 24,
    coins: 85,
    xp: 15,
    product: "Ovos de chocolate",
    icon: prod("chocolate"),
  },
  // Intermediário
  cachorro: { hours: 24, coins: 150, xp: 22, product: "Ossos achados", icon: prod("osso") },
  gato: { hours: 24, coins: 150, xp: 22, product: "Ratinhos caçados", icon: prod("ratinho") },
  porco: { hours: 24, coins: 175, xp: 26, product: "Trufas", icon: prod("trufa") },
  colmeia: { hours: 24, coins: 225, xp: 30, product: "Mel", icon: prod("mel") },
  porco_preto: { hours: 24, coins: 240, xp: 32, product: "Trufas", icon: prod("trufa") },
  ovelha: { hours: 48, coins: 140, xp: 24, product: "Lã", icon: prod("la") },
  cabra: { hours: 48, coins: 165, xp: 26, product: "Leite de cabra", icon: prod("leite") },
  galinha_dourada: {
    hours: 48,
    coins: 245,
    xp: 34,
    product: "Ovos dourados",
    icon: prod("ovo_ouro"),
  },
  peru: {
    hours: 48,
    coins: 260,
    xp: 36,
    product: "Penas coloridas",
    icon: prod("penas_coloridas"),
  },
  ovelha_negra: { hours: 48, coins: 270, xp: 38, product: "Lã", icon: prod("la") },
  // Avançado: 72h, a vaca dá o maior lucro por ciclo
  potrinho: { hours: 72, coins: 450, xp: 55, product: "Ferraduras", icon: prod("ferradura") },
  vaca_marrom: { hours: 72, coins: 480, xp: 60, product: "Leite", icon: prod("leite") },
  cavalo: { hours: 72, coins: 480, xp: 58, product: "Ferraduras", icon: prod("ferradura") },
  cavalo_pintado: { hours: 72, coins: 570, xp: 68, product: "Ferraduras", icon: prod("ferradura") },
  avestruz: { hours: 72, coins: 600, xp: 70, product: "Ovos gigantes", icon: prod("ovo_gigante") },
  pavao: { hours: 72, coins: 650, xp: 75, product: "Penas", icon: prod("penas") },
  lhama: { hours: 72, coins: 680, xp: 80, product: "Lã fina", icon: prod("la_fina") },
  bufalo: { hours: 72, coins: 700, xp: 85, product: "Leite", icon: prod("leite") },
  cavalo_branco: { hours: 72, coins: 660, xp: 78, product: "Ferraduras", icon: prod("ferradura") },
  vaca: { hours: 72, coins: 800, xp: 95, product: "Leite", icon: prod("leite") },
  cavalo_preto: { hours: 72, coins: 810, xp: 95, product: "Ferraduras", icon: prod("ferradura") },
  ganso: {
    hours: 72,
    coins: 840,
    xp: 100,
    product: "Ovos de ouro",
    icon: prod("ovo_ouro"),
  },
};
/** Preço em Notas Verdes (no lugar das moedas) dos bichos especiais. */
export const CASH_PRICE: Partial<Record<StructureId, number>> = {
  avestruz: 8,
  pavao: 10,
  lhama: 12,
  bufalo: 15,
  jabuticabeira: 10,
};
/** Abrigos e casas que produzem sozinhos seguem o mesmo relógio longo. */
const SHELTER_HOURS: Partial<Record<StructureId, number>> = { galinheiro: 8, estabulo: 12 };

/** Árvores frutíferas (guia de 28/12/2026): ciclos de 48h a 72h, sem murchar nem replantar. */
export const TREE_HOURS: Partial<Record<StructureId, number>> = {
  arvore: 48,
  laranjeira: 48,
  limoeiro: 48,
  cerejeira: 60,
  pessegueiro: 60,
  bananeira: 72,
  coqueiro: 72,
  mangueira: 72,
  abacateiro: 72,
  macieira: 48,
  jabuticabeira: 48,
};
/** Árvores pagas em Notas Verdes não têm preço em moedas: a colheita delas fica fixa aqui. */
export const TREE_COINS: Partial<Record<StructureId, number>> = { jabuticabeira: 450 };
/** Uma árvore se paga em 4 dias: cada colheita rende o preço x horas do ciclo / 96. */
export const TREE_PAYBACK_HOURS = 96;
/** Construções que produzem: uma coleta por dia (antes eram minutos), o Moinho a cada 8h. */
export const BUILDING_HOURS = 24;
const BUILDING_HOURS_OF: Partial<Record<StructureId, number>> = { moinho: 8 };

/** Cada coleta de construção rende 25% do preço de compra: ela se paga em 4 coletas. */
export const COLLECT_SHARE = 0.25;

export const STRUCTURES = Object.fromEntries(
  [...Object.values(BASE_STRUCTURES), ...NEW_STRUCTURES].map((def) => {
    const a = ANIMAL_PRODUCTION[def.id];
    if (a && def.produce) {
      const everyMs = a.hours * 3_600_000;
      return [
        def.id,
        {
          ...def,
          description: `${a.product} a cada ${formatTime(everyMs)}.`,
          produce: { ...def.produce, everyMs, coins: a.coins, xp: a.xp, label: a.product },
        },
      ];
    }
    if (!def.produce) return [def.id, def];
    const treeHours = TREE_HOURS[def.id];
    if (treeHours) {
      const everyMs = treeHours * 3_600_000;
      return [
        def.id,
        {
          ...def,
          description: `Dá ${def.produce.label.toLowerCase()} a cada ${formatTime(everyMs)}.`,
          produce: {
            ...def.produce,
            everyMs,
            coins: TREE_COINS[def.id] ?? Math.round((def.cost * treeHours) / TREE_PAYBACK_HOURS),
          },
        },
      ];
    }
    const hours = SHELTER_HOURS[def.id] ?? BUILDING_HOURS_OF[def.id] ?? BUILDING_HOURS;
    const everyMs = hours * 3_600_000;
    const verb = def.description.split(" a cada ")[0];
    return [
      def.id,
      {
        ...def,
        description: !def.description.includes(" a cada ")
          ? def.description
          : `${verb} a cada ${formatTime(everyMs)}.`,
        produce: { ...def.produce, coins: Math.round(def.cost * COLLECT_SHARE), everyMs },
      },
    ];
  }),
) as Record<StructureId, StructureDef>;

/** Ordem da loja e das estatísticas: por nível e depois por preço. */
export const STRUCTURE_ORDER: StructureId[] = (Object.keys(STRUCTURES) as StructureId[]).sort(
  (a, b) => STRUCTURES[a].level - STRUCTURES[b].level || STRUCTURES[a].cost - STRUCTURES[b].cost,
);

// XP total necessário para alcançar cada nível (índice 0 = nível 1).
/** Curva de XP atual: para passar do nível N para o N+1 são N x 100 de XP. */
export const XP_CURVE = 2;

/** XP total para chegar ao nível (nível 2: 100, nível 3: 300, nível 4: 600...). */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return (100 * (level - 1) * level) / 2;
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

// Curva antiga, só para converter fazendas salvas antes da revisão sem ninguém cair de nível.
const LEGACY_LEVEL_XP = [0, 40, 110, 230, 420, 700, 1100, 1650, 2400, 3400];
const LEGACY_EXTRA_STEP = 1500;
function legacyXpForLevel(level: number): number {
  if (level <= 1) return 0;
  const last = LEGACY_LEVEL_XP[LEGACY_LEVEL_XP.length - 1] ?? 0;
  if (level <= LEGACY_LEVEL_XP.length) return LEGACY_LEVEL_XP[level - 1] ?? last;
  return last + (level - LEGACY_LEVEL_XP.length) * LEGACY_EXTRA_STEP;
}

/** Leva o XP da curva antiga para a nova: mesmo nível e mesma parte do caminho até o próximo. */
export function convertLegacyXp(xp: number): number {
  let level = 1;
  while (xp >= legacyXpForLevel(level + 1)) level++;
  const base = legacyXpForLevel(level);
  const frac = (xp - base) / (legacyXpForLevel(level + 1) - base);
  return xpForLevel(level) + Math.floor(Math.min(0.999, Math.max(0, frac)) * level * 100);
}

export interface Stats {
  plowed: number;
  harvested: Record<CropId, number>;
  bought: Record<StructureId, number>;
  collected: number;
  golden: number;
  bestCombo: number;
  orders: number;
  watered: number;
  /** Ajudas dadas na fazenda do vizinho. */
  helped: number;
}

const TITLES: [number, string][] = [
  [1, "Novato da Roça"],
  [3, "Ajudante de Sítio"],
  [5, "Sitiante"],
  [7, "Fazendeiro de Mão Cheia"],
  [9, "Mestre da Colheita"],
  [12, "Barão do Milharal"],
  [16, "Lenda do Pé de Vento"],
];

export function titleForLevel(level: number): string {
  let title = "";
  for (const [min, name] of TITLES) if (level >= min) title = name;
  return title;
}

export interface DailyReward {
  coins: number;
  cash: number;
}
/** Presente diário em ciclo de 7 dias. Faltar um dia não zera a contagem. */
export const DAILY_REWARDS: DailyReward[] = [
  { coins: 50, cash: 0 },
  { coins: 100, cash: 0 },
  { coins: 0, cash: 2 },
  { coins: 200, cash: 0 },
  { coins: 300, cash: 0 },
  { coins: 0, cash: 3 },
  { coins: 500, cash: 5 },
];

export type NeighborId = "marta" | "tiao" | "bia" | "chico";
export const NEIGHBORS: { id: NeighborId; name: string; asset: AssetKey; line: string }[] = [
  { id: "marta", name: "Dona Marta", asset: "vizinho_marta", line: "É para o almoço de domingo!" },
  { id: "tiao", name: "Seu Tião", asset: "vizinho_tiao", line: "A feira abre cedinho." },
  { id: "bia", name: "Bia", asset: "vizinho_bia", line: "Vou fazer um piquenique!" },
  { id: "chico", name: "Chico", asset: "vizinho_chico", line: "A quermesse está chegando." },
];
export const VISIBLE_ORDERS = 3;

export interface MissionDef {
  id: string;
  title: string;
  goal: number;
  progress: (stats: Stats) => number;
  coins: number;
  xp: number;
  cash: number;
}

// As 3 primeiras são as missões iniciais; as seguintes aparecem conforme são resgatadas.
export const MISSIONS: MissionDef[] = [
  {
    id: "arar3",
    title: "Are 4 canteiros",
    goal: 4,
    progress: (s) => s.plowed,
    coins: 30,
    xp: 10,
    cash: 0,
  },
  {
    id: "trigo5",
    title: "Colha 3 Trigos",
    goal: 3,
    progress: (s) => s.harvested.trigo,
    coins: 60,
    xp: 20,
    cash: 0,
  },
  {
    id: "animal1",
    title: "Compre 1 animal",
    goal: 1,
    progress: (s) =>
      Object.entries(s.bought).reduce(
        (sum, [id, n]) => sum + (STRUCTURES[id as StructureId]?.tab === "animais" ? n : 0),
        0,
      ),
    coins: 60,
    xp: 15,
    cash: 0,
  },
  {
    id: "cerca1",
    title: "Compre 1 decoração",
    goal: 1,
    progress: (s) =>
      Object.entries(s.bought).reduce(
        (sum, [id, n]) => sum + (STRUCTURES[id as StructureId]?.tab === "decoracoes" ? n : 0),
        0,
      ),
    coins: 40,
    xp: 5,
    cash: 1,
  },
  {
    id: "morango3",
    title: "Colha 3 Morangos",
    goal: 3,
    progress: (s) => s.harvested.morango,
    coins: 80,
    xp: 25,
    cash: 0,
  },
  {
    id: "combo5",
    title: "Colha 5 em sequência",
    goal: 5,
    progress: (s) => s.bestCombo,
    coins: 80,
    xp: 20,
    cash: 1,
  },
  {
    id: "pedido1",
    title: "Entregue 1 pedido",
    goal: 1,
    progress: (s) => s.orders,
    coins: 80,
    xp: 20,
    cash: 0,
  },
  {
    id: "ze5",
    title: "Ajude o Fazendeiro Zé 5 vezes",
    goal: 5,
    progress: (s) => s.helped,
    coins: 100,
    xp: 25,
    cash: 1,
  },
  {
    id: "regar10",
    title: "Regue 10 plantas",
    goal: 10,
    progress: (s) => s.watered,
    coins: 80,
    xp: 20,
    cash: 1,
  },
  {
    id: "arar10",
    title: "Are 10 canteiros",
    goal: 10,
    progress: (s) => s.plowed,
    coins: 100,
    xp: 30,
    cash: 0,
  },
  {
    id: "arvore1",
    title: "Plante 1 árvore frutífera",
    goal: 1,
    progress: (s) =>
      Object.entries(s.bought).reduce(
        (sum, [id, n]) => sum + (STRUCTURES[id as StructureId]?.tab === "arvores" ? n : 0),
        0,
      ),
    coins: 100,
    xp: 20,
    cash: 1,
  },
  {
    id: "milho5",
    title: "Colha 5 Milhos",
    goal: 5,
    progress: (s) => s.harvested.milho,
    coins: 250,
    xp: 60,
    cash: 0,
  },
  {
    id: "galinheiro1",
    title: "Construa 1 Galinheiro",
    goal: 1,
    progress: (s) => s.bought.galinheiro,
    coins: 300,
    xp: 50,
    cash: 2,
  },
  {
    id: "arar25",
    title: "Are 25 canteiros",
    goal: 25,
    progress: (s) => s.plowed,
    coins: 200,
    xp: 60,
    cash: 0,
  },
  {
    id: "coletar10",
    title: "Colete frutos ou ovos 10 vezes",
    goal: 10,
    progress: (s) => s.collected,
    coins: 300,
    xp: 80,
    cash: 1,
  },
  {
    id: "tomate5",
    title: "Colha 5 Tomates",
    goal: 5,
    progress: (s) => s.harvested.tomate,
    coins: 500,
    xp: 120,
    cash: 0,
  },
  {
    id: "enfeites5",
    title: "Compre 5 enfeites",
    goal: 5,
    progress: (s) =>
      Object.entries(s.bought).reduce(
        (sum, [id, n]) => sum + (STRUCTURES[id as StructureId]?.tab === "decoracoes" ? n : 0),
        0,
      ),
    coins: 200,
    xp: 60,
    cash: 1,
  },
  {
    id: "celeiro1",
    title: "Construa o Celeiro Vermelho",
    goal: 1,
    progress: (s) => s.bought.celeiro,
    coins: 600,
    xp: 150,
    cash: 2,
  },
  {
    id: "abobora5",
    title: "Colha 5 Abóboras",
    goal: 5,
    progress: (s) => s.harvested.abobora,
    coins: 1000,
    xp: 250,
    cash: 2,
  },
  {
    id: "trigo50",
    title: "Colha 50 Trigos",
    goal: 50,
    progress: (s) => s.harvested.trigo,
    coins: 400,
    xp: 150,
    cash: 1,
  },
  {
    id: "colheita100",
    title: "Faça 100 colheitas",
    goal: 100,
    progress: (s) => Object.values(s.harvested).reduce((a, b) => a + b, 0),
    coins: 1500,
    xp: 400,
    cash: 3,
  },
  {
    id: "vaca1",
    title: "Traga 1 Vaca Mimosa",
    goal: 1,
    progress: (s) => s.bought.vaca,
    coins: 400,
    xp: 100,
    cash: 1,
  },
  {
    id: "combo15",
    title: "Faça uma sequência de 15",
    goal: 15,
    progress: (s) => s.bestCombo,
    coins: 500,
    xp: 120,
    cash: 2,
  },
  {
    id: "dourada5",
    title: "Ache 5 colheitas douradas",
    goal: 5,
    progress: (s) => s.golden,
    coins: 800,
    xp: 200,
    cash: 2,
  },
  {
    id: "moinho1",
    title: "Construa o Moinho de Vento",
    goal: 1,
    progress: (s) => s.bought.moinho,
    coins: 1200,
    xp: 300,
    cash: 3,
  },
  {
    id: "pedidos20",
    title: "Entregue 20 pedidos",
    goal: 20,
    progress: (s) => s.orders,
    coins: 2000,
    xp: 500,
    cash: 4,
  },
  {
    id: "melancia10",
    title: "Colha 10 Melancias",
    goal: 10,
    progress: (s) => s.harvested.melancia,
    coins: 3000,
    xp: 700,
    cash: 5,
  },
];
export const VISIBLE_MISSIONS = 3;

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return m % 60 === 0 ? `${h}h` : `${h}h ${m % 60}m`;
  }
  if (m === 0) return `${s}s`;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}
