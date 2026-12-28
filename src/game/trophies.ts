import {
  CROPS,
  MASTERY_GOALS,
  STRUCTURES,
  masteryStars,
  type CropId,
  type StructureId,
} from "./data";
import { extrasOf, type CountKey } from "./fx";
import type { GameState } from "./logic";

/**
 * Mural de troféus (aprovado em 28/12/2026): 100 troféus, cada um com bronze, prata e ouro. A
 * métrica diz o que conta: "h:" colheitas de uma cultura, "b:" compras de um item, "s:" números
 * das estatísticas, "c:" contadores das funções novas dos itens, e alguns números do sítio.
 */
export interface TrophyDef {
  id: string;
  name: string;
  /** Tarefa, com {n} no lugar da meta do próximo nível. */
  text: string;
  metric: string;
  tiers: [number, number, number];
}

export const TIER_NAMES = ["Bronze", "Prata", "Ouro"] as const;
/** Prêmio de cada nível: moedas e Notas Verdes. */
export const TIER_PRIZES = [
  { coins: 100, cash: 0 },
  { coins: 300, cash: 0 },
  { coins: 800, cash: 1 },
] as const;

export const TROPHIES: TrophyDef[] = [
  {
    id: "colheita_trigo",
    name: "Colheita de Trigo",
    text: "Colha {n} de trigo",
    metric: "h:trigo",
    tiers: [50, 250, 1000],
  },
  {
    id: "colheita_morango",
    name: "Colheita de Morango",
    text: "Colha {n} de morango",
    metric: "h:morango",
    tiers: [40, 200, 800],
  },
  {
    id: "colheita_milho",
    name: "Colheita de Milho",
    text: "Colha {n} de milho",
    metric: "h:milho",
    tiers: [30, 150, 600],
  },
  {
    id: "colheita_cenoura",
    name: "Colheita de Cenoura",
    text: "Colha {n} de cenoura",
    metric: "h:cenoura",
    tiers: [30, 150, 600],
  },
  {
    id: "colheita_tomate",
    name: "Colheita de Tomate",
    text: "Colha {n} de tomate",
    metric: "h:tomate",
    tiers: [25, 120, 500],
  },
  {
    id: "colheita_abobora",
    name: "Colheita de Abóbora",
    text: "Colha {n} de abóbora",
    metric: "h:abobora",
    tiers: [20, 100, 400],
  },
  {
    id: "colheita_girassol",
    name: "Colheita de Girassol",
    text: "Colha {n} de girassol",
    metric: "h:girassol",
    tiers: [15, 80, 300],
  },
  {
    id: "colheita_melancia",
    name: "Colheita de Melancia",
    text: "Colha {n} de melancia",
    metric: "h:melancia",
    tiers: [10, 50, 200],
  },
  {
    id: "colheitas",
    name: "Mão na Massa",
    text: "Colha {n} vezes no total",
    metric: "s:harvestTotal",
    tiers: [100, 1000, 5000],
  },
  {
    id: "arado",
    name: "Terra Arada",
    text: "Are {n} canteiros",
    metric: "s:plowed",
    tiers: [20, 100, 500],
  },
  {
    id: "regador",
    name: "Regador de Ouro",
    text: "Regue {n} plantas",
    metric: "s:watered",
    tiers: [20, 200, 1000],
  },
  {
    id: "dourada",
    name: "Colheita Dourada",
    text: "Faça {n} colheitas douradas",
    metric: "s:golden",
    tiers: [5, 25, 100],
  },
  {
    id: "combo",
    name: "Sequência",
    text: "Chegue a uma sequência de {n} colheitas",
    metric: "s:bestCombo",
    tiers: [5, 15, 30],
  },
  {
    id: "pedidos",
    name: "Bom Vizinho",
    text: "Entregue {n} pedidos",
    metric: "s:orders",
    tiers: [10, 50, 250],
  },
  {
    id: "ajudas",
    name: "Mão Amiga",
    text: "Ajude os vizinhos {n} vezes",
    metric: "s:helped",
    tiers: [10, 50, 200],
  },
  {
    id: "coletas",
    name: "Coletor",
    text: "Colete {n} produções",
    metric: "s:collected",
    tiers: [50, 500, 2500],
  },
  {
    id: "nivel",
    name: "Sitiante de Respeito",
    text: "Chegue ao nível {n}",
    metric: "lvl",
    tiers: [5, 10, 20],
  },
  {
    id: "terreno",
    name: "Terra à Vista",
    text: "Aumente o terreno para {n}x{n}",
    metric: "size",
    tiers: [12, 14, 18],
  },
  {
    id: "presente",
    name: "Visita Diária",
    text: "Abra o presente do dia {n} vezes",
    metric: "daily",
    tiers: [3, 7, 30],
  },
  {
    id: "missoes",
    name: "Missão Cumprida",
    text: "Resgate {n} missões",
    metric: "claimed",
    tiers: [5, 15, 27],
  },
  {
    id: "maestria",
    name: "Mestre da Roça",
    text: "Ganhe {n} estrelas de maestria",
    metric: "stars",
    tiers: [3, 12, 24],
  },
  {
    id: "notas",
    name: "Cofrinho",
    text: "Junte {n} Notas Verdes",
    metric: "cash",
    tiers: [5, 20, 50],
  },
  {
    id: "itens",
    name: "Sítio Cheio",
    text: "Tenha {n} coisas no terreno",
    metric: "objects",
    tiers: [20, 60, 150],
  },
  {
    id: "pomar",
    name: "Pomar",
    text: "Tenha {n} árvores no sítio",
    metric: "trees",
    tiers: [3, 10, 25],
  },
  {
    id: "rebanho",
    name: "Rebanho",
    text: "Tenha {n} bichos no sítio",
    metric: "animals",
    tiers: [3, 10, 25],
  },
  {
    id: "abrigados",
    name: "Casa Cheia",
    text: "Guarde {n} bichos nos abrigos",
    metric: "housed",
    tiers: [2, 6, 10],
  },
  {
    id: "peixes",
    name: "Pescador",
    text: "Pesque {n} peixes",
    metric: "c:peixe",
    tiers: [10, 50, 200],
  },
  {
    id: "bolos",
    name: "Confeiteira",
    text: "Asse {n} bolos com a vovó",
    metric: "c:bolo",
    tiers: [3, 15, 60],
  },
  {
    id: "farinha",
    name: "Moleiro",
    text: "Moa {n} sacos de farinha",
    metric: "c:farinha",
    tiers: [5, 25, 100],
  },
  {
    id: "buques",
    name: "Floricultor",
    text: "Junte {n} buquês",
    metric: "c:buque",
    tiers: [10, 50, 200],
  },
  {
    id: "ovos",
    name: "Ovos no Ninho",
    text: "Junte {n} ovos",
    metric: "c:ovo",
    tiers: [20, 150, 600],
  },
  {
    id: "corvos",
    name: "Caçador de Corvos",
    text: "Espante {n} corvos",
    metric: "c:corvo",
    tiers: [10, 50, 200],
  },
  {
    id: "fregueses",
    name: "Feirante",
    text: "Atenda {n} fregueses",
    metric: "c:fregues",
    tiers: [3, 15, 60],
  },
  {
    id: "medalhas",
    name: "Capricho",
    text: "Ganhe {n} medalhas do sítio",
    metric: "c:medalha",
    tiers: [1, 3, 8],
  },
  {
    id: "poco",
    name: "Balde Cheio",
    text: "Use o poço {n} vezes",
    metric: "c:poco",
    tiers: [10, 50, 200],
  },
  {
    id: "carrinho",
    name: "Carrinho Cheio",
    text: "Colha com o carrinho {n} vezes",
    metric: "c:carrinho",
    tiers: [10, 50, 200],
  },
  {
    id: "filhotes",
    name: "Berçário",
    text: "Ganhe {n} filhotes perto do feno",
    metric: "c:filhote",
    tiers: [1, 5, 20],
  },
  {
    id: "presentes",
    name: "Surpresa!",
    text: "Receba {n} presentes do piquenique e da cerejeira",
    metric: "c:presente",
    tiers: [3, 15, 60],
  },
  {
    id: "achados",
    name: "Tesouro na Terra",
    text: "Ache {n} coisas com o trator",
    metric: "c:achado",
    tiers: [5, 25, 100],
  },
  {
    id: "abelhas",
    name: "Polinização",
    text: "Ganhe {n} sementes das abelhas",
    metric: "c:semente",
    tiers: [5, 25, 100],
  },
  {
    id: "item_caminho_terra",
    name: "Caminho de Terra",
    text: "Compre {n}: Caminho de Terra",
    metric: "b:caminho_terra",
    tiers: [5, 20, 60],
  },
  {
    id: "item_flores",
    name: "Canteiro de Flores",
    text: "Compre {n}: Canteiro de Flores",
    metric: "b:flores",
    tiers: [5, 20, 60],
  },
  {
    id: "item_piso_pedra",
    name: "Piso de Pedra",
    text: "Compre {n}: Piso de Pedra",
    metric: "b:piso_pedra",
    tiers: [5, 20, 60],
  },
  {
    id: "item_margaridas",
    name: "Canteiro de Margaridas",
    text: "Compre {n}: Canteiro de Margaridas",
    metric: "b:margaridas",
    tiers: [5, 20, 60],
  },
  {
    id: "item_cerca_canto",
    name: "Canto de Cerca",
    text: "Compre {n}: Canto de Cerca",
    metric: "b:cerca_canto",
    tiers: [5, 20, 60],
  },
  {
    id: "item_cerca_branca",
    name: "Cerca Branca",
    text: "Compre {n}: Cerca Branca",
    metric: "b:cerca_branca",
    tiers: [5, 20, 60],
  },
  {
    id: "item_rosas",
    name: "Roseiral",
    text: "Compre {n}: Roseiral",
    metric: "b:rosas",
    tiers: [5, 20, 60],
  },
  {
    id: "item_porteira",
    name: "Porteira",
    text: "Compre {n}: Porteira",
    metric: "b:porteira",
    tiers: [5, 20, 60],
  },
  {
    id: "item_carrinho_mao",
    name: "Carrinho de Mão",
    text: "Compre {n}: Carrinho de Mão",
    metric: "b:carrinho_mao",
    tiers: [5, 20, 60],
  },
  {
    id: "item_feno",
    name: "Fardos de Feno",
    text: "Compre {n}: Fardos de Feno",
    metric: "b:feno",
    tiers: [5, 20, 60],
  },
  {
    id: "item_galinha",
    name: "Galinha Branca",
    text: "Compre {n}: Galinha Branca",
    metric: "b:galinha",
    tiers: [1, 5, 15],
  },
  {
    id: "item_casinha_cachorro",
    name: "Casinha do Cachorro",
    text: "Compre {n}: Casinha do Cachorro",
    metric: "b:casinha_cachorro",
    tiers: [1, 2, 3],
  },
  {
    id: "item_galinha_marrom",
    name: "Galinha Marrom",
    text: "Compre {n}: Galinha Marrom",
    metric: "b:galinha_marrom",
    tiers: [1, 5, 15],
  },
  {
    id: "item_coelho",
    name: "Coelho Branco",
    text: "Compre {n}: Coelho Branco",
    metric: "b:coelho",
    tiers: [1, 5, 15],
  },
  { id: "item_pato", name: "Pato", text: "Compre {n}: Pato", metric: "b:pato", tiers: [1, 5, 15] },
  { id: "item_poco", name: "Poço", text: "Compre {n}: Poço", metric: "b:poco", tiers: [1, 2, 3] },
  {
    id: "item_piquenique",
    name: "Mesa de Piquenique",
    text: "Compre {n}: Mesa de Piquenique",
    metric: "b:piquenique",
    tiers: [1, 5, 15],
  },
  {
    id: "item_coelho_marrom",
    name: "Coelho Marrom",
    text: "Compre {n}: Coelho Marrom",
    metric: "b:coelho_marrom",
    tiers: [1, 5, 15],
  },
  {
    id: "item_laranjeira",
    name: "Laranjeira",
    text: "Compre {n}: Laranjeira",
    metric: "b:laranjeira",
    tiers: [1, 5, 15],
  },
  {
    id: "item_ovelha",
    name: "Ovelha Branca",
    text: "Compre {n}: Ovelha Branca",
    metric: "b:ovelha",
    tiers: [1, 5, 15],
  },
  {
    id: "item_ganso",
    name: "Ganso Branco",
    text: "Compre {n}: Ganso Branco",
    metric: "b:ganso",
    tiers: [1, 5, 15],
  },
  {
    id: "item_limoeiro",
    name: "Limoeiro",
    text: "Compre {n}: Limoeiro",
    metric: "b:limoeiro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cabra",
    name: "Cabra",
    text: "Compre {n}: Cabra",
    metric: "b:cabra",
    tiers: [1, 5, 15],
  },
  {
    id: "item_lagoa",
    name: "Lagoa",
    text: "Compre {n}: Lagoa",
    metric: "b:lagoa",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cachorro",
    name: "Cachorro",
    text: "Compre {n}: Cachorro",
    metric: "b:cachorro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_gato",
    name: "Gato Laranja",
    text: "Compre {n}: Gato Laranja",
    metric: "b:gato",
    tiers: [1, 5, 15],
  },
  {
    id: "item_barraca_feira",
    name: "Barraca de Feira",
    text: "Compre {n}: Barraca de Feira",
    metric: "b:barraca_feira",
    tiers: [1, 2, 3],
  },
  {
    id: "item_caixa_dagua",
    name: "Caixa-d'água",
    text: "Compre {n}: Caixa-d'água",
    metric: "b:caixa_dagua",
    tiers: [1, 2, 3],
  },
  {
    id: "item_ponte",
    name: "Pontezinha",
    text: "Compre {n}: Pontezinha",
    metric: "b:ponte",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cerejeira_flor",
    name: "Cerejeira em Flor",
    text: "Compre {n}: Cerejeira em Flor",
    metric: "b:cerejeira_flor",
    tiers: [1, 5, 15],
  },
  {
    id: "item_bananeira",
    name: "Bananeira",
    text: "Compre {n}: Bananeira",
    metric: "b:bananeira",
    tiers: [1, 5, 15],
  },
  {
    id: "item_porco",
    name: "Porco Rosa",
    text: "Compre {n}: Porco Rosa",
    metric: "b:porco",
    tiers: [1, 5, 15],
  },
  {
    id: "item_galinha_dourada",
    name: "Galinha Dourada",
    text: "Compre {n}: Galinha Dourada",
    metric: "b:galinha_dourada",
    tiers: [1, 5, 15],
  },
  { id: "item_peru", name: "Peru", text: "Compre {n}: Peru", metric: "b:peru", tiers: [1, 5, 15] },
  {
    id: "item_ovelha_negra",
    name: "Ovelha Negra",
    text: "Compre {n}: Ovelha Negra",
    metric: "b:ovelha_negra",
    tiers: [1, 5, 15],
  },
  {
    id: "item_colmeia",
    name: "Colmeia",
    text: "Compre {n}: Colmeia",
    metric: "b:colmeia",
    tiers: [1, 5, 15],
  },
  {
    id: "item_porco_preto",
    name: "Porco Preto",
    text: "Compre {n}: Porco Preto",
    metric: "b:porco_preto",
    tiers: [1, 5, 15],
  },
  { id: "item_silo", name: "Silo", text: "Compre {n}: Silo", metric: "b:silo", tiers: [1, 2, 3] },
  {
    id: "item_casa",
    name: "Casa do Sítio",
    text: "Compre {n}: Casa do Sítio",
    metric: "b:casa",
    tiers: [1, 2, 3],
  },
  {
    id: "item_cerejeira",
    name: "Cerejeira",
    text: "Compre {n}: Cerejeira",
    metric: "b:cerejeira",
    tiers: [1, 5, 15],
  },
  {
    id: "item_galinheiro",
    name: "Galinheiro",
    text: "Compre {n}: Galinheiro",
    metric: "b:galinheiro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_coqueiro",
    name: "Coqueiro",
    text: "Compre {n}: Coqueiro",
    metric: "b:coqueiro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_vaca_marrom",
    name: "Vaca Marrom",
    text: "Compre {n}: Vaca Marrom",
    metric: "b:vaca_marrom",
    tiers: [1, 5, 15],
  },
  {
    id: "item_avestruz",
    name: "Avestruz",
    text: "Compre {n}: Avestruz",
    metric: "b:avestruz",
    tiers: [1, 5, 15],
  },
  {
    id: "item_potrinho",
    name: "Potrinho",
    text: "Compre {n}: Potrinho",
    metric: "b:potrinho",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cavalo",
    name: "Cavalo Marrom",
    text: "Compre {n}: Cavalo Marrom",
    metric: "b:cavalo",
    tiers: [1, 5, 15],
  },
  {
    id: "item_estabulo",
    name: "Estábulo",
    text: "Compre {n}: Estábulo",
    metric: "b:estabulo",
    tiers: [1, 2, 3],
  },
  {
    id: "item_mangueira",
    name: "Mangueira",
    text: "Compre {n}: Mangueira",
    metric: "b:mangueira",
    tiers: [1, 5, 15],
  },
  {
    id: "item_pessegueiro",
    name: "Pessegueiro",
    text: "Compre {n}: Pessegueiro",
    metric: "b:pessegueiro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_espantalho",
    name: "Espantalho da Sorte",
    text: "Compre {n}: Espantalho da Sorte",
    metric: "b:espantalho",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cavalo_pintado",
    name: "Cavalo Pintado",
    text: "Compre {n}: Cavalo Pintado",
    metric: "b:cavalo_pintado",
    tiers: [1, 5, 15],
  },
  {
    id: "item_cavalo_branco",
    name: "Cavalo Branco",
    text: "Compre {n}: Cavalo Branco",
    metric: "b:cavalo_branco",
    tiers: [1, 2, 3],
  },
  {
    id: "item_trator",
    name: "Trator",
    text: "Compre {n}: Trator",
    metric: "b:trator",
    tiers: [1, 2, 3],
  },
  {
    id: "item_semeadeira",
    name: "Semeadeira",
    text: "Compre {n}: Semeadeira",
    metric: "b:semeadeira",
    tiers: [1, 2, 3],
  },
  {
    id: "item_abacateiro",
    name: "Abacateiro",
    text: "Compre {n}: Abacateiro",
    metric: "b:abacateiro",
    tiers: [1, 5, 15],
  },
  {
    id: "item_vaca",
    name: "Vaca Mimosa",
    text: "Compre {n}: Vaca Mimosa",
    metric: "b:vaca",
    tiers: [1, 5, 15],
  },
  {
    id: "item_celeiro",
    name: "Celeiro Vermelho",
    text: "Compre {n}: Celeiro Vermelho",
    metric: "b:celeiro",
    tiers: [1, 2, 3],
  },
  {
    id: "item_cavalo_preto",
    name: "Garanhão Negro",
    text: "Compre {n}: Garanhão Negro",
    metric: "b:cavalo_preto",
    tiers: [1, 2, 3],
  },
  {
    id: "item_colheitadeira",
    name: "Colheitadeira",
    text: "Compre {n}: Colheitadeira",
    metric: "b:colheitadeira",
    tiers: [1, 2, 3],
  },
  {
    id: "item_moinho",
    name: "Moinho de Vento",
    text: "Compre {n}: Moinho de Vento",
    metric: "b:moinho",
    tiers: [1, 2, 3],
  },
];

export const trophyIcon = (id: string) => `/sitio-arte/trofeus/${id}.webp`;

const SHELTERED = new Set(["galinheiro", "estabulo"]);

/** Quanto o jogador já fez para este troféu. */
export function trophyValue(state: GameState, metric: string): number {
  const [kind, key = ""] = metric.split(":");
  const s = state.stats;
  switch (kind) {
    case "h":
      return s.harvested[key as CropId] ?? 0;
    case "b":
      return s.bought[key as StructureId] ?? 0;
    case "c":
      return extrasOf(state).counts[key as CountKey] ?? 0;
    case "s":
      if (key === "harvestTotal") return Object.values(s.harvested).reduce((a, b) => a + b, 0);
      return (s as unknown as Record<string, number>)[key] ?? 0;
    case "lvl":
      return state.level;
    case "size":
      return state.size;
    case "daily":
      return state.dailyCount;
    case "claimed":
      return state.claimed.length;
    case "cash":
      return state.cash;
    case "stars":
      return (Object.keys(CROPS) as CropId[]).reduce(
        (sum, c) => sum + masteryStars(s.harvested[c] ?? 0),
        0,
      );
    case "objects":
      return state.objects.length;
    case "trees":
      return state.objects.filter((o) => o.kind !== "plot" && STRUCTURES[o.kind].tab === "arvores")
        .length;
    case "animals":
      return state.objects.filter(
        (o) => o.kind !== "plot" && STRUCTURES[o.kind].tab === "animais" && !SHELTERED.has(o.kind),
      ).length;
    case "housed":
      return state.objects.reduce((sum, o) => sum + (o.housed?.length ?? 0), 0);
    default:
      return 0;
  }
}

/** Nível que o jogador já alcançou (0 a 3), contando a métrica de agora. */
export function trophyTier(state: GameState, t: TrophyDef): number {
  const v = trophyValue(state, t.metric);
  return t.tiers.filter((goal) => v >= goal).length;
}

/** Nível que o jogador já resgatou (0 a 3). */
export const trophyClaimed = (state: GameState, id: string) => extrasOf(state).trophies[id] ?? 0;

/** Quantos prêmios estão esperando resgate no mural. */
export function trophiesReady(state: GameState): number {
  return TROPHIES.filter((t) => trophyTier(state, t) > trophyClaimed(state, t.id)).length;
}

export const MASTERY_TOTAL = MASTERY_GOALS.length * Object.keys(CROPS).length;
