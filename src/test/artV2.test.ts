import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASSETS } from "@/config/assetsConfig";
import { ART_V2, FRUIT_ART, NEW_ART, NEW_ART_V1 } from "@/config/sitioArt";
import { footLift } from "@/components/game/IsoMap";

describe("artes v2 (peças avulsas)", () => {
  it("todo arquivo de arte usado existe, e as antigas continuam guardadas", () => {
    for (const art of Object.values(NEW_ART)) expect(existsSync(`public${art.url}`)).toBe(true);
    for (const art of Object.values(NEW_ART_V1)) expect(existsSync(`public${art.url}`)).toBe(true);
    for (const url of Object.values(FRUIT_ART)) expect(existsSync(`public${url}`)).toBe(true);
  });

  it("peças sem base de grama fazem sombra a partir do ponto em que tocam o chão", () => {
    if (!ART_V2) return;
    expect(NEW_ART.laranjeira.url).toContain("/v2/");
    // Árvore: o pé do tronco fica no meio do losango, logo acima do pé da imagem.
    expect(footLift("laranjeira", 1)).toBe(NEW_ART.laranjeira.lift);
    expect(footLift("laranjeira", 1)).toBeLessThan(10);
    // Bicho: a sombra sai do próprio pé da imagem.
    expect(footLift("vaca", 1)).toBe(0);
    // Moinho 2x2: base de pedra apoiada no meio do losango.
    expect(footLift("moinho", 2)).toBeGreaterThan(20);
    expect(ASSETS.moinho.imageUrl).toContain("/v2/");
  });
});
