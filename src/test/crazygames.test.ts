import { describe, expect, it } from "vitest";
import { pickLanguage, translate } from "@/crazygames/i18n";
import { SYNCED_KEYS, syncSave } from "@/crazygames/save";
import EN from "@/crazygames/en.json";
import { platform } from "@/game/platform";
import { claimDaily, claimDailyDouble, newGame } from "@/game/logic";

describe("versão para o CrazyGames", () => {
  it("traduz textos fixos, frases com números e nomes em minúsculas", () => {
    expect(translate("Configurações")).toBe("Settings");
    expect(translate(" moedas por canteiro)")).toBe(" coins per plot)");
    expect(translate("Faltam 120 moedas para Galinheiro.")).toBe(
      "120 more coins needed for Chicken Coop.",
    );
    expect(translate("Dá limões a cada 1m.")).toBe("Gives lemons every 1m.");
    expect(translate("Ovos de chocolate a cada 24h.")).toBe("Chocolate eggs every 24h.");
    expect(translate("Compre 3: Vaca Mimosa")).toBe("Buy 3: Mimosa Cow");
    expect(translate("Aumente o terreno para 14x14")).toBe("Expand the land to 14x14");
    expect(translate("1.500")).toBe("1,500");
    expect(translate("120 mil")).toBe("120k");
    // O que não está no dicionário fica como está.
    expect(translate("Zé")).toBe("Zé");
  });

  it("cada tradução mantém os mesmos marcadores do original", () => {
    for (const [pt, en] of Object.entries(EN as Record<string, string>)) {
      const marks = (s: string) => (s.match(/\{(\d+|n)\}/g) ?? []).sort().join();
      expect(marks(en), pt).toBe(marks(pt).replace(/(\{n\},?)+/g, (m) => m));
    }
  });

  it("escolhe o idioma: o salvo, depois o do aparelho, e inglês na dúvida", () => {
    expect(pickLanguage("pt", "en-US")).toBe("pt");
    expect(pickLanguage(null, "pt-BR")).toBe("pt");
    expect(pickLanguage(null, "fr-FR")).toBe("en");
    expect(pickLanguage(null, undefined)).toBe("en");
  });

  it("a fazenda vai para a conta do portal e volta dela", () => {
    const store = new Map<string, string>([["sitio-pe-de-vento:save", "conta"]]);
    const data = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    localStorage.clear();
    localStorage.setItem("sitio-mapa", "phaser");
    syncSave(data, localStorage);
    expect(localStorage.getItem("sitio-pe-de-vento:save")).toBe("conta");
    expect(store.get("sitio-mapa")).toBe("phaser");
    localStorage.setItem("sitio-pe-de-vento:save", "novo");
    expect(store.get("sitio-pe-de-vento:save")).toBe("novo");
    localStorage.setItem("outra-coisa", "x");
    expect(store.has("outra-coisa")).toBe(false);
    expect(SYNCED_KEYS).toContain("sitio-idioma");
  });

  it("no site nada muda: Pix ligado, sem vídeo e sem troca de idioma", () => {
    expect(platform().id).toBe("web");
    expect(platform().paidExtras).toBe(true);
    expect(platform().rewarded).toBeNull();
    expect(platform().language).toBeNull();
  });

  it("o vídeo dobra o presente do dia", () => {
    const now = Date.UTC(2026, 11, 28, 15);
    const s = newGame(now);
    const one = claimDaily(s, now);
    const two = claimDailyDouble(s, now);
    expect(one.ok && two.ok).toBe(true);
    if (one.ok && two.ok) expect(two.coins).toBe(one.coins * 2);
  });
});
