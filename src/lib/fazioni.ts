// The game opens and closes its panels with the `hidden` attribute, but its own CSS
// gives those panels `display: grid/flex`, which beats the browser's default
// `[hidden] { display: none }`. In the Claude preview a host stylesheet covered this;
// on the real site the "Jogar" window never closed and blocked every click.
const HIDDEN_FIX = "<style>[hidden]{display:none!important}</style>";

// Endereço público do banco (o mesmo que o site usa no navegador), para o jogo e o editor 3D lerem a
// loja de comparação do Ao vivo e o editor saber se quem entrou é a conta mestre.
export function cloudScript(): string {
  const url = import.meta.env.VITE_SUPABASE_URL ?? "";
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (!url || !key) return "";
  return `<script>window.__FZ_SB=${JSON.stringify({ url, key }).replace(/</g, "\\u003c")}</script>`;
}

export function prepareFazioniHtml(html: string, extra = ""): string {
  const add = HIDDEN_FIX + extra;
  return html.includes("</head>") ? html.replace("</head>", `${add}</head>`) : add + html;
}

// O jogo roda inteiro dentro de um bloco { ... } no seu <script>, então a ponte do multijogador
// (src/games/sala-jogo.js) entra dentro desse bloco, logo antes da linha que dá a partida no jogo,
// para enxergar as variáveis dele e já ter rodado quando o jogo lê a loja do aparelho.
const START_MARK = "window.claude?.hot?.ready?";

export function insertBridge(html: string, bridge: string): string {
  const at = html.lastIndexOf(START_MARK);
  if (at >= 0) return html.slice(0, at) + bridge + "\n" + html.slice(at);
  const end = html.lastIndexOf("</script>");
  const brace = end >= 0 ? html.lastIndexOf("}", end) : -1;
  if (brace < 0) return html;
  return html.slice(0, brace) + bridge + "\n" + html.slice(brace);
}
