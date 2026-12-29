import { describe, expect, it } from "vitest";
import { isMaquetesShortcut, pathAllowed, siteForHost } from "@/lib/site";

describe("siteForHost", () => {
  it("shows only the Sítio at its own address", () => {
    expect(siteForHost("sitiopedevento.online")).toBe("sitio");
    expect(siteForHost("www.sitiopedevento.online")).toBe("sitio");
    expect(siteForHost("SitioPeDeVento.online:443")).toBe("sitio");
  });

  it("shows only the Fazioni game at jogo.fazioni.app", () => {
    expect(siteForHost("jogo.fazioni.app")).toBe("fazioni");
  });

  it("keeps both games anywhere else", () => {
    expect(siteForHost("id-preview--abc.lovable.app")).toBe("todos");
    expect(siteForHost("fazioni.app")).toBe("todos");
    expect(siteForHost("localhost:3000")).toBe("todos");
    expect(siteForHost("")).toBe("todos");
    expect(siteForHost(undefined)).toBe("todos");
  });

  it("uses the first host when a proxy sends a list", () => {
    expect(siteForHost("jogo.fazioni.app, internal.host")).toBe("fazioni");
  });

  it("each game opens only at its own address", () => {
    for (const p of ["/fazioni", "/fazioni/", "/jogos/fazioni", "/assados", "/kart"]) {
      expect(pathAllowed("sitio", p), p).toBe(false);
      expect(pathAllowed("fazioni", p), p).toBe(true);
    }
    for (const p of ["/sitio", "/sitio-beta", "/beta", "/sitio?x=1"]) {
      expect(pathAllowed("fazioni", p), p).toBe(false);
      expect(pathAllowed("sitio", p), p).toBe(true);
    }
    for (const p of ["/", "/painel", "/manifest.webmanifest"]) {
      expect(pathAllowed("sitio", p)).toBe(true);
      expect(pathAllowed("fazioni", p)).toBe(true);
    }
    expect(pathAllowed("todos", "/fazioni")).toBe(true);
    expect(pathAllowed("todos", "/sitio")).toBe(true);
  });

  it("the 3D models live only at the games address", () => {
    expect(pathAllowed("sitio", "/maquetes")).toBe(false);
    expect(pathAllowed("fazioni", "/maquetes")).toBe(true);
    expect(isMaquetesShortcut("/maquetes")).toBe(true);
    expect(isMaquetesShortcut("/maquetes/")).toBe(true);
    expect(isMaquetesShortcut("/maquetes?x=1")).toBe(true);
    expect(isMaquetesShortcut("/maquetes/index.html")).toBe(false);
    expect(isMaquetesShortcut("/kart")).toBe(false);
  });
});
