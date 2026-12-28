import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { appHead, manifestFor } from "@/lib/pwa";
import { siteForHost } from "@/lib/site";

describe("app na tela inicial", () => {
  it("cada endereço tem nome e ícone do seu jogo", () => {
    const sitio = manifestFor(siteForHost("sitiopedevento.online"));
    const fazioni = manifestFor(siteForHost("jogo.fazioni.app"));
    expect(sitio.short_name).toBe("Sítio");
    expect(fazioni.short_name).toBe("Fazioni");
    expect(sitio.display).toBe("fullscreen");
    expect(sitio.display_override).toContain("standalone");
    expect(sitio.theme_color).toBe("#133116");
    for (const m of [sitio, fazioni])
      for (const i of m.icons) expect(existsSync(`public${i.src}`)).toBe(true);
  });

  it("marca o iPhone para abrir em tela cheia com o ícone certo", () => {
    const head = appHead("fazioni");
    expect(head.meta).toContainEqual({ name: "apple-mobile-web-app-capable", content: "yes" });
    expect(head.meta).toContainEqual({ name: "apple-mobile-web-app-title", content: "Fazioni" });
    const icon = head.links.find((l) => l.rel === "apple-touch-icon");
    expect(icon?.href).toBe("/app/fazioni-180.png");
    expect(existsSync(`public${icon!.href}`)).toBe(true);
  });
});
