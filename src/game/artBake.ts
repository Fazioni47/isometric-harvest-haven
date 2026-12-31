/**
 * Artes preparadas uma vez (31/12/2026). Antes, cada cópia de cada desenho no mapa levava o seu
 * próprio efeito: a luz era uma máscara com a própria imagem, a sombra projetada um filtro de
 * desfoque e a sombra de contato da cerca um drop-shadow. No iPhone o Safari guarda uma imagem
 * extra para cada máscara e cada filtro, então a Fazenda do Fazioni carregava centenas delas.
 *
 * Agora cada desenho é pintado uma vez num canvas, já com a luz ou a sombra, e vira uma imagem
 * comum (blob). Todas as cópias usam a mesma imagem, como qualquer outra arte. O resultado é o
 * mesmo de antes: mesmos degradês, mesma silhueta, mesmo desfoque.
 */
import { useCallback, useRef, useSyncExternalStore } from "react";

/** Degradê da luz do alto à esquerda (o mesmo da máscara de antes). */
export const LIGHT_STOPS: [number, string][] = [
  [0, "rgba(255,244,214,0.14)"],
  [0.32, "rgba(255,244,214,0)"],
  [0.42, "rgba(24,20,50,0)"],
  [1, "rgba(24,20,50,0.24)"],
];

/** Pixels por ponto da tela nas sombras projetadas (desfocadas, não precisam de mais). */
const SHADOW_RES = 2;

export type Recipe =
  /** Arte com a luz do jogo por cima, só onde há tinta. */
  | { kind: "luz"; url: string; flip: boolean }
  /**
   * Sombra projetada: silhueta preta com `alpha`, desfocada `blur` pontos na tela, para uma arte
   * mostrada com `width` pontos de largura; os `lift` pontos de baixo (a base de grama) ficam de
   * fora.
   */
  | { kind: "sombra"; url: string; width: number; alpha: number; blur: number; lift: number }
  /** Arte com sombra de contato (como drop-shadow), já espelhada quando `flip`. */
  | {
      kind: "contato";
      url: string;
      width: number;
      flip: boolean;
      dx: number;
      dy: number;
      blur: number;
      color: string;
    };

/** Imagem pronta e quanto ela sobra além da arte em cada lado, em pontos da tela. */
export interface Baked {
  url: string;
  pad: number;
}

const done = new Map<string, Baked | null>();
const running = new Set<string>();
const listeners = new Map<string, Set<() => void>>();

export const recipeKey = (r: Recipe) => JSON.stringify(r);

/** Folga em volta do desenho, em pixels da imagem, para o desfoque não ser cortado. */
const padFor = (blurPx: number, shift = 0) => Math.ceil(Math.abs(shift) + blurPx * 3);

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function canvasOf(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  return { c, ctx };
}

/**
 * Pontos do degradê CSS `linear-gradient(<angle>deg)` numa caixa w x h: a linha passa pelo meio
 * e vai de um canto ao canto oposto, projetados na direção do ângulo.
 */
export function cssGradientLine(angleDeg: number, w: number, h: number) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return {
    x0: w / 2 - dx * half,
    y0: h / 2 - dy * half,
    x1: w / 2 + dx * half,
    y1: h / 2 + dy * half,
  };
}

/**
 * Desenha o desfoque com a sombra do canvas (que todo navegador tem; o `filter` do canvas não
 * existe no Safari): a figura fica fora do quadro e só a sombra cai dentro. O desvio padrão do
 * desfoque é metade do shadowBlur, como no blur() do CSS.
 */
function drawShadowOnly(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  sigma: number,
  color: string,
) {
  const away = ctx.canvas.width + w + 100;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = sigma * 2;
  ctx.shadowOffsetX = away;
  ctx.drawImage(img, x - away, y, w, h);
  ctx.restore();
}

async function bake(r: Recipe): Promise<Baked> {
  const img = await loadImage(r.url);
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  let canvas: HTMLCanvasElement;
  let pad = 0;
  if (r.kind === "luz") {
    const { c, ctx } = canvasOf(nw, nh);
    ctx.drawImage(img, 0, 0);
    // No desenho espelhado o degradê também espelha: 225° vira 135° na tela.
    const g = cssGradientLine(r.flip ? 225 : 135, nw, nh);
    const grad = ctx.createLinearGradient(g.x0, g.y0, g.x1, g.y1);
    for (const [at, color] of LIGHT_STOPS) grad.addColorStop(at, color);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, nw, nh);
    canvas = c;
  } else if (r.kind === "sombra") {
    // A sombra é desfocada e achatada: não precisa de todos os pixels da arte. Basta
    // SHADOW_RES pixels por ponto da tela, o que corta bem a memória das imagens grandes.
    const w = Math.round(r.width * Math.min(nw / r.width, SHADOW_RES));
    const k = w / r.width; // pixels da imagem pintada por ponto da tela
    const h = (nh / nw) * w;
    const sigma = r.blur * k;
    const p = padFor(sigma);
    const { c, ctx } = canvasOf(w + 2 * p, h + 2 * p);
    drawShadowOnly(ctx, img, p, p, w, h, sigma, `rgba(0,0,0,${r.alpha})`);
    if (r.lift > 0) {
      // O recorte de antes (inset) cortava também o desfoque que passava da arte.
      const keep = h - r.lift * k;
      ctx.clearRect(0, 0, c.width, p);
      ctx.clearRect(0, 0, p, c.height);
      ctx.clearRect(p + w, 0, c.width, c.height);
      ctx.clearRect(0, p + keep, c.width, c.height);
    }
    canvas = c;
    pad = p / k;
  } else {
    const k = nw / r.width;
    const sigma = r.blur * k;
    const p = padFor(sigma, Math.max(Math.abs(r.dx), Math.abs(r.dy)) * k);
    const { c, ctx } = canvasOf(nw + 2 * p, nh + 2 * p);
    ctx.translate(p, p);
    if (r.flip) {
      ctx.translate(nw, 0);
      ctx.scale(-1, 1);
    }
    // A sombra segue a tela, não o desenho espelhado.
    ctx.shadowColor = r.color;
    ctx.shadowBlur = sigma * 2;
    ctx.shadowOffsetX = r.dx * k;
    ctx.shadowOffsetY = r.dy * k;
    ctx.drawImage(img, 0, 0, nw, nh);
    canvas = c;
    pad = p / k;
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  canvas.width = 0;
  canvas.height = 0;
  if (!blob) throw new Error("sem imagem");
  return { url: URL.createObjectURL(blob), pad };
}

function start(key: string, r: Recipe) {
  if (running.has(key) || done.has(key) || typeof document === "undefined") return;
  running.add(key);
  bake(r)
    .catch(() => null)
    .then((res) => {
      running.delete(key);
      done.set(key, res);
      listeners.get(key)?.forEach((fn) => fn());
    });
}

/**
 * A imagem preparada da receita, ou null enquanto ela é pintada (ou se este aparelho não tem
 * canvas). Quem chama desenha o que fizer sentido até lá.
 */
export function useBaked(r: Recipe | null): Baked | null {
  const key = r ? recipeKey(r) : "";
  const recipe = useRef(r);
  recipe.current = r;
  const subscribe = useCallback(
    (fn: () => void) => {
      const cur = recipe.current;
      if (!key || !cur) return () => {};
      let set = listeners.get(key);
      if (!set) listeners.set(key, (set = new Set()));
      set.add(fn);
      start(key, cur);
      return () => {
        set.delete(fn);
      };
    },
    [key],
  );
  const read = useCallback(() => (key ? (done.get(key) ?? null) : null), [key]);
  return useSyncExternalStore(subscribe, read, () => null);
}
