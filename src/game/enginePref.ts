/**
 * Qual desenho do mapa usar: "phaser" (o novo, com animações, câmera com embalo e toque pela peça)
 * ou "dom" (o antigo). A escolha fica guardada neste navegador, longe do save do jogo, e pode vir
 * pelo endereço: /sitio?mapa=antigo volta ao antigo e /sitio?mapa=novo liga o novo.
 */
export type Engine = "dom" | "phaser";

export const ENGINE_KEY = "sitio-mapa";

const FROM_URL: Record<string, Engine> = {
  antigo: "dom",
  classico: "dom",
  novo: "phaser",
  animado: "phaser",
};

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function saveEngine(engine: Engine): void {
  try {
    storage()?.setItem(ENGINE_KEY, engine);
  } catch {
    /* navegador sem espaço ou em modo privado: vale só nesta visita */
  }
}

export function chooseEngine(fallback: Engine, search = ""): Engine {
  const asked = new URLSearchParams(search).get("mapa")?.toLowerCase();
  const fromUrl = asked ? FROM_URL[asked] : undefined;
  if (fromUrl) {
    saveEngine(fromUrl);
    return fromUrl;
  }
  let saved: string | null = null;
  try {
    saved = storage()?.getItem(ENGINE_KEY) ?? null;
  } catch {
    saved = null;
  }
  return saved === "dom" || saved === "phaser" ? saved : fallback;
}
