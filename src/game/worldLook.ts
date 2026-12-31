/**
 * Regras de como o mundo do Sítio aparece, iguais para o mapa clássico (WorldDom) e para o animado
 * (PhaserWorld): onde fica o cenário, qual desenho cada objeto usa agora, profundidade, cerca da
 * borda, luz e sombra, piso gasto e a terra dos canteiros. Só funções puras, sem React.
 */
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { isLeveled, levelArt, levelOf } from "./levels";
import { MATA } from "@/config/sitioArt";
import { STRUCTURES, type StructureId } from "@/game/data";
import { extrasOf, itemFxOn, produceOf } from "@/game/fx";
import { TILE_W, farmCenter, tileTop } from "@/game/iso";
import {
  canCollect,
  cropProgress,
  isWithered,
  produceProgress,
  sizeOf,
  stageOf,
  type FarmObject,
  type GameState,
  type ObjKind,
  type WitherClock,
} from "@/game/logic";
import type { Rect } from "@/game/camera";
// Cenário pintado do Guilherme (864x1152): o gramado vazio do meio fica sob o terreno, que ocupa
// 95% da largura da imagem; ela cresce junto com as expansões.
export const sceneryW = (size: number) => (size * TILE_W) / 0.95;
export const sceneryH = (size: number) => (sceneryW(size) * 1152) / 864;
export const SCENERY_CENTER = { x: 0.5, y: 556 / 1152 };
/**
 * Onde o cenário pintado fica no mapa, com uma folga nas bordas: a câmera nunca deixa a borda
 * (cortada e serrilhada) da imagem entrar na tela.
 */
export function sceneryRect(size: number): Rect {
  const c = farmCenter(size);
  const w = sceneryW(size);
  const h = sceneryH(size);
  const m = 0.005;
  return {
    x: c.x - w * SCENERY_CENTER.x + w * m,
    y: c.y - h * SCENERY_CENTER.y + ASSETS.fundo.offsetY + h * m,
    w: w * (1 - 2 * m),
    h: h * (1 - 2 * m),
  };
}
/**
 * Laguinho da pescaria pintado no fundo (31/12/2026), onde antes ficavam o celeiro, a casa e o
 * moinho: centro e raios em fração do cenário (1728x2304 no fundo_mata), com o deque incluído.
 * Os fundos dos temas têm o laguinho no mesmo lugar.
 */
const FISHING_SPOT = { x: 1260 / 1728, y: 450 / 2304, rx: 230 / 1728, ry: 125 / 2304 };

/** Onde fica o laguinho da pescaria no mapa: centro e raios da elipse. */
export function fishingSpot(size: number): { x: number; y: number; rx: number; ry: number } {
  const c = farmCenter(size);
  const w = sceneryW(size);
  const h = sceneryH(size);
  return {
    x: c.x + w * (FISHING_SPOT.x - SCENERY_CENTER.x),
    y: c.y + h * (FISHING_SPOT.y - SCENERY_CENTER.y) + ASSETS.fundo.offsetY,
    rx: w * FISHING_SPOT.rx,
    ry: h * FISHING_SPOT.ry,
  };
}

/** O quadrado tocado (fora do terreno) cai no laguinho da pescaria? */
export function isFishingSpot(col: number, row: number, size: number): boolean {
  const t = tileTop(col, row);
  const s = fishingSpot(size);
  const dx = (t.x - s.x) / s.rx;
  const dy = (t.y + TILE_W / 4 - s.y) / s.ry;
  return dx * dx + dy * dy <= 1;
}

/** Onde a mata em volta do cenário fica no mapa: bem maior que qualquer tela, no zoom mínimo. */
export function forestRect(size: number): Rect {
  const c = farmCenter(size);
  const w = sceneryW(size);
  const h = sceneryH(size);
  const x = c.x - w * SCENERY_CENTER.x;
  const y = c.y - h * SCENERY_CENTER.y + ASSETS.fundo.offsetY;
  // Começa num múltiplo do ladrilho, contado a partir do canto do cenário.
  const tw = w * MATA.w;
  const th = h * MATA.h;
  const nx = Math.ceil((w * 4) / tw);
  const ny = Math.ceil((h * 4) / th);
  return { x: x - nx * tw, y: y - ny * th, w: w + 2 * nx * tw, h: h + 2 * ny * th };
}
/** O que precisa cobrir a tela: a mata, quando ela está em volta, ou o próprio cenário. */

export const depthOf = (o: FarmObject) => {
  const { w, h } = sizeOf(o.kind);
  return o.col + w - 1 + (o.row + h - 1);
};

export function liftOf(kind: ObjKind): number {
  if (kind === "plot") return 45;
  if (kind === "celeiro") return 150;
  if (kind === "galinheiro") return 95;
  if (kind === "arvore") return 120;
  if (kind === "pinheiro") return 105;
  if (kind === "moinho") return 130;
  if (kind === "espantalho") return 80;
  if (kind === "vaca") return 65;
  const def = STRUCTURES[kind];
  if (def.w >= 3) return 150;
  if (def.w === 2) return 115;
  if (def.tab === "arvores") return 115;
  if (def.tab === "construcoes") return 95;
  if (def.tab === "animais") return 60;
  return 50;
}

export function assetFor(
  obj: FarmObject,
  now: number,
  witherSince: WitherClock = 0,
  state?: GameState,
): AssetKey | null {
  if (obj.kind === "plot") {
    // A terra é desenhada pelo jogo (PlotGround); aqui só entra a planta. Semente ainda não
    // aparece (as covinhas ficam na terra) e a planta murcha é o trigo crescido, apagado.
    if (!obj.crop) return null;
    if (isWithered(obj, now, witherSince)) return "planta_trigo_b";
    const stage = stageOf(cropProgress(obj, now));
    if (stage === 1) return null;
    return `${obj.crop}_${stage}`;
  }
  const def = STRUCTURES[obj.kind];
  const produce = produceOf(obj.kind);
  // Com o estado em mãos, só mostra pronto o que dá para coletar (Casa sem ingredientes, Poço sem
  // canteiro seco por perto continuam com o desenho normal).
  // Construção evoluída: a arte do nível dela, pronta ou não (o aviso de pronto pula em cima).
  if (isLeveled(obj.kind) && levelOf(obj) > 1) return levelArt(obj.kind, levelOf(obj));
  const ready = state ? canCollect(state, obj, now) : produceProgress(obj, now) >= 1;
  if (produce && ready) return produce.readyAsset;
  return def.asset;
}

/** Um pedaço da cerca da borda, com a camada (z) em que é desenhado. */
export interface Deco {
  key: string;
  col: number;
  row: number;
  w?: number;
  asset: AssetKey;
  flip?: boolean;
  z: number;
}

/** Na frente, no meio da borda da direita (do lado da estradinha do cenário), fica a porteira. */
export const gateCol = (size: number) => Math.floor(size / 2);

/**
 * Pedaços da cerca da borda. Cada um fica num "quadrado" meio fora do terreno, com o centro em
 * cima da borda; as bordas de trás ficam atrás de tudo e as da frente, na frente.
 */
export function fenceOf(size: number): Deco[] {
  const out: Deco[] = [];
  const front = (i: number) => 11 + 2 * (size - 1 + i);
  for (let i = 0; i < size; i++) {
    out.push({ key: `cl${i}`, col: -0.5, row: i, asset: "cerca", z: 5 });
    out.push({ key: `rt${i}`, col: i, row: -0.5, asset: "cerca", flip: true, z: 5 });
    out.push({
      key: `rb${i}`,
      col: size - 0.5,
      row: i,
      asset: i === gateCol(size) ? "porteira" : "cerca",
      z: front(i),
    });
    out.push({ key: `lb${i}`, col: i, row: size - 0.5, asset: "cerca", flip: true, z: front(i) });
  }
  return out;
}

/** Mourão de canto, no mesmo tom de madeira da cerca. */

/**
 * Luz única do jogo: vem do alto à esquerda. Cada objeto projeta no chão uma sombra que cai para
 * a direita (a silhueta achatada e inclinada), e escurece aos poucos para baixo e para a direita.
 * Vale igual para todas as artes, sem redesenhar nenhuma.
 */
export const LIGHT = {
  /** Escuro da sombra projetada. */
  shadowAlpha: 0.36,
  /** Quanto a silhueta é achatada para virar sombra no chão. */
  flat: 0.36,
  /** Inclinação para a direita (tan do ângulo). */
  skew: 0.65,
  /** Escurecimento máximo no canto de baixo à direita. */
  shade: 0.24,
} as const;

/**
 * Quantos pontos acima do pé da imagem fica o pé do objeto. Nas artes com base de grama, o pé é o
 * meio do losango (a base não faz sombra); nos bichos e máquinas, é o próprio pé da imagem.
 */
export function footLift(key: AssetKey, tiles: number): number {
  const a = ASSETS[key];
  if (!a?.imageUrl?.startsWith("/sitio-arte/")) return 0;
  // Artes v2 trazem o ponto de apoio pronto (não têm base de grama).
  if (a.lift !== undefined) return a.lift;
  if (a.offsetY <= 0) return 0;
  return a.offsetY + (TILE_W * tiles * a.scale) / 4;
}

/** Sombra projetada no estilo DOM: a mesma imagem, preta, achatada e inclinada para a direita. */

export function seed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10_000) / 10_000;
}

/**
 * Animais soltos no pasto (não galinheiro nem colmeia): respiram e pulam em tempos diferentes e
 * viram de lado de vez em quando.
 */
export function alive(obj: FarmObject, now: number) {
  if (obj.kind === "plot") return null;
  const def = STRUCTURES[obj.kind];
  if (def.tab !== "animais" || def.w > 1 || obj.kind === "colmeia") return null;
  const k = seed(obj.id);
  const period = 4_000 + Math.round(k * 5_000);
  const turned = Math.floor((now + k * 97_000) / period) % 2 === 1;
  return {
    flip: obj.flip !== turned,
    style: {
      animationDuration: `${(2.4 + k * 1.8).toFixed(2)}s`,
      animationDelay: `${-(k * 4).toFixed(2)}s`,
    },
  };
}

export function isReady(
  obj: FarmObject,
  now: number,
  witherSince: WitherClock,
  state?: GameState,
): boolean {
  if (obj.kind === "plot")
    return !!obj.crop && cropProgress(obj, now) >= 1 && !isWithered(obj, now, witherSince);
  if (state) return canCollect(state, obj, now);
  return !!produceOf(obj.kind) && produceProgress(obj, now) >= 1;
}

/** Corvo pousado neste canteiro (funções novas dos itens). */
export const CROW_URL = "/sitio-arte/fx/corvo.webp";
export const hasCrow = (state: GameState, id: string) =>
  itemFxOn() && extrasOf(state).crows.includes(id);

/** Item que mostra o caixote de pronto: construções e, com as funções novas, os enfeites. */
export const showsCrate = (kind: StructureId) =>
  kind !== "estufa" &&
  (STRUCTURES[kind].tab === "construcoes" || (itemFxOn() && STRUCTURES[kind].tab === "decoracoes"));

const FLAT_KINDS = new Set<ObjKind>([
  "caminho_terra",
  "piso_pedra",
  "lagoa",
  "ponte",
  "cerca",
  "cerca_branca",
  "cerca_canto",
  "porteira",
]);

/** Cor do piso gasto sob os objetos (grama mais escura e pisada, como no Clash). */
export const PAD_COLOR = "#3d5a1a";

/**
 * Piso de grama gasta sob cada bicho, construção ou enfeite: a área que ele ocupa na grade, um
 * pouco maior, com cantos arredondados e borda que some aos poucos. São 4 losangos sobrepostos,
 * do maior (quase invisível) ao menor; juntos dão cerca de 24% de escuro no meio.
 */
export function padLayers(obj: FarmObject): { pts: { x: number; y: number }[]; alpha: number }[] {
  if (obj.kind === "plot" || FLAT_KINDS.has(obj.kind)) return [];
  const { w, h } = sizeOf(obj.kind);
  return [0.16, 0.09, 0.03, -0.04].map((m) => {
    const c = [
      tileTop(obj.col - m, obj.row - m),
      tileTop(obj.col + w + m, obj.row - m),
      tileTop(obj.col + w + m, obj.row + h + m),
      tileTop(obj.col - m, obj.row + h + m),
    ];
    // Cada canto vira três pontos (corta a ponta e arredonda).
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const p = c[i]!;
      const prev = c[(i + 3) % 4]!;
      const next = c[(i + 1) % 4]!;
      const k = 0.14;
      const toward = (q: { x: number; y: number }, f: number) => ({
        x: p.x + (q.x - p.x) * f,
        y: p.y + (q.y - p.y) * f,
      });
      const mid = toward({ x: (prev.x + next.x) / 2, y: (prev.y + next.y) / 2 }, k * 0.35);
      pts.push(toward(prev, k), mid, toward(next, k));
    }
    return { pts, alpha: 0.065 };
  });
}

/** Como fica a terra do canteiro: arada, com sementes, seca (sem água) ou de planta murcha. */
export type Soil = "arada" | "semeada" | "seca" | "murcha";

export function soilOf(obj: FarmObject, now: number, witherSince: WitherClock = 0): Soil {
  if (!obj.crop) return "arada";
  if (isWithered(obj, now, witherSince)) return "murcha";
  if (!obj.watered && stageOf(cropProgress(obj, now)) === 1) return "seca";
  return stageOf(cropProgress(obj, now)) === 1 ? "semeada" : "arada";
}

export const SOIL_COLORS: Record<Soil, { base: string; furrow: string; shade: string }> = {
  arada: { base: "#6a4322", furrow: "#4f3017", shade: "#3e2410" },
  semeada: { base: "#5e3a1c", furrow: "#462a13", shade: "#3e2410" },
  seca: { base: "#a9845a", furrow: "#8a6942", shade: "#6b5033" },
  murcha: { base: "#7c6a58", furrow: "#5f5041", shade: "#463a2f" },
};

/** Planta murcha: o mesmo desenho, sem cor e mais escuro. */
export const WITHER_TINT = "grayscale(0.75) sepia(0.45) brightness(0.78)";

/** Lados do canteiro com outro canteiro encostado: [cima-direita, direita-baixo, baixo-esquerda, esquerda-cima]. */
export type PlotJoin = [boolean, boolean, boolean, boolean];

export function plotJoins(objects: FarmObject[]): Map<string, PlotJoin> {
  const plots = new Set(objects.filter((o) => o.kind === "plot").map((o) => `${o.col},${o.row}`));
  const has = (c: number, r: number) => plots.has(`${c},${r}`);
  const out = new Map<string, PlotJoin>();
  for (const o of objects) {
    if (o.kind !== "plot") continue;
    out.set(o.id, [
      has(o.col, o.row - 1),
      has(o.col + 1, o.row),
      has(o.col, o.row + 1),
      has(o.col - 1, o.row),
    ]);
  }
  return out;
}
