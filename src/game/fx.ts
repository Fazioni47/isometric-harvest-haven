import { STRUCTURES, type CropId, type ProduceDef, type StructureId } from "./data";

/**
 * Funções dos itens (aprovadas em 28/12/2026): cada construção, veículo e enfeite faz algo que dá
 * para ver no jogo. Por enquanto só valem no /beta; o /sitio segue como antes até o Guilherme
 * aprovar. O que é guardado (despensa, moinho, silo, corvos, freguês, medalhas) fica num campo
 * novo do save, `extras`, que o jogo antigo simplesmente ignora.
 */
let on = false;
export const itemFxOn = () => on;
export function setItemFx(value: boolean): void {
  on = value;
}

// ---------- Produtos da despensa ----------

export type GoodId = "ovo" | "farinha" | "bolo" | "peixe" | "buque";
export interface GoodDef {
  name: string;
  plural: string;
  emoji: string;
  /** Desenho do produto (folha de 28/12/2026). */
  icon: string;
  /** Quanto vale vendido na despensa. Nos pedidos vale 50% a mais. */
  coins: number;
  xp: number;
}
export const GOODS: Record<GoodId, GoodDef> = {
  ovo: {
    name: "Ovo",
    plural: "Ovos",
    emoji: "🥚",
    icon: "/sitio-arte/fx/ovo.webp",
    coins: 15,
    xp: 1,
  },
  farinha: {
    name: "Saco de farinha",
    plural: "Sacos de farinha",
    emoji: "🌾",
    icon: "/sitio-arte/fx/farinha.webp",
    coins: 200,
    xp: 20,
  },
  bolo: {
    name: "Bolo da vovó",
    plural: "Bolos da vovó",
    emoji: "🎂",
    icon: "/sitio-arte/fx/bolo.webp",
    coins: 600,
    xp: 60,
  },
  peixe: {
    name: "Peixe",
    plural: "Peixes",
    emoji: "🐟",
    icon: "/sitio-arte/fx/peixe.webp",
    coins: 60,
    xp: 6,
  },
  buque: {
    name: "Buquê",
    plural: "Buquês",
    emoji: "💐",
    icon: "/sitio-arte/fx/buque.webp",
    coins: 40,
    xp: 4,
  },
};
export const GOOD_ORDER: GoodId[] = ["ovo", "farinha", "bolo", "peixe", "buque"];

// ---------- O que fica guardado ----------

/** Contadores das funções novas, para o mural de troféus. */
export type CountKey =
  | "peixe"
  | "bolo"
  | "farinha"
  | "buque"
  | "ovo"
  | "corvo"
  | "fregues"
  | "medalha"
  | "poco"
  | "carrinho"
  | "filhote"
  | "presente"
  | "achado"
  | "semente";
export const COUNT_KEYS: CountKey[] = [
  "peixe",
  "bolo",
  "farinha",
  "buque",
  "ovo",
  "corvo",
  "fregues",
  "medalha",
  "poco",
  "carrinho",
  "filhote",
  "presente",
  "achado",
  "semente",
];

export interface Customer {
  crop: CropId;
  need: number;
  have: number;
}
export interface Extras {
  pantry: Record<GoodId, number>;
  /** Trigos esperando no Moinho (com 5 ele começa a moer). */
  hopper: number;
  /** Grãos que sobraram, guardados no Silo para os próximos pedidos. */
  silo: { trigo: number; milho: number };
  /** Canteiros com um corvo bicando. */
  crows: string[];
  /** Hora de onde conta o próximo corvo. */
  crowAt: number;
  /** Freguês da Barraca de Feira esperando colheitas. */
  customer: Customer | null;
  /** Medalhas do sítio já ganhas (uma a cada 10 cercas, caminhos, pisos e pontes). */
  medals: number;
  /** Quantas vezes cada coisa nova aconteceu (para os troféus). */
  counts: Partial<Record<CountKey, number>>;
  /** Nível de cada troféu já resgatado (1 bronze, 2 prata, 3 ouro). */
  trophies: Record<string, number>;
}

export function emptyExtras(now = 0): Extras {
  return {
    pantry: { ovo: 0, farinha: 0, bolo: 0, peixe: 0, buque: 0 },
    hopper: 0,
    silo: { trigo: 0, milho: 0 },
    crows: [],
    crowAt: now,
    customer: null,
    medals: 0,
    counts: {},
    trophies: {},
  };
}
export const extrasOf = (state: { extras?: Extras | undefined }): Extras =>
  state.extras ?? emptyExtras();

/** Soma no contador do troféu. */
export function bumpCount(extras: Extras, key: CountKey, n = 1): Extras {
  return { ...extras, counts: { ...extras.counts, [key]: (extras.counts[key] ?? 0) + n } };
}

// ---------- Números ----------

export const CROW_EVERY_MS = 180_000;
export const CROW_MAX = 3;
export const SCARE_RADIUS = 2;
export const WELL_RADIUS = 2;
export const TANK_RADIUS = 3;
export const BEE_RADIUS = 2;
export const BEE_CHANCE = 0.25;
export const HOPPER_SIZE = 5;
export const SILO_MAX = 40;
export const SILO_CROPS = ["trigo", "milho"] as const;
export const CUSTOMER_NEED = 3;
export const HAY_BABY_CHANCE = 0.08;
export const TRACTOR_FIND_CHANCE = 0.12;
export const TRACTOR_FIND_COINS = 10;
export const MEDAL_EVERY = 10;
export const MEDAL_PRIZE = { coins: 150, xp: 20 };
export const ORDER_GOOD_BONUS = 1.5;

export const FLOWERS: StructureId[] = ["flores", "rosas", "margaridas"];
export const MEDAL_KINDS: StructureId[] = [
  "cerca",
  "cerca_branca",
  "cerca_canto",
  "caminho_terra",
  "piso_pedra",
  "ponte",
];
export const EGG_LAYERS: StructureId[] = [
  "galinha",
  "galinha_marrom",
  "galinha_dourada",
  "pato",
  "ganso",
  "peru",
  "avestruz",
];

const DAY = 86_400_000;
const HOUR = 3_600_000;
const p = (
  everyMs: number,
  xp: number,
  label: string,
  readyAsset: ProduceDef["readyAsset"],
  coins = 0,
) => ({
  everyMs,
  coins,
  xp,
  label,
  readyAsset,
});

/** O que cada item passa a produzir (null: a função entra no lugar das moedas). */
const FX_PRODUCE: Partial<Record<StructureId, ProduceDef | null>> = {
  casinha_cachorro: null,
  caixa_dagua: null,
  silo: null,
  poco: p(180_000, 3, "Água para regar em volta", "poco"),
  moinho: p(8 * HOUR, 20, "Farinha", "moinho_farinha"),
  casa: p(8 * HOUR, 30, "Bolo da vovó", "casa"),
  barraca_feira: p(3_600_000, 10, "Freguês", "barraca_feira"),
  lagoa: p(12 * HOUR, 5, "Peixe", "lagoa"),
  flores: p(12 * HOUR, 3, "Buquê", "flores"),
  rosas: p(12 * HOUR, 3, "Buquê", "rosas"),
  margaridas: p(12 * HOUR, 3, "Buquê", "margaridas"),
  piquenique: p(DAY, 10, "Lanche do vizinho", "piquenique", 60),
  cerejeira_flor: p(DAY, 10, "Presente surpresa", "cerejeira_flor"),
};

export function produceOf(kind: StructureId): ProduceDef | undefined {
  if (on && kind in FX_PRODUCE) return FX_PRODUCE[kind] ?? undefined;
  return STRUCTURES[kind].produce;
}

/** O que o item faz, para o card da loja e o balão no mapa. */
const FX_TEXT: Partial<Record<StructureId, string>> = {
  casinha_cachorro:
    "O cachorro vigia o sítio e espanta os corvos que vêm bicar as plantas prontas.",
  espantalho: "Espanta os corvos num raio de 2 quadrados e dobra a chance de colheita dourada.",
  poco: "Toque a cada 3 minutos para regar de uma vez os canteiros num raio de 2.",
  caixa_dagua: "Rega sozinha os canteiros secos num raio de 3.",
  moinho: "Leva 5 trigos colhidos e devolve 1 saco de farinha em 8 horas.",
  casa: "A vovó junta 1 farinha e 3 ovos e assa um bolo, o produto mais valioso.",
  silo: "Guarda o trigo e o milho que sobram e completa sozinho os próximos pedidos.",
  barraca_feira: "De hora em hora chega um freguês que compra 3 de uma colheita pelo dobro.",
  colmeia: "Dá mel, e as abelhas fazem os canteiros num raio de 2 às vezes devolverem a semente.",
  galinheiro: "Guarda as aves. Um toque colhe também todas as aves soltas no sítio.",
  estabulo: "Guarda os cavalos. Um toque colhe também todos os cavalos soltos no sítio.",
  celeiro: "As colheitas rendem 10% a mais de moedas.",
  trator: "Com ele no sítio, a ferramenta Trator às vezes acha moedas ou combustível ao arar.",
  semeadeira: "Com ela no sítio, o que a Colheitadeira colher é replantado com a mesma semente.",
  colheitadeira: "Com ela no sítio, a ferramenta Colheitadeira colhe 9 canteiros (3x3) de uma vez.",
  lagoa: "Dá para pescar a cada 12 horas. O peixe vale moedas ou entra nos pedidos.",
  feno: "Os bichos encostados no feno às vezes dão um filhote.",
  piquenique: "Uma vez por dia o Zé ou a Dona Clô vêm lanchar e deixam um presente.",
  carrinho_mao: "Um toque colhe todos os canteiros prontos encostados nele.",
  flores: "Dá um buquê a cada 12 horas, para vender ou entregar nos pedidos.",
  rosas: "Dá um buquê a cada 12 horas, para vender ou entregar nos pedidos.",
  margaridas: "Dá um buquê a cada 12 horas, para vender ou entregar nos pedidos.",
  cerejeira_flor: "Uma vez por dia dá um presente surpresa: moedas, combustível ou Nota Verde.",
  porteira: "Os visitantes entram por ela: o mural ganha um 4º pedido.",
  cerca_branca: "Cada 10 cercas, caminhos, pisos e pontes dão uma medalha do sítio com prêmio.",
  cerca_canto: "Cada 10 cercas, caminhos, pisos e pontes dão uma medalha do sítio com prêmio.",
  caminho_terra: "Cada 10 cercas, caminhos, pisos e pontes dão uma medalha do sítio com prêmio.",
  piso_pedra: "Cada 10 cercas, caminhos, pisos e pontes dão uma medalha do sítio com prêmio.",
  ponte: "Cada 10 cercas, caminhos, pisos e pontes dão uma medalha do sítio com prêmio.",
};

export function describeItem(kind: StructureId): string {
  return (on && FX_TEXT[kind]) || STRUCTURES[kind].description;
}

/** Distância em quadrados entre dois itens (0 quando encostam ou se sobrepõem). */
export function gap(
  a: { col: number; row: number; w: number; h: number },
  b: { col: number; row: number; w: number; h: number },
): number {
  const dx = Math.max(0, b.col - (a.col + a.w - 1), a.col - (b.col + b.w - 1));
  const dy = Math.max(0, b.row - (a.row + a.h - 1), a.row - (b.row + b.h - 1));
  return Math.max(dx, dy);
}

/** Um segundo sorteio (0 a 1) tirado do primeiro, para quem só recebe um. */
export const reroll = (roll: number, salt: number) => {
  const x = Math.sin((roll + salt) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
