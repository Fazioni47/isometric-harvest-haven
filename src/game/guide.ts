/**
 * O Fazioni como guia: os primeiros passos que ele ensina e as conversas do "Como jogar".
 * Tudo aqui é puro (sem React) para dar para testar.
 */
import type { GameState } from "./logic";

/** Ferramentas que o guia destaca no botão verde (as mesmas ids de `Tool` do BottomHud). */
export type GuideTool = "select" | "hoe";

/** Caras do Fazioni no balão (cada uma aponta para uma arte em `fazioniGuideArt.ts`). */
export type GuideFace = "acenando" | "explicando" | "pensando" | "joinha";

/** Contagens que dizem se o jogador já fez o passo pedido. */
export interface GuideCounts {
  plots: number;
  planted: number;
  harvested: number;
}

/** Onde o tutorial está, salvo no jogo: o passo e as contagens de quando o passo começou. */
export interface GuideProgress {
  step: number;
  base: GuideCounts;
}

export type GuideCheck = "botao" | "colher" | "arar" | "plantar" | "loja";

export interface GuideStep {
  id: string;
  face: GuideFace;
  text: string;
  /** Como o passo termina: o jogador toca no botão ou faz a ação pedida. */
  check: GuideCheck;
  /** Texto do botão (só nos passos que terminam com botão). */
  button?: string;
  /** Ferramenta que o botão verde destaca enquanto o passo espera. */
  tool?: GuideTool;
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "ola",
    face: "acenando",
    text: "Oi! Eu sou o Fazioni, e vou te ajudar a cuidar do Sítio Pé de Vento. Bora aprender o básico?",
    check: "botao",
    button: "Vamos lá!",
  },
  {
    id: "colher",
    face: "explicando",
    text: "Tem trigo pronto ali! Com a Seta, toque na plantação para colher. Com várias prontas, deslize o dedo por cima de todas.",
    check: "colher",
    tool: "select",
  },
  {
    id: "arar",
    face: "explicando",
    text: "Agora pegue a Enxada e toque na grama para arar um canteiro novo. Cada canteiro custa umas moedinhas.",
    check: "arar",
    tool: "hoe",
  },
  {
    id: "plantar",
    face: "pensando",
    text: "Volte para a Seta, toque num canteiro vazio e escolha uma semente. O Trigo fica pronto em 20 minutos.",
    check: "plantar",
    tool: "select",
  },
  {
    id: "loja",
    face: "explicando",
    text: "Na LOJA tem sementes, árvores, bichos, construções e enfeites. Toque em LOJA para dar uma olhada.",
    check: "loja",
  },
  {
    id: "missoes",
    face: "explicando",
    text: "Lá em cima ficam as Missões e os Pedidos. Cumpra para ganhar moedas e XP e subir de nível.",
    check: "botao",
    button: "Entendi",
  },
  {
    id: "fim",
    face: "joinha",
    text: "É isso! Quando bater uma dúvida, toque no meu rosto lá em cima e eu explico tudo no Como jogar. Boa colheita!",
    check: "botao",
    button: "Valeu, Fazioni!",
  },
];

export function guideCounts(state: GameState): GuideCounts {
  const plots = state.objects.filter((o) => o.kind === "plot");
  return {
    plots: plots.length,
    planted: plots.filter((o) => o.crop).length,
    harvested: Object.values(state.stats.harvested).reduce((a, n) => a + n, 0),
  };
}

/** Passo do tutorial em que o jogador está, ou null se já acabou (ou se é um jogador antigo). */
export function guideStepIndex(state: GameState): number | null {
  if (state.tutorialDone) return null;
  if (state.guide) return state.guide.step < GUIDE_STEPS.length ? state.guide.step : null;
  // Quem já colheu antes do guia existir não precisa ver os primeiros passos de novo.
  if (Object.values(state.stats.harvested).some((n) => n > 0)) return null;
  return 0;
}

/** O jogador já fez o que o passo pede? (Passos com botão só terminam no botão.) */
export function guideStepDone(
  step: GuideStep,
  now: GuideCounts,
  base: GuideCounts,
  ui: { shopOpen: boolean },
): boolean {
  switch (step.check) {
    case "colher":
      return now.harvested > base.harvested;
    case "arar":
      return now.plots > base.plots;
    case "plantar":
      return now.planted > base.planted;
    case "loja":
      return ui.shopOpen;
    default:
      return false;
  }
}

/** Vai para o próximo passo, guardando as contagens de agora; no último, encerra o tutorial. */
export function advanceGuide(state: GameState): GameState {
  const cur = guideStepIndex(state);
  if (cur === null) return state;
  const next = cur + 1;
  if (next >= GUIDE_STEPS.length) return { ...state, tutorialDone: true, guide: undefined };
  return { ...state, guide: { step: next, base: guideCounts(state) } };
}

/** Pula o tutorial todo. */
export const skipGuide = (state: GameState): GameState => ({
  ...state,
  tutorialDone: true,
  guide: undefined,
});

/** Começa os primeiros passos de novo (pelo Como jogar), sem mexer na fazenda. */
export const restartGuide = (state: GameState): GameState => ({
  ...state,
  tutorialDone: false,
  guide: { step: 0, base: guideCounts(state) },
});

export function parseGuide(raw: unknown): GuideProgress | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const n = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const b = (r["base"] && typeof r["base"] === "object" ? r["base"] : {}) as Record<
    string,
    unknown
  >;
  return {
    step: Math.min(n(r["step"]), GUIDE_STEPS.length),
    base: { plots: n(b["plots"]), planted: n(b["planted"]), harvested: n(b["harvested"]) },
  };
}

// ---------- Como jogar ----------

export interface HowToTopic {
  id: string;
  title: string;
  icon: string;
  face: GuideFace;
  lines: string[];
}

export const HOW_TO_PLAY: HowToTopic[] = [
  {
    id: "plantar",
    title: "Plantar e colher",
    icon: "🌾",
    face: "explicando",
    lines: [
      "Com a Enxada, toque na grama para arar um canteiro.",
      "Com a Seta, toque no canteiro vazio e escolha a semente. Quando a planta ficar pronta, toque nela para colher, ou deslize por cima de várias.",
      "Cada planta leva um tempo: o Espinafre 5 minutos, o Trigo 20, o Morango 30, e as do nível alto levam horas ou dias e pagam mais.",
      "Planta pronta murcha se ficar esquecida o mesmo tempo que levou para crescer. Dá para reviver com Notas Verdes ou limpar o canteiro.",
    ],
  },
  {
    id: "ferramentas",
    title: "Ferramentas",
    icon: "🧰",
    face: "explicando",
    lines: [
      "Seta: colhe, planta e mexe nas coisas da fazenda. Tocando nela de novo, abre o leque com Mover, Regador e as máquinas.",
      "Enxada: ara a terra. Pá: vende ou tira o que você não quer mais.",
      "Regador: rega a planta uma vez por plantio e ela cresce mais rápido.",
      "Baú: guarda itens da fazenda sem vender, para colocar de volta depois.",
    ],
  },
  {
    id: "dinheiro",
    title: "Moedas, Notas Verdes e XP",
    icon: "🪙",
    face: "pensando",
    lines: [
      "Moedas compram sementes, bichos, construções e enfeites.",
      "Notas Verdes são mais raras: servem para adubar, reviver plantas e comprar itens especiais.",
      "Tudo que você faz dá XP. Subindo de nível, novas plantas e itens aparecem na loja.",
    ],
  },
  {
    id: "maquinas",
    title: "Combustível e máquinas",
    icon: "⛽",
    face: "explicando",
    lines: [
      "O combustível enche sozinho, 1 a cada 6 segundos, e o tanque cresce a cada nível.",
      "Trator (nível 2), Semeadeira (nível 3) e Colheitadeira (nível 4) aram, plantam ou colhem 4 quadrados de uma vez, gastando 1 de combustível.",
      "Toque no número do combustível para ver quanto falta para encher.",
    ],
  },
  {
    id: "pescaria",
    title: "Pescaria",
    icon: "🎣",
    face: "joinha",
    lines: [
      "Toque no laguinho com a placa Pescar, lá no fundo do sítio, para pescar enquanto as plantas crescem.",
      "O anzol sobe e desce sozinho: toque quando ele passar num peixe. No raso nadam os pequenos, no meio os médios e no fundo, mais rápidos, os maiores. Cada lançada dá 3 chances.",
      "Na barra de baixo dá para levar isca: Minhoca deixa os peixes mais lentos, Anzol extra dá mais 2 chances e Ceva traz mais peixões para o fundo.",
      "De dia saem lambari, tilápia e tucunaré; à noite, bagre, traíra e pintado. Complete o álbum com os seis!",
      "Cada lançada gasta 5 de combustível, que enche sozinho.",
    ],
  },
  {
    id: "animais",
    title: "Animais e construções",
    icon: "🐔",
    face: "joinha",
    lines: [
      "Compre bichos, árvores e construções na LOJA. Quando estiverem prontos, toque neles para recolher.",
      "O Galinheiro e o Estábulo guardam bichos dentro e rendem mais, às vezes com um ovo surpresa ou um potrinho.",
      "Precisando de espaço, a aba Expansão da loja aumenta o terreno.",
    ],
  },
  {
    id: "missoes",
    title: "Missões, pedidos e presente",
    icon: "📜",
    face: "explicando",
    lines: [
      "As Missões ficam lá em cima e dão moedas e XP quando você cumpre.",
      "Nos Pedidos, entregue as plantas pedidas para ganhar um bom prêmio.",
      "Todo dia tem um Presente esperando no botão verde. O Mural de troféus guarda suas conquistas.",
    ],
  },
  {
    id: "estufa",
    title: "Estufa do Cruzamento",
    icon: "🧪",
    face: "pensando",
    lines: [
      "No nível 4 dá para comprar a Estufa do Cruzamento.",
      "Escolha duas plantas que você já colheu e veja nascer uma planta nova, que vai para o seu álbum.",
      "Cruzando as híbridas certas aparecem as lendárias!",
    ],
  },
  {
    id: "amigos",
    title: "Vizinhos",
    icon: "🏡",
    face: "acenando",
    lines: [
      "Na barra de amigos, toque no Zé para visitar a fazenda dele e ajudar. Cada ajuda dá moedas e XP.",
      "Toque em mim, o Fazioni, para visitar a minha fazenda e ver tudo que dá para fazer no jogo.",
    ],
  },
];
