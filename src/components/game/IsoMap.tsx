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
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { HUD_ART } from "./hudArt";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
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
import { canOccupy, objectAt, sizeOf, type FarmObject, type GameState } from "@/game/logic";
import { alive, assetFor, depthOf, forestRect, liftOf, sceneryRect } from "@/game/worldLook";
import { ThemeOverlay } from "./ThemeOverlay";
import { NO_LOOKS, type Looks } from "@/game/specials";
import type { Walker } from "@/game/fazioniFarm";
import { Sprite } from "./Sprite";
import { WorldDom } from "./WorldDom";
import { KeepOnScreen } from "./KeepOnScreen";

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
  /** Placa "Pescar" no laguinho do fundo (só na fazenda do jogador): abre a pescaria. */
  onFishing?: (() => void) | undefined;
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
const coverRectOf = (size: number, forest: boolean) =>
  forest ? forestRect(size) : sceneryRect(size);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
  onFishing,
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
        const base = assetFor(o, now, state, state);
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
    // Botões dentro do mundo (como a placa Pescar) recebem o próprio clique: prender o ponteiro
    // no mapa mandaria o clique do mouse para o mapa, e a placa não abriria no computador.
    if ((e.target as HTMLElement).closest("button")) return;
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
            <WorldDom
              state={state}
              now={now}
              selectedId={selectedId}
              looks={looks}
              marks={marks}
              walker={walker}
              showcase={showcase}
              onFishing={onFishing}
            />
            {/* Quadrado sob o mouse e quadrado tocado: por cima do chão, por baixo das sombras */}
            {((hover && !ghost) ||
              (tapped && !ghost && inBounds(tapped.col, tapped.row, state.size))) && (
              <svg
                width={WORLD_W}
                height={WORLD_H}
                className="pointer-events-none absolute left-0 top-0"
                aria-hidden="true"
              >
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
            )}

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
          {/* Fica dentro da tela e abaixo do painel do dinheiro, mesmo com o objeto na beirada. */}
          <KeepOnScreen minTop={48} className={pinnedId ? "pointer-events-auto" : ""}>
            {bubbleNode}
          </KeepOnScreen>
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
