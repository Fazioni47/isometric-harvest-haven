import type { AssetKey } from "@/config/assetsConfig";
import { THEME_SCENES } from "@/config/sitioArt";

/**
 * Itens especiais da loja (pagos em reais pelo Pix). Só mudam o visual: não dão moedas, XP,
 * combustível, tempo nem terreno, para quem paga não passar na frente de quem não paga.
 *
 * Quem tem um item é decidido no servidor (compras confirmadas pelo Mercado Pago). O jogo só
 * guarda, no save, quais visuais o jogador escolheu usar; um visual escolhido que não foi comprado
 * é ignorado.
 */
export type SpecialKind = "tema" | "estilo" | "bicho";

export interface Special {
  id: string;
  kind: SpecialKind;
  name: string;
  desc: string;
  /** Preço em centavos de real. */
  priceCents: number;
  /** "cenario" para os temas, ou o tipo de objeto que muda de cor. */
  target: "cenario" | string;
  /** Desenho usado na vitrine. */
  preview: AssetKey;
  /** Filtro CSS aplicado ao desenho (ou ao cenário, nos temas), quando não há arte própria. */
  filter: string;
  /** Arte própria do item (estilos e bichos): desenhada no lugar da arte normal. */
  art?: AssetKey;
  /** Fundo próprio do tema. */
  scene?: string;
  /** Enfeite por cima do cenário, só nos temas. */
  overlay?: "neve" | "bandeirinhas" | "sol";
}

/** Preços sugeridos; o Guilherme decide os valores finais. */
export const SPECIAL_PRICES: Record<SpecialKind, number> = {
  tema: 990,
  estilo: 490,
  bicho: 290,
};

export const SPECIALS: Special[] = [
  {
    id: "tema_inverno",
    scene: THEME_SCENES.tema_inverno,
    kind: "tema",
    name: "Fazenda de Inverno",
    desc: "Cenário frio com neve caindo.",
    priceCents: SPECIAL_PRICES.tema,
    target: "cenario",
    preview: "fundo",
    filter: "saturate(0.55) brightness(1.12) hue-rotate(-12deg)",
    overlay: "neve",
  },
  {
    id: "tema_junina",
    scene: THEME_SCENES.tema_junina,
    kind: "tema",
    name: "Festa Junina",
    desc: "Bandeirinhas coloridas e luz de fim de tarde.",
    priceCents: SPECIAL_PRICES.tema,
    target: "cenario",
    preview: "fundo",
    filter: "saturate(1.2) sepia(0.18) brightness(1.02)",
    overlay: "bandeirinhas",
  },
  {
    id: "tema_praia",
    scene: THEME_SCENES.tema_praia,
    kind: "tema",
    name: "Fazenda na Praia",
    desc: "Sol forte e cores de verão.",
    priceCents: SPECIAL_PRICES.tema,
    target: "cenario",
    preview: "fundo",
    filter: "saturate(1.3) brightness(1.08) hue-rotate(-6deg)",
    overlay: "sol",
  },
  {
    id: "estilo_celeiro_azul",
    art: "celeiro_azul",
    kind: "estilo",
    name: "Celeiro Azul",
    desc: "O seu celeiro azul, com telhado branco.",
    priceCents: SPECIAL_PRICES.estilo,
    target: "celeiro",
    preview: "celeiro",
    filter: "hue-rotate(200deg) saturate(1.2)",
  },
  {
    id: "estilo_casa_pedra",
    art: "casa_pedra",
    kind: "estilo",
    name: "Casa de Pedra",
    desc: "A casa da fazenda feita de pedra, com flores na janela.",
    priceCents: SPECIAL_PRICES.estilo,
    target: "casa",
    preview: "casa",
    filter: "grayscale(0.75) brightness(1.05) contrast(1.1)",
  },
  {
    id: "estilo_moinho_colorido",
    art: "moinho_arco_iris",
    kind: "estilo",
    name: "Moinho Arco-Íris",
    desc: "Um moinho com pás de arco-íris.",
    priceCents: SPECIAL_PRICES.estilo,
    target: "moinho",
    preview: "moinho",
    filter: "hue-rotate(120deg) saturate(1.8)",
  },
  {
    id: "bicho_vaca_dourada",
    art: "vaca_dourada",
    kind: "bicho",
    name: "Vaca Dourada",
    desc: "Suas vacas ficam douradas. Rendem o mesmo de sempre.",
    priceCents: SPECIAL_PRICES.bicho,
    target: "vaca",
    preview: "vaca",
    filter: "sepia(1) saturate(3) hue-rotate(-12deg) brightness(1.08)",
  },
  {
    id: "bicho_ovelha_rosa",
    art: "ovelha_rosa",
    kind: "bicho",
    name: "Ovelha Rosa",
    desc: "Suas ovelhas ficam cor-de-rosa. Rendem o mesmo de sempre.",
    priceCents: SPECIAL_PRICES.bicho,
    target: "ovelha",
    preview: "ovelha",
    filter: "sepia(0.6) saturate(2.5) hue-rotate(290deg)",
  },
  {
    id: "bicho_galinha_azul",
    art: "galinha_azul",
    kind: "bicho",
    name: "Galinha Azul",
    desc: "Suas galinhas ficam azuis. Rendem o mesmo de sempre.",
    priceCents: SPECIAL_PRICES.bicho,
    target: "galinha",
    preview: "galinha",
    filter: "sepia(0.5) saturate(2.2) hue-rotate(170deg)",
  },
  {
    id: "bicho_cavalo_prateado",
    art: "cavalo_prateado",
    kind: "bicho",
    name: "Cavalo Prateado",
    desc: "Seus cavalos ficam prateados. Rendem o mesmo de sempre.",
    priceCents: SPECIAL_PRICES.bicho,
    target: "cavalo",
    preview: "cavalo",
    filter: "grayscale(1) brightness(1.25) contrast(1.15)",
  },
];

export const SPECIAL_BY_ID: Record<string, Special> = Object.fromEntries(
  SPECIALS.map((s) => [s.id, s]),
);

export const SPECIAL_GROUPS: { kind: SpecialKind; label: string }[] = [
  { kind: "tema", label: "Temas" },
  { kind: "estilo", label: "Construções" },
  { kind: "bicho", label: "Bichos raros" },
];

/** "R$ 9,90" */
export function formatBRL(cents: number): string {
  const reais = Math.floor(cents / 100);
  const centavos = String(cents % 100).padStart(2, "0");
  return `R$ ${reais.toLocaleString("pt-BR")},${centavos}`;
}

/**
 * Liga ou desliga um visual escolhido. Cada alvo (o cenário, ou um tipo de bicho ou construção)
 * usa um visual por vez: ligar um tira o outro do mesmo alvo.
 */
export function toggleLook(looks: string[], id: string): string[] {
  const special = SPECIAL_BY_ID[id];
  if (!special) return looks;
  if (looks.includes(id)) return looks.filter((l) => l !== id);
  return [...looks.filter((l) => SPECIAL_BY_ID[l]?.target !== special.target), id];
}

export interface KindLook {
  art?: AssetKey;
  filter?: string;
}

export interface Looks {
  /** Tema do cenário em uso (já comprado), ou null. */
  theme: Special | null;
  /** Visual por tipo de objeto: arte própria ou, sem ela, um filtro de cor. */
  kinds: Record<string, KindLook>;
}

export const NO_LOOKS: Looks = { theme: null, kinds: {} };

/** Visuais que valem de fato: os escolhidos que o servidor diz que foram comprados. */
export function activeLooks(looks: string[], owned: readonly string[]): Looks {
  const out: Looks = { theme: null, kinds: {} };
  for (const id of looks) {
    const s = SPECIAL_BY_ID[id];
    if (!s || !owned.includes(id)) continue;
    if (s.target === "cenario") out.theme = s;
    else out.kinds[s.target] = s.art ? { art: s.art } : { filter: s.filter };
  }
  return out;
}

/** Limpa um valor salvo: só ids conhecidos, sem repetir alvo. */
export function parseLooks(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  let out: string[] = [];
  for (const v of raw)
    if (typeof v === "string" && SPECIAL_BY_ID[v] && !out.includes(v)) out = toggleLook(out, v);
  return out;
}
