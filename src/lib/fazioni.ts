// The game opens and closes its panels with the `hidden` attribute, but its own CSS
// gives those panels `display: grid/flex`, which beats the browser's default
// `[hidden] { display: none }`. In the Claude preview a host stylesheet covered this;
// on the real site the "Jogar" window never closed and blocked every click.
const HIDDEN_FIX = "<style>[hidden]{display:none!important}</style>";

export function prepareFazioniHtml(html: string): string {
  return html.includes("</head>")
    ? html.replace("</head>", `${HIDDEN_FIX}</head>`)
    : HIDDEN_FIX + html;
}
