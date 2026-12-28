/**
 * Toque pelo desenho da peça (mapa em Phaser, /sitio-beta): em vez do quadrado do chão, vale o
 * ponto da arte que tem tinta. Guarda uma cópia pequena da transparência de cada arte.
 */
/** Onde a arte está no mundo: centro e pé da imagem, largura e se está espelhada. */
export interface SpriteRect {
  url: string;
  cx: number;
  bottom: number;
  width: number;
  flip: boolean;
}

interface Mask {
  w: number;
  h: number;
  a: Uint8Array;
}

/** Lado maior da cópia da transparência: basta para acertar o dedo e gasta pouca memória. */
const MASK_SIDE = 160;
/** Tinta mínima para contar como "acertou a peça". */
export const HIT_ALPHA = 60;

const masks = new Map<string, Mask | "carregando" | "sem">();

function loadMask(url: string) {
  masks.set(url, "carregando");
  if (typeof Image === "undefined" || typeof document === "undefined") {
    masks.set(url, "sem");
    return;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const k = Math.min(1, MASK_SIDE / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * k));
    const h = Math.max(1, Math.round(img.height * k));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      masks.set(url, "sem");
      return;
    }
    try {
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const a = new Uint8Array(w * h);
      for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3]!;
      masks.set(url, { w, h, a });
    } catch {
      masks.set(url, "sem");
    }
  };
  img.onerror = () => masks.set(url, "sem");
  img.src = url;
}

function maskOf(url: string): Mask | null {
  const m = masks.get(url);
  if (m === undefined) {
    loadMask(url);
    return null;
  }
  return m === "carregando" || m === "sem" ? null : m;
}

/** Altura sobre largura da arte; null se a cópia ainda não existe. */
export function aspectOf(url: string): number | null {
  const m = maskOf(url);
  return m ? m.h / m.w : null;
}

/** Tinta da arte no ponto (u, v) de 0 a 1; null se a cópia ainda não existe. */
export function alphaAt(url: string, u: number, v: number): number | null {
  const m = maskOf(url);
  if (!m) return null;
  const x = Math.min(m.w - 1, Math.max(0, Math.floor(u * m.w)));
  const y = Math.min(m.h - 1, Math.max(0, Math.floor(v * m.h)));
  return m.a[y * m.w + x]!;
}

/** Já deixa as cópias prontas, para o primeiro toque acertar. */
export function preloadMasks(urls: Iterable<string>) {
  for (const u of urls) if (!masks.has(u)) loadMask(u);
}

/**
 * A peça desenhada sob o ponto (wx, wy) do mundo, da frente para trás. `found` diz se alguma
 * arte ainda não tinha cópia (aí quem chama usa o jeito antigo de escolher).
 */
export function spriteAt<T>(
  items: { obj: T; rect: SpriteRect }[],
  wx: number,
  wy: number,
  alpha: (url: string, u: number, v: number) => number | null = alphaAt,
  aspect: (url: string) => number | null = aspectOf,
): { obj: T | null; unknown: boolean } {
  let unknown = false;
  for (const { obj, rect } of items) {
    const ratio = aspect(rect.url);
    if (ratio === null) {
      unknown = true;
      continue;
    }
    const height = rect.width * ratio;
    const u0 = (wx - (rect.cx - rect.width / 2)) / rect.width;
    const v = (wy - (rect.bottom - height)) / height;
    if (u0 < 0 || u0 > 1 || v < 0 || v > 1) continue;
    const a = alpha(rect.url, rect.flip ? 1 - u0 : u0, v);
    if (a === null) {
      unknown = true;
      continue;
    }
    if (a >= HIT_ALPHA) return { obj, unknown };
  }
  return { obj: null, unknown };
}
