import { beforeEach, describe, expect, it } from "vitest";
import { ENGINE_KEY, chooseEngine, saveEngine } from "@/game/enginePref";

describe("escolha do mapa", () => {
  beforeEach(() => localStorage.clear());

  it("usa o mapa novo por padrão no /sitio", () => {
    expect(chooseEngine("phaser")).toBe("phaser");
  });

  it("lembra quando o jogador volta ao mapa antigo, sem mexer no save", () => {
    localStorage.setItem("save-de-teste", "{}");
    saveEngine("dom");
    expect(chooseEngine("phaser")).toBe("dom");
    expect(localStorage.getItem("save-de-teste")).toBe("{}");
  });

  it("aceita o endereço ?mapa=antigo e ?mapa=novo", () => {
    expect(chooseEngine("phaser", "?mapa=antigo")).toBe("dom");
    expect(localStorage.getItem(ENGINE_KEY)).toBe("dom");
    expect(chooseEngine("phaser", "?mapa=novo")).toBe("phaser");
    expect(chooseEngine("phaser", "?mapa=qualquer")).toBe("phaser");
  });
});
