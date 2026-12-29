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
