import { preloadMasks, spriteAt, type SpriteRect } from "./spriteHit";
import {
  clampView,
  coverRange,
  coverZoom,
  momentumStep,
  releaseVelocity,
  rubberView,
  viewRange,
  withinScenery,
  zoomStep,
  type Rect,
} from "@/game/camera";
import {
  Component,
  Suspense,
  lazy,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { HUD_ART } from "./hudArt";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { MATA } from "@/config/sitioArt";
import { ANIMAL_PRODUCTION, STRUCTURES, type StructureId } from "@/game/data";
import { extrasOf, itemFxOn, produceOf } from "@/game/fx";
import {
  HH,
  HW,
  farmCenter,
  TILE_W,
  WORLD_H,
  WORLD_W,
  diamondPoints,
  inBounds,
  tileTop,
  worldToTile,
} from "@/game/iso";
import {
  canCollect,
  canOccupy,
  cropProgress,
  isWithered,
  needsWater,
  objectAt,
  produceProgress,
  sizeOf,
  stageOf,
  type FarmObject,
  type GameState,
  type ObjKind,
} from "@/game/logic";
import { Sprite } from "./Sprite";
import { readyFruit } from "./crossArt";
import { ThemeOverlay } from "./ThemeOverlay";
import { NO_LOOKS, type Looks } from "@/game/specials";
import type { Walker } from "@/game/fazioniFarm";
import { WalkerDom } from "./WalkerDom";
import { FloorLayer } from "./FloorLayer";
import { isFloor } from "@/game/floors";

/** Mapa desenhado pelo Phaser (só na versão de teste); carregado só quando usado. */
const PhaserWorld = lazy(() => import("./PhaserWorld"));

/** Se o mapa novo quebrar (aparelho sem suporte, arquivo que não baixou), o jogo segue no antigo. */
class EngineGuard extends Component<
  { onError?: (() => void) | undefined; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError?.();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export interface TileClick {
  col: number;
  row: number;
  inBounds: boolean;
  obj: FarmObject | null;
  clientX: number;
  clientY: number;
  /** Toque de dedo (sem o mouse passando por cima para mostrar a prévia antes). */
  touch?: boolean;
}

export interface Ghost {
  w: number;
  h: number;
  ignoreId: string | null;
  assetKey: AssetKey | null;
  /** Quando existe, diz se o lugar serve (no lugar de "está livre"). */
  check?: (col: number, row: number) => boolean;
  /** Onde mostrar a prévia quando não há mouse por cima (toque no celular). */
  at?: { col: number; row: number } | null;
}

interface Props {
  state: GameState;
  now: number;
  ghost: Ghost | null;
  selectedId: string | null;
  pinnedId: string | null;
  pickSprites: boolean;
  onTileClick: (info: TileClick) => void;
  /** Objetos que podem ser colhidos/plantados deslizando o dedo por cima. */
  canSweep: (obj: FarmObject) => boolean;
  onSweep: (info: TileClick) => void;
  renderBubble: (obj: FarmObject, pinned: boolean) => ReactNode;
  /** Ícones próprios sobre os objetos (na fazenda do vizinho), no lugar dos avisos comuns. */
  marks?: Record<string, string | null>;
  /** Itens especiais comprados e em uso: tema do cenário e cores dos bichos e construções. */
  looks?: Looks;
  /** Bonequinho andando pelos caminhos (na Fazenda do Fazioni). */
  walker?: Walker;
  /** Fazenda de vitrine: plantações prontas sem brilho nem pulinho. */
  showcase?: boolean;
  /** Quem desenha o mundo: o DOM de sempre ou o Phaser (versão de teste /sitio-beta). */
  engine?: "dom" | "phaser";
  /** O mapa novo não conseguiu abrir neste aparelho: quem chamou volta ao antigo. */
  onEngineError?: () => void;
  /** Botões de zoom azuis, do visual da época (com o olho que esconde a interface). */
  classicHud?: boolean;
  hudHidden?: boolean;
  onToggleHud?: () => void;
}

interface View {
  x: number;
  y: number;
  z: number;
}

const MIN_Z = 0.3;
const FIT_MIN_Z = 0.45;
const MAX_Z = 2.2;
const DRAG_PX = 6;
const EARTH = 22;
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
const coverRectOf = (size: number, forest: boolean) =>
  forest ? forestRect(size) : sceneryRect(size);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
  witherSince = 0,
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
  const ready = state ? canCollect(state, obj, now) : produceProgress(obj, now) >= 1;
  if (produce && ready) return produce.readyAsset;
  return def.asset;
}

/**
 * Pedaços da cerca da borda. Cada um fica num "quadrado" meio fora do terreno, com o centro em
 * cima da borda; as bordas de trás ficam atrás de tudo e as da frente, na frente.
 */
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
function CornerPost() {
  return (
    <svg width="16" height="52" viewBox="0 0 16 52" className="block" aria-hidden="true">
      <path
        d="M2 6 L8 3 L14 6 L14 48 L8 51 L2 48 Z"
        fill="#a86a33"
        stroke="#5c3416"
        strokeWidth="1.2"
      />
      <path d="M8 9 L14 6 L14 48 L8 51 Z" fill="#8a5426" />
      <path d="M2 6 L8 3 L14 6 L8 9 Z" fill="#c98a4b" stroke="#5c3416" strokeWidth="1" />
      <line x1="4" y1="18" x2="7" y2="20" stroke="#5c3416" strokeWidth="1" opacity="0.6" />
      <line x1="4" y1="34" x2="7" y2="36" stroke="#5c3416" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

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
function CastShadow({
  assetKey,
  tiles,
  flip,
}: {
  assetKey: AssetKey;
  tiles: number;
  flip: boolean;
}) {
  const a = ASSETS[assetKey];
  if (!a?.imageUrl) return null;
  const lift = footLift(assetKey, tiles);
  const deg = (Math.atan(LIGHT.skew) * 180) / Math.PI;
  return (
    <img
      src={a.imageUrl}
      alt=""
      draggable={false}
      data-sombra=""
      className="absolute bottom-0 left-0 block max-w-none select-none"
      style={{
        width: TILE_W * tiles * a.scale,
        height: "auto",
        clipPath: lift ? `inset(0 0 ${lift}px 0)` : undefined,
        transformOrigin: `50% calc(100% - ${lift}px)`,
        transform: `translate(-50%, ${a.offsetY}px) skewX(-${deg.toFixed(1)}deg) scaleY(${LIGHT.flat}) scaleX(${flip ? -1 : 1})`,
        filter: `brightness(0) opacity(${LIGHT.shadowAlpha}) blur(1.5px)`,
      }}
    />
  );
}

/** Sombra de contato: tudo que fica em pé parece apoiado na grama. */
const CONTACT_SHADOW = { filter: "drop-shadow(4px 5px 3px rgba(0,0,0,0.3))" };

/** Número estável (0 a 1) a partir de um inteiro, para enfeites que não mudam a cada desenho. */
function rand(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Número estável (0 a 1) a partir do id, para cada animal ter o seu ritmo. */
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
  witherSince: number,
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

const tilesOf = (size: number) =>
  Array.from({ length: size * size }, (_, i) => ({
    col: i % size,
    row: Math.floor(i / size),
  }));

const Ground = memo(function Ground({
  size,
  sceneFilter,
  sceneUrl,
}: {
  size: number;
  sceneFilter?: string | undefined;
  sceneUrl?: string | undefined;
}) {
  const top = tileTop(0, 0);
  const left = tileTop(0, size);
  const bottom = tileTop(size, size);
  const right = tileTop(size, 0);
  const center = farmCenter(size);
  const SCENERY_W = sceneryW(size);
  const SCENERY_H = sceneryH(size);
  const scenery = ASSETS.fundo;
  const lawn = `${top.x},${top.y} ${right.x},${right.y} ${bottom.x},${bottom.y} ${left.x},${left.y}`;
  // Tufos de capim espalhados de forma fixa, para o gramado não parecer liso nem quadriculado.
  const tufts = tilesOf(size).flatMap(({ col, row }) =>
    [0, 1].map((k) => {
      const a = rand(col * 31 + row * 17 + k * 7);
      const b = rand(col * 13 + row * 29 + k * 11);
      return {
        ...tileTop(col + 0.2 + a * 0.6, row + 0.2 + b * 0.6),
        k: `${col}-${row}-${k}`,
        s: a,
      };
    }),
  );
  const forest = forestRect(size);
  return (
    <>
      {!sceneUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: forest.x,
            top: forest.y,
            width: forest.w,
            height: forest.h,
            backgroundImage: `url(${MATA.url})`,
            backgroundSize: `${SCENERY_W * MATA.w}px ${SCENERY_H * MATA.h}px`,
            backgroundRepeat: "repeat",
          }}
        />
      )}
      {scenery.imageUrl && (
        <img
          src={sceneUrl ?? scenery.imageUrl}
          alt=""
          draggable={false}
          fetchPriority="high"
          width={SCENERY_W}
          height={SCENERY_H}
          className="pointer-events-none absolute max-w-none select-none"
          style={{
            left: center.x - SCENERY_W * SCENERY_CENTER.x,
            top: center.y - SCENERY_H * SCENERY_CENTER.y + scenery.offsetY,
            width: SCENERY_W,
            height: SCENERY_H,
            ...(sceneFilter ? { filter: sceneFilter } : {}),
          }}
        />
      )}
      <svg
        width={WORLD_W}
        height={WORLD_H}
        className="pointer-events-none absolute left-0 top-0"
        aria-hidden="true"
      >
        <defs>
          <filter id="gramado" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
            <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.45  0 0 0 0 0.05  0 0 0 0.9 -0.35" />
          </filter>
          <linearGradient id="gramado-luz" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9fd04d" />
            <stop offset="1" stopColor="#84b63c" />
          </linearGradient>
        </defs>
        {/* Sem o cenário pintado, o próprio jogo desenha o gramado e a terra das laterais. */}
        {!scenery.imageUrl && (
          <>
            <ellipse
              cx={center.x}
              cy={center.y + 40}
              rx={size * HW + 30}
              ry={size * HH + 30}
              fill="var(--ink)"
              opacity="0.12"
            />
            {/* Terra das laterais do terreno */}
            <polygon
              points={`${left.x},${left.y} ${bottom.x},${bottom.y} ${bottom.x},${bottom.y + EARTH} ${left.x},${left.y + EARTH}`}
              fill="var(--earth-l)"
            />
            <polygon
              points={`${bottom.x},${bottom.y} ${right.x},${right.y} ${right.x},${right.y + EARTH} ${bottom.x},${bottom.y + EARTH}`}
              fill="var(--earth-r)"
            />
            {/* Gramado inteiro, sem grade */}
            <polygon points={lawn} fill="url(#gramado-luz)" />
            <polygon points={lawn} filter="url(#gramado)" opacity="0.55" />
            {tufts.map((t) => (
              <path
                key={t.k}
                d={`M${t.x - 4},${t.y} l2,-6 l2,6 l2,-8 l2,8`}
                fill="none"
                stroke={t.s > 0.5 ? "#6fa232" : "#b6e06a"}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.8"
              />
            ))}
          </>
        )}
      </svg>
    </>
  );
});

/**
 * Canteiro cavado no gramado: terra escura com sulcos, sombra por dentro da borda e uma beirada
 * suave de grama, sem o "bloco" de terra por baixo.
 */
/** Peças que já são chão (caminho, piso, lagoa, ponte, cercas soltas) não ganham piso por baixo. */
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

export function soilOf(obj: FarmObject, now: number, witherSince = 0): Soil {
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

const NO_JOIN: PlotJoin = [false, false, false, false];

function PlotGround({
  obj,
  ready,
  soil,
  join = NO_JOIN,
  readyJoin = NO_JOIN,
}: {
  obj: FarmObject;
  ready: boolean;
  soil: Soil;
  join?: PlotJoin | undefined;
  readyJoin?: PlotJoin | undefined;
}) {
  const c = SOIL_COLORS[soil];
  const t = tileTop(obj.col, obj.row);
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
  });
  // Vértices do losango inteiro: canteiros vizinhos se emendam numa roça só, sem grama no meio.
  const T = t;
  const R = tileTop(obj.col + 1, obj.row);
  const B = tileTop(obj.col + 1, obj.row + 1);
  const L = tileTop(obj.col, obj.row + 1);
  const V = [T, R, B, L];
  const pts = diamondPoints(obj.col, obj.row, 1, 1, -0.5);
  const sides = [0, 1, 2, 3].map((i) => ({ a: V[i]!, b: V[(i + 1) % 4]!, joined: join[i]! }));
  const toward = (p: { x: number; y: number }, k: number) => lerp(p, { x: t.x, y: t.y + HH }, k);
  return (
    <g>
      <polygon points={pts} fill={c.base} />
      {/* Sombra nas paredes de cima (a terra fica mais funda que a grama), só onde não há vizinho */}
      {sides.slice(0, 1).concat(sides.slice(3)).map((s, i) =>
        s.joined ? null : (
          <polygon
            key={`sombra${i}`}
            points={`${s.a.x},${s.a.y} ${s.b.x},${s.b.y} ${toward(s.b, 0.22).x},${toward(s.b, 0.22).y} ${toward(s.a, 0.22).x},${toward(s.a, 0.22).y}`}
            fill={c.shade}
            opacity="0.45"
          />
        ),
      )}
      {[0.1, 0.3, 0.5, 0.7, 0.9].map((k) => {
        const a = lerp(T, L, k);
        const b = lerp(R, B, k);
        // Sulco encosta na borda quando há vizinho daquele lado, senão para antes da grama.
        const a2 = join[3] ? a : lerp(a, b, 0.07);
        const b2 = join[1] ? b : lerp(b, a, 0.07);
        return (
          <line
            key={k}
            x1={a2.x}
            y1={a2.y}
            x2={b2.x}
            y2={b2.y}
            stroke={c.furrow}
            strokeWidth="2.5"
            strokeLinecap={join[1] && join[3] ? "butt" : "round"}
            opacity="0.8"
          />
        );
      })}
      {/* Covinhas das sementes ao longo dos sulcos */}
      {soil === "semeada" &&
        [0.3, 0.5, 0.7].flatMap((k) =>
          [0.25, 0.5, 0.75].map((j) => {
            const a = lerp(T, L, k);
            const b = lerp(R, B, k);
            const p = lerp(a, b, j);
            return (
              <ellipse
                key={`${k}-${j}`}
                cx={p.x}
                cy={p.y}
                rx="3"
                ry="1.8"
                fill="#2e1a0a"
                opacity="0.75"
              />
            );
          }),
        )}
      {/* Rachaduras da terra seca */}
      {soil === "seca" && (
        <path
          d={`M${t.x - 22},${t.y + HH - 4} l10,5 l8,-3 l9,6 M${t.x + 6},${t.y + HH + 8} l9,-4 l7,4 M${t.x - 6},${t.y + 10} l5,6 l-4,5`}
          stroke={c.furrow}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {/* Beirada de grama só nos lados sem canteiro vizinho */}
      {sides.map((s, i) =>
        s.joined ? null : (
          <line
            key={`beira${i}`}
            x1={s.a.x}
            y1={s.a.y}
            x2={s.b.x}
            y2={s.b.y}
            stroke="#9fd04d"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.9"
            style={{ filter: "blur(1.5px)" }}
          />
        ),
      )}
      {ready &&
        sides.map((s, i) =>
          readyJoin[i] ? null : (
            <line
              key={`pronto${i}`}
              x1={toward(s.a, 0.04).x}
              y1={toward(s.a, 0.04).y}
              x2={toward(s.b, 0.04).x}
              y2={toward(s.b, 0.04).y}
              stroke="var(--gold)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ),
        )}
    </g>
  );
}

const ART_MAIS = (
  <img src={HUD_ART.mais} alt="" draggable={false} className="size-6 object-contain sm:size-7" />
);
const ART_MENOS = (
  <img src={HUD_ART.menos} alt="" draggable={false} className="size-6 object-contain sm:size-7" />
);
const ART_EXPANDIR = (
  <img
    src={HUD_ART.expandir}
    alt=""
    draggable={false}
    className="size-6 object-contain sm:size-7"
  />
);
const ART_OLHO = (
  <img src={HUD_ART.olho} alt="" draggable={false} className="size-6 object-contain sm:size-7" />
);

export function IsoMap({
  state,
  now,
  ghost,
  selectedId,
  pinnedId,
  pickSprites,
  onTileClick,
  canSweep,
  onSweep,
  renderBubble,
  marks,
  looks = NO_LOOKS,
  walker,
  showcase = false,
  engine = "dom",
  onEngineError,
  classicHud = false,
  hudHidden = false,
  onToggleHud,
}: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [view, setViewState] = useState<View>({ x: 0, y: 0, z: 1 });
  const viewRef = useRef(view);
  const sizeRef = useRef({ w: 0, h: 0 });
  const centerRef = useRef({ ...farmCenter(state.size), size: state.size });
  centerRef.current = { ...farmCenter(state.size), size: state.size };
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<{ col: number; row: number } | null>(null);
  /** Quadrado tocado com o dedo: brilha e some devagar. */
  const [tapped, setTapped] = useState<{ col: number; row: number; at: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    moved: boolean;
    pinch: number | null;
    /** Objetos já trabalhados neste deslize; null quando o gesto move o mapa. */
    swept: Set<string> | null;
    lastX: number;
    lastY: number;
  } | null>(null);

  // No Phaser (/sitio-beta) a câmera tem limites do terreno, elástico, embalo e zoom suave.
  const smoothRef = useRef(engine === "phaser");
  smoothRef.current = engine === "phaser";
  const animRef = useRef<number | null>(null);
  const samplesRef = useRef<{ t: number; x: number; y: number }[]>([]);
  const zoomGoal = useRef<{ z: number; px: number; py: number } | null>(null);

  // Com a mata em volta, a câmera pode se afastar mais; nos temas com cenário próprio, não.
  const forestRef = useRef(!looks.theme?.scene);
  forestRef.current = !looks.theme?.scene;
  /** Menor zoom permitido: no mapa animado, o cenário (ou a mata) tem de cobrir a tela toda. */
  const minZoom = useCallback(() => {
    const { w, h } = sizeRef.current;
    if (w === 0) return MIN_Z;
    if (!smoothRef.current) {
      // Mapa clássico (30/12/2026): dá para afastar até ver o terreno inteiro, mesmo o de 30x30
      // num celular em pé.
      const size = centerRef.current.size;
      const all = Math.min(w / (size * TILE_W * 1.08), h / (size * TILE_W * 0.54 + 260));
      return Math.min(MIN_Z, all);
    }
    return Math.min(
      MAX_Z,
      Math.max(MIN_Z, coverZoom(coverRectOf(centerRef.current.size, forestRef.current), w, h)),
    );
  }, []);
  /** Limites da câmera: o terreno à vista e a borda do cenário sempre fora da tela. */
  const rangeAt = useCallback((z: number) => {
    const { w, h } = sizeRef.current;
    const size = centerRef.current.size;
    const cover = coverRange(coverRectOf(size, forestRef.current), z, w, h);
    return { all: withinScenery(viewRange(size, z, w, h), cover), cover };
  }, []);

  const setView = useCallback(
    (v: View, mode: "hard" | "elastic" | "free" = "hard") => {
      const { w, h } = sizeRef.current;
      const z = clamp(v.z, minZoom(), MAX_Z);
      if (smoothRef.current) {
        const { all: r, cover } = rangeAt(z);
        const at = { ...v, z };
        // O elástico e o embalo podem passar do limite do terreno, mas nunca da borda do cenário.
        const next = clampView(
          mode === "free" ? at : mode === "elastic" ? rubberView(at, r) : clampView(at, r),
          cover,
        );
        viewRef.current = next;
        setViewState(next);
        return;
      }
      // O meio da tela pode ir até qualquer ponto do terreno (30/12/2026): antes o centro do
      // mapa é que não podia sair da tela, e no celular os cantos do terreno grande não chegavam.
      const next = clampView({ ...v, z }, viewRange(centerRef.current.size, z, w, h));
      viewRef.current = next;
      setViewState(next);
    },
    [minZoom, rangeAt],
  );

  const fit = useCallback(() => {
    const { w, h } = sizeRef.current;
    // O enquadramento foi pensado para 12x12; terrenos maiores aparecem um pouco mais de longe.
    const k = centerRef.current.size / 12;
    const z = clamp(
      Math.min(w / (1280 * k), (h - 230) / (640 * k)),
      Math.max(FIT_MIN_Z / k, minZoom()),
      Math.max(1.15, minZoom()),
    );
    const c = centerRef.current;
    setView({ x: w / 2 - z * c.x, y: h / 2 - z * c.y + 6, z });
  }, [minZoom, setView]);

  // Ao comprar uma expansão, reenquadra o terreno maior.
  const lastSize = useRef(state.size);
  useEffect(() => {
    if (lastSize.current === state.size) return;
    lastSize.current = state.size;
    if (sizeRef.current.w > 0) fit();
  }, [fit, state.size]);

  const zoomAt = useCallback(
    (px: number, py: number, nextZ: number) => {
      const v = viewRef.current;
      const z = clamp(nextZ, minZoom(), MAX_Z);
      const k = z / v.z;
      setView({ x: px - (px - v.x) * k, y: py - (py - v.y) * k, z });
    },
    [minZoom, setView],
  );

  const stopCamera = useCallback(() => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    animRef.current = null;
    zoomGoal.current = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  /** Roda um passo da câmera por quadro até ele dizer que acabou. */
  const runCamera = useCallback((step: (dt: number) => boolean) => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    animRef.current = null;
    // Sem quadros de animação (testes, aparelho antigo): faz tudo de uma vez.
    if (typeof requestAnimationFrame !== "function") {
      for (let i = 0; i < 600 && !step(16); i++);
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(1, now - last));
      last = now;
      if (step(dt)) {
        animRef.current = null;
        return;
      }
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, []);

  /** Zoom da rodinha e dos botões: no Phaser chega ao alvo aos poucos; no DOM, na hora. */
  const zoomTo = useCallback(
    (px: number, py: number, nextZ: number) => {
      if (!smoothRef.current) return zoomAt(px, py, nextZ);
      const z = clamp(nextZ, minZoom(), MAX_Z);
      const running = zoomGoal.current !== null;
      zoomGoal.current = { z, px, py };
      if (running) return;
      runCamera((dt) => {
        const g = zoomGoal.current;
        if (!g) return true;
        const res = zoomStep(viewRef.current, g.z, g.px, g.py, dt);
        setView(res.view);
        if (res.done) zoomGoal.current = null;
        return res.done;
      });
    },
    [minZoom, runCamera, setView, zoomAt],
  );

  /** Depois de soltar o dedo: embalo, e o elástico puxa o mapa de volta para dentro. */
  const glide = useCallback(() => {
    let vel = releaseVelocity(samplesRef.current);
    const speed = Math.hypot(vel.vx, vel.vy);
    if (speed > 3) vel = { vx: (vel.vx / speed) * 3, vy: (vel.vy / speed) * 3 };
    runCamera((dt) => {
      const v = viewRef.current;
      const res = momentumStep(v, vel, dt, rangeAt(v.z).all);
      vel = res.vel;
      setView(res.view, res.done ? "hard" : "free");
      return res.done;
    });
  }, [rangeAt, runCamera, setView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let first = true;
    const ro = new ResizeObserver(() => {
      sizeRef.current = { w: el.clientWidth, h: el.clientHeight };
      setBox(sizeRef.current);
      if (sizeRef.current.w === 0) return;
      if (first) {
        first = false;
        fit();
        setReady(true);
      } else {
        setView(viewRef.current);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, setView]);

  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const rect = el.getBoundingClientRect();
      const intensity = e.ctrlKey ? 0.01 : 0.0015;
      // A pinça do trackpad (ctrl) acompanha o dedo; a rodinha soma no alvo do zoom suave.
      const fromZ = e.ctrlKey ? viewRef.current.z : (zoomGoal.current?.z ?? viewRef.current.z);
      (e.ctrlKey ? zoomAt : zoomTo)(
        e.clientX - rect.left,
        e.clientY - rect.top,
        fromZ * Math.exp(-dy * intensity),
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, zoomTo]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = surfaceRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    return {
      wx: (clientX - (rect?.left ?? 0) - v.x) / v.z,
      wy: (clientY - (rect?.top ?? 0) - v.y) / v.z,
    };
  };

  /** Artes das peças no mundo (sem os canteiros), da frente para trás, como o Phaser desenha. */
  const spriteItems = () =>
    state.objects
      .filter((o) => o.kind !== "plot")
      .sort((a, b) => depthOf(b) - depthOf(a))
      .flatMap((o) => {
        const base = assetFor(o, now, state.witherSince, state);
        if (!base) return [];
        const key = (looks.kinds[o.kind]?.art ?? base) as AssetKey;
        const asset = ASSETS[key];
        const url = asset?.imageUrl;
        if (!url) return [];
        const { w, h } = sizeOf(o.kind);
        const b = tileTop(o.col + w, o.row + h);
        const life = alive(o, now);
        const rect: SpriteRect = {
          url,
          cx: b.x,
          bottom: b.y + asset.offsetY,
          width: TILE_W * w * asset.scale,
          flip: life ? life.flip : !!o.flip,
        };
        return [{ obj: o, rect }];
      });

  // Deixa as cópias da transparência prontas antes do primeiro toque.
  useEffect(() => {
    if (engine !== "phaser") return;
    preloadMasks(spriteItems().map((i) => i.rect.url));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, state.objects, looks]);

  const pick = (clientX: number, clientY: number) => {
    const { wx, wy } = toWorld(clientX, clientY);
    const { col, row } = worldToTile(wx, wy);
    const direct = inBounds(col, row, state.size) ? objectAt(state, col, row) : null;
    if (smoothRef.current && pickSprites) {
      // No Phaser vale o desenho: o que tem tinta sob o dedo, da frente para trás.
      const hit = spriteAt(spriteItems(), wx, wy);
      if (hit.obj) return { col: hit.obj.col, row: hit.obj.row, obj: hit.obj };
      if (!hit.unknown) return { col, row, obj: direct };
    }
    if (direct || !pickSprites) return { col, row, obj: direct };
    // Clique no "corpo" de um objeto alto (acima da sua base).
    const tall = state.objects
      .filter((o) => o.kind !== "plot")
      .sort((a, b) => depthOf(b) - depthOf(a));
    for (const o of tall) {
      const { w, h } = sizeOf(o.kind);
      const top = tileTop(o.col, o.row);
      const center = tileTop(o.col + w / 2, o.row + h / 2);
      if (
        Math.abs(wx - center.x) <= w * HW * 0.6 &&
        wy <= center.y &&
        wy >= top.y - liftOf(o.kind)
      ) {
        return { col: o.col, row: o.row, obj: o };
      }
    }
    return { col, row, obj: null };
  };

  const pinchInfo = () => {
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return null;
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  };

  /** Trabalha tudo que está no caminho entre o último ponto e o atual. */
  const sweepTo = (clientX: number, clientY: number) => {
    const g = gesture.current;
    if (!g?.swept) return;
    const dx = clientX - g.lastX;
    const dy = clientY - g.lastY;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (HH * viewRef.current.z * 0.6)));
    for (let i = 0; i <= steps; i++) {
      const x = g.lastX + (dx * i) / steps;
      const y = g.lastY + (dy * i) / steps;
      const p = pick(x, y);
      if (!p.obj || g.swept.has(p.obj.id) || !canSweep(p.obj)) continue;
      g.swept.add(p.obj.id);
      onSweep({ ...p, inBounds: true, clientX: x, clientY: y });
    }
    g.lastX = clientX;
    g.lastY = clientY;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // Tocar de novo segura o mapa que ainda deslizava.
    stopCamera();
    samplesRef.current = [{ t: performance.now(), x: e.clientX, y: e.clientY }];
    const v = viewRef.current;
    if (pointers.current.size === 1) {
      // Começar o deslize sobre algo pronto trabalha a terra; em qualquer outro lugar, move o mapa.
      const start = pick(e.clientX, e.clientY).obj;
      gesture.current = {
        startX: e.clientX,
        startY: e.clientY,
        panX: v.x,
        panY: v.y,
        moved: false,
        pinch: null,
        swept: start && canSweep(start) ? new Set() : null,
        lastX: e.clientX,
        lastY: e.clientY,
      };
    } else if (gesture.current) {
      gesture.current.moved = true;
      gesture.current.swept = null;
      gesture.current.pinch = pinchInfo()?.dist ?? null;
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!pointers.current.has(e.pointerId) || !g) {
      if (e.pointerType === "mouse") {
        const { wx, wy } = toWorld(e.clientX, e.clientY);
        const t = worldToTile(wx, wy);
        const next = inBounds(t.col, t.row, state.size) ? t : null;
        setHover((prev) => (prev?.col === next?.col && prev?.row === next?.row ? prev : next));
      }
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2) {
      const info = pinchInfo();
      if (info && g.pinch) {
        const rect = e.currentTarget.getBoundingClientRect();
        zoomAt(info.cx - rect.left, info.cy - rect.top, viewRef.current.z * (info.dist / g.pinch));
        g.pinch = info.dist;
      }
      return;
    }
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    // Só vira "arrastar" depois de alguns pixels: assim o clique nunca move o mapa.
    if (!g.moved && Math.hypot(dx, dy) > DRAG_PX) {
      g.moved = true;
      setHover(null);
    }
    if (g.moved && g.swept) sweepTo(e.clientX, e.clientY);
    else if (g.moved) {
      if (smoothRef.current) {
        const list = samplesRef.current;
        list.push({ t: performance.now(), x: e.clientX, y: e.clientY });
        if (list.length > 8) list.splice(0, list.length - 8);
      }
      setView({ ...viewRef.current, x: g.panX + dx, y: g.panY + dy }, "elastic");
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>, click: boolean) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size === 0) {
      gesture.current = null;
      if (smoothRef.current && g?.moved && !g.swept) glide();
      if (click && g && !g.moved) {
        const p = pick(e.clientX, e.clientY);
        if (e.pointerType !== "mouse") setTapped({ col: p.col, row: p.row, at: Date.now() });
        onTileClick({
          ...p,
          inBounds: inBounds(p.col, p.row, state.size),
          clientX: e.clientX,
          clientY: e.clientY,
          touch: e.pointerType !== "mouse",
        });
      }
      return;
    }
    // Sobrou um dedo depois da pinça: continua arrastando sem pular nem clicar.
    const rest = [...pointers.current.values()][0];
    if (rest && g) {
      const v = viewRef.current;
      gesture.current = {
        startX: rest.x,
        startY: rest.y,
        panX: v.x,
        panY: v.y,
        moved: true,
        pinch: null,
        swept: null,
        lastX: rest.x,
        lastY: rest.y,
      };
    }
  };

  const sorted = [...state.objects].sort((a, b) => depthOf(a) - depthOf(b));
  // Caminhos e pisos vão pintados no chão (FloorLayer), emendados entre vizinhos.
  const floorSig = state.objects
    .filter((o) => isFloor(o.kind) || o.kind === "ponte")
    .map((o) => `${o.kind}${o.col},${o.row}`)
    .join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const floors = useMemo(
    () => state.objects.filter((o) => isFloor(o.kind) || o.kind === "ponte"),
    [floorSig],
  );
  const plotSig = state.objects
    .filter((o) => o.kind === "plot")
    .map((o) => `${o.id}${o.col},${o.row}`)
    .join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const joins = useMemo(() => plotJoins(state.objects), [plotSig]);
  // Canteiros prontos: o contorno dourado vai em volta do grupo, não de cada quadrado.
  const readyPlots = new Set(
    state.objects
      .filter((o) => o.kind === "plot" && isReady(o, now, state.witherSince, state))
      .map((o) => `${o.col},${o.row}`),
  );
  const paintedFloor = (o: FarmObject) => isFloor(o.kind) && o.id !== selectedId;
  const rawSpot = hover ?? ghost?.at ?? null;
  // As máquinas não saem do mapa: perto da borda a área encosta nela.
  const spot =
    rawSpot && ghost?.check
      ? {
          col: Math.max(0, Math.min(rawSpot.col, state.size - ghost.w)),
          row: Math.max(0, Math.min(rawSpot.row, state.size - ghost.h)),
        }
      : rawSpot;
  const ghostValid =
    ghost && spot
      ? ghost.check
        ? ghost.check(spot.col, spot.row)
        : canOccupy(state, spot.col, spot.row, ghost.w, ghost.h, ghost.ignoreId)
      : false;
  const ghostBottom = ghost && spot ? tileTop(spot.col + ghost.w, spot.row + ghost.h) : null;

  const bubbleObj = pinnedId
    ? (state.objects.find((o) => o.id === pinnedId) ?? null)
    : !ghost && hover
      ? objectAt(state, hover.col, hover.row)
      : null;
  const bubbleNode = bubbleObj ? renderBubble(bubbleObj, !!pinnedId) : null;
  const bubblePos = bubbleObj
    ? (() => {
        const t = tileTop(bubbleObj.col, bubbleObj.row);
        return {
          left: view.x + view.z * t.x,
          top: view.y + view.z * (t.y - liftOf(bubbleObj.kind)),
        };
      })()
    : null;

  const zoomButton = (delta: number) => {
    const { w, h } = sizeRef.current;
    zoomTo(w / 2, h / 2, (zoomGoal.current?.z ?? viewRef.current.z) * delta);
  };

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      {/*
        Atrás de tudo, a cor média da mata (nada desfocado). No mapa animado
        a mata cobre a tela; isto só aparece no instante de abrir a tela.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#6c893b]"
        style={looks.theme && !looks.theme.scene ? { filter: looks.theme.filter } : undefined}
      />
      {engine === "phaser" && (
        <EngineGuard onError={onEngineError}>
          <Suspense fallback={null}>
            <PhaserWorld
              width={box.w}
              height={box.h}
              visible={ready}
              state={state}
              now={now}
              view={view}
              looks={looks}
              marks={marks}
              walker={walker}
              showcase={showcase}
              selectedId={selectedId}
              hover={hover}
              tapped={tapped}
              ghost={ghost}
              spot={spot}
              ghostValid={!!ghostValid}
            />
          </Suspense>
        </EngineGuard>
      )}
      <div
        ref={surfaceRef}
        data-testid="mapa"
        className="absolute inset-0 cursor-pointer touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endPointer(e, true)}
        onPointerCancel={(e) => endPointer(e, false)}
        onPointerLeave={() => setHover(null)}
      >
        {engine === "dom" && (
          <div
            className="absolute left-0 top-0 origin-top-left will-change-transform"
            style={{
              width: WORLD_W,
              height: WORLD_H,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
              visibility: ready ? "visible" : "hidden",
            }}
          >
            <Ground
              size={state.size}
              sceneUrl={looks.theme?.scene}
              sceneFilter={looks.theme?.scene ? undefined : looks.theme?.filter}
            />
            <FloorLayer objects={floors} />

            {/* Canteiros (chão) */}
            <svg
              width={WORLD_W}
              height={WORLD_H}
              className="pointer-events-none absolute left-0 top-0"
              aria-hidden="true"
            >
              {/* Piso gasto sob bichos, construções e enfeites */}
              {sorted.flatMap((o) =>
                padLayers(o).map((l, i) => (
                  <polygon
                    key={`piso-${o.id}-${i}`}
                    points={l.pts.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill={PAD_COLOR}
                    fillOpacity={l.alpha}
                  />
                )),
              )}
              {sorted
                .filter((o) => o.kind === "plot")
                .map((o) => (
                  <PlotGround
                    key={o.id}
                    obj={o}
                    join={joins.get(o.id)}
                    ready={readyPlots.has(`${o.col},${o.row}`)}
                    readyJoin={[
                      readyPlots.has(`${o.col},${o.row - 1}`),
                      readyPlots.has(`${o.col + 1},${o.row}`),
                      readyPlots.has(`${o.col},${o.row + 1}`),
                      readyPlots.has(`${o.col - 1},${o.row}`),
                    ]}
                    soil={soilOf(o, now, state.witherSince)}
                  />
                ))}
              {hover && !ghost && (
                <polygon
                  points={diamondPoints(hover.col, hover.row, 1, 1, 1)}
                  fill="white"
                  fillOpacity="0.2"
                  stroke="white"
                  strokeOpacity="0.85"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  style={{ filter: "drop-shadow(0 0 5px rgba(255,255,255,0.9))" }}
                />
              )}
              {tapped && !ghost && inBounds(tapped.col, tapped.row, state.size) && (
                <polygon
                  key={tapped.at}
                  className="tap-glow"
                  points={diamondPoints(tapped.col, tapped.row, 1, 1, 1)}
                  fill="white"
                  fillOpacity="0.25"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,0.95))" }}
                />
              )}
            </svg>

            {/* Sombras projetadas, no chão, por baixo de todos os objetos */}
            {sorted.map((o) => {
              if (o.kind === "plot" || isFloor(o.kind)) return null;
              const base = assetFor(o, now, state.witherSince, state);
              if (!base) return null;
              const key = looks.kinds[o.kind]?.art ?? base;
              const { w, h } = sizeOf(o.kind);
              const b = tileTop(o.col + w, o.row + h);
              const life = alive(o, now);
              return (
                <div
                  key={`sombra-${o.id}`}
                  className="pointer-events-none absolute"
                  style={{ left: b.x, top: b.y, zIndex: 4 }}
                >
                  <CastShadow assetKey={key} tiles={w} flip={life ? life.flip : !!o.flip} />
                </div>
              );
            })}

            {/* Objetos, do fundo para a frente */}
            {sorted.map((o) => {
              if (paintedFloor(o)) return null;
              const base = assetFor(o, now, state.witherSince, state);
              if (!base) return null;
              const look = looks.kinds[o.kind];
              const key = look?.art ?? base;
              const { w, h } = sizeOf(o.kind);
              const b = tileTop(o.col + w, o.row + h);
              const anim =
                o.id === selectedId
                  ? "animate-selected"
                  : isReady(o, now, state.witherSince, state) && !(showcase && o.kind === "plot")
                    ? "animate-ready"
                    : "";
              const life = alive(o, now);
              return (
                <div
                  key={o.id}
                  className="pointer-events-none absolute"
                  style={{ left: b.x, top: b.y, zIndex: 10 + 2 * depthOf(o) }}
                >
                  <div className="absolute bottom-0 left-0 -translate-x-1/2">
                    <div className={anim}>
                      <div className={life ? "animal-idle" : undefined} style={life?.style}>
                        <Sprite
                          assetKey={key}
                          tiles={w}
                          flip={life ? life.flip : o.flip}
                          lit={o.kind !== "plot"}
                          tint={
                            o.kind === "plot" && isWithered(o, now, state.witherSince)
                              ? WITHER_TINT
                              : look?.art
                                ? undefined
                                : look?.filter
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {walker && <WalkerDom walker={walker} />}

            {/* Mourões nos 4 cantos: a cerca fecha sem vãos */}
            {(
              [
                [0, 0, 6],
                [state.size, 0, 6],
                [0, state.size, 6],
                [state.size, state.size, 12 + 4 * state.size],
              ] as const
            ).map(([c, r, z]) => {
              const p = tileTop(c, r);
              return (
                <div
                  key={`mourao${c}_${r}`}
                  className="pointer-events-none absolute"
                  style={{ left: p.x - 8, top: p.y - 46, zIndex: z, ...CONTACT_SHADOW }}
                >
                  <CornerPost />
                </div>
              );
            })}
            {/* Cerca contínua na borda, com a porteira na frente */}
            {fenceOf(state.size).map((f) => {
              const w = f.w ?? 1;
              const b = tileTop(f.col + w, f.row + w);
              return (
                <div
                  key={f.key}
                  className="pointer-events-none absolute"
                  style={{ left: b.x, top: b.y, zIndex: f.z }}
                >
                  <div className="absolute bottom-0 left-0 -translate-x-1/2" style={CONTACT_SHADOW}>
                    <Sprite assetKey={f.asset} tiles={w} flip={!!f.flip} />
                  </div>
                </div>
              );
            })}

            {/* Avisos: regador nas plantas sem água, caixote nas construções com produção pronta */}
            {sorted.map((o) => {
              if (marks) {
                const url = marks[o.id];
                if (!url) return null;
                const { w, h } = sizeOf(o.kind);
                const b = tileTop(o.col + w, o.row + h);
                const lift = o.kind === "plot" ? HH * 2 + 10 : liftOf(o.kind) + HH * w;
                return (
                  <img
                    key={`aviso-${o.id}`}
                    src={url}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute max-w-none select-none animate-ready drop-shadow-[0_2px_0_var(--ink)]"
                    style={{ left: b.x - 15, top: b.y - lift, width: 30, zIndex: 450 }}
                  />
                );
              }
              if (hasCrow(state, o.id)) {
                const b = tileTop(o.col + 1, o.row + 1);
                return (
                  <img
                    key={`aviso-${o.id}`}
                    src={CROW_URL}
                    alt="Corvo"
                    draggable={false}
                    className="pointer-events-none absolute max-w-none select-none animate-ready"
                    style={{ left: b.x - 18, top: b.y - HH * 2 - 26, width: 36, zIndex: 450 }}
                  />
                );
              }
              const thirsty = needsWater(o, now);
              const crate =
                o.kind !== "plot" &&
                showsCrate(o.kind) &&
                isReady(o, now, state.witherSince, state);
              const eggs =
                o.kind === "galinheiro" &&
                !!o.housed?.length &&
                isReady(o, now, state.witherSince, state);
              if (thirsty) {
                // Gotinha pequena no canto de cima do canteiro: avisa sem cobrir a plantação.
                const t = tileTop(o.col, o.row);
                return (
                  <svg
                    key={`aviso-${o.id}`}
                    viewBox="0 0 12 16"
                    width="11"
                    height="15"
                    className="water-drop pointer-events-none absolute"
                    style={{ left: t.x - 5.5, top: t.y + 2, zIndex: 450 }}
                    aria-hidden="true"
                  >
                    <path
                      d="M6 1 C6 1 1 7.5 1 10.5 A5 5 0 0 0 11 10.5 C11 7.5 6 1 6 1Z"
                      fill="#4fb3f6"
                      stroke="#1d5f99"
                      strokeWidth="1.2"
                    />
                    <ellipse cx="4.3" cy="10" rx="1.2" ry="2" fill="white" opacity="0.7" />
                  </svg>
                );
              }
              const product =
                o.kind !== "plot" && isReady(o, now, state.witherSince, state)
                  ? ANIMAL_PRODUCTION[o.kind]?.icon
                  : undefined;
              const fruit = readyFruit(o, isReady(o, now, state.witherSince, state));
              const url = eggs
                ? ASSETS.ovo_ouro.imageUrl
                : crate
                  ? ASSETS.i_caixa.imageUrl
                  : (product ?? fruit ?? null);
              if (!url) return null;
              const { w, h } = sizeOf(o.kind);
              const b = tileTop(o.col + w, o.row + h);
              const size = product && !crate && !eggs ? 28 : 34;
              const lift = liftOf(o.kind) + HH * w;
              return (
                <img
                  key={`aviso-${o.id}`}
                  src={url}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute max-w-none select-none animate-ready drop-shadow-[0_2px_0_var(--ink)]"
                  style={{ left: b.x - size / 2, top: b.y - lift, width: size, zIndex: 450 }}
                />
              );
            })}

            {/* Pré-visualização de onde o objeto vai ficar */}
            {ghost && spot && (
              <svg
                width={WORLD_W}
                height={WORLD_H}
                className="pointer-events-none absolute left-0 top-0"
                style={{ zIndex: 500 }}
                aria-hidden="true"
              >
                <polygon
                  points={diamondPoints(spot.col, spot.row, ghost.w, ghost.h, 1)}
                  fill={ghostValid ? "var(--valid)" : "var(--invalid)"}
                  fillOpacity="0.45"
                  stroke={ghostValid ? "var(--valid)" : "var(--invalid)"}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {ghost && spot && !ghostValid && ASSETS.i_proibido.imageUrl && ghostBottom && (
              <img
                src={ASSETS.i_proibido.imageUrl}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none select-none"
                style={{
                  left: ghostBottom.x - 18,
                  top: ghostBottom.y - HH * ghost.h - 18,
                  width: 36,
                  zIndex: 502,
                }}
              />
            )}
            {ghost?.assetKey && ghostBottom && (
              <div
                className="pointer-events-none absolute opacity-70"
                style={{ left: ghostBottom.x, top: ghostBottom.y, zIndex: 501 }}
              >
                <div className="absolute bottom-0 left-0 -translate-x-1/2">
                  <Sprite assetKey={ghost.assetKey} tiles={ghost.w} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {looks.theme?.overlay && <ThemeOverlay kind={looks.theme.overlay} />}

      {bubbleNode && bubblePos && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-2"
          style={bubblePos}
        >
          <div className={pinnedId ? "pointer-events-auto" : ""}>{bubbleNode}</div>
        </div>
      )}

      <div
        className={`absolute right-2 z-20 flex flex-row gap-1.5 sm:right-4 ${classicHud ? "bottom-[calc(112px+env(safe-area-inset-bottom))] sm:bottom-[156px]" : "bottom-[calc(104px+env(safe-area-inset-bottom))] sm:bottom-[148px]"}`}
      >
        {[
          {
            label: "Aproximar",
            icon: classicHud ? ART_MAIS : <Plus className="size-5" />,
            run: () => zoomButton(1.25),
          },
          {
            label: "Afastar",
            icon: classicHud ? ART_MENOS : <Minus className="size-5" />,
            run: () => zoomButton(0.8),
          },
          classicHud
            ? { label: "Ver o sítio inteiro", icon: ART_EXPANDIR, run: fit }
            : { label: "Centralizar mapa", icon: <LocateFixed className="size-5" />, run: fit },
          ...(classicHud && onToggleHud
            ? [
                {
                  label: hudHidden ? "Mostrar os botões" : "Esconder os botões para ver o sítio",
                  icon: <span className={hudHidden ? "" : "opacity-90"}>{ART_OLHO}</span>,
                  run: onToggleHud,
                },
              ]
            : []),
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            aria-label={b.label}
            title={b.label}
            onClick={b.run}
            style={classicHud ? { backgroundImage: `url(${HUD_ART.botaoAzul})` } : undefined}
            className={
              classicHud
                ? "relative flex size-9 items-center justify-center rounded-[30%] bg-[length:100%_100%] bg-no-repeat drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] transition-transform hover:scale-105 active:scale-95 sm:size-11"
                : "glossy flex size-10 items-center justify-center rounded-xl border-2 border-bar-deep bg-bar text-bar-foreground transition-transform hover:scale-105 active:scale-95"
            }
          >
            <span
              className={
                classicHud ? "relative" : "relative drop-shadow-[0_1px_0_rgba(0,0,0,0.45)]"
              }
            >
              {b.icon}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
