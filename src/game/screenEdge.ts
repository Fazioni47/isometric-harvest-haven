/**
 * Cor das bordas do jogo (o verde-escuro do cenário). No celular, o navegador pinta a faixa do
 * relógio e a da barra de baixo com a cor de fundo da página; com esta cor, o jogo parece ocupar
 * a tela toda em vez de ficar entre duas faixas azul-claras.
 */
export const GAME_EDGE = "#133116";

/** Pinta o fundo da página e a cor da barra do navegador com a cor do jogo; devolve como desfazer. */
export function paintScreenEdges(doc: Document = document): () => void {
  const html = doc.documentElement;
  const body = doc.body;
  const before = { html: html.style.backgroundColor, body: body.style.backgroundColor };
  html.style.backgroundColor = GAME_EDGE;
  body.style.backgroundColor = GAME_EDGE;
  const metas = [...doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  const added = metas.length === 0;
  if (added) {
    const m = doc.createElement("meta");
    m.name = "theme-color";
    doc.head.appendChild(m);
    metas.push(m);
  }
  const oldColors = metas.map((m) => m.content);
  for (const m of metas) m.content = GAME_EDGE;
  return () => {
    html.style.backgroundColor = before.html;
    body.style.backgroundColor = before.body;
    metas.forEach((m, i) => {
      if (added) m.remove();
      else m.content = oldColors[i] ?? "";
    });
  };
}
