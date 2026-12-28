import { describe, expect, it } from "vitest";
import { GAME_EDGE, paintScreenEdges } from "@/game/screenEdge";

describe("bordas da tela no celular", () => {
  it("pinta o fundo da página e a barra do navegador com a cor do jogo e desfaz ao sair", () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#7cc348";
    document.head.appendChild(meta);
    const undo = paintScreenEdges();
    expect(document.body.style.backgroundColor).not.toBe("");
    expect(document.documentElement.style.backgroundColor).toBe(
      document.body.style.backgroundColor,
    );
    expect(meta.content).toBe(GAME_EDGE);
    undo();
    expect(document.body.style.backgroundColor).toBe("");
    expect(meta.content).toBe("#7cc348");
    meta.remove();
  });
});
