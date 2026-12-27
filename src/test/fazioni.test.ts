import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { prepareFazioniHtml } from "@/lib/fazioni";

describe("Fazioni game page", () => {
  it("makes the hidden attribute really hide the game's panels", () => {
    const html = prepareFazioniHtml(readFileSync("src/games/fazioni.html", "utf8"));
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toContain("[hidden]{display:none!important}");
    expect(html).toContain('data-act="close">Jogar</button>');
  });
});
