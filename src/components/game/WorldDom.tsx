import { memo, useMemo, type ReactNode } from "react";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { MATA } from "@/config/sitioArt";
import { ANIMAL_PRODUCTION } from "@/game/data";
import { hasYard, isFloor } from "@/game/floors";
import { HH, HW, TILE_W, WORLD_H, WORLD_W, diamondPoints, farmCenter, tileTop } from "@/game/iso";
import { isWithered, needsWater, sizeOf, type FarmObject, type GameState } from "@/game/logic";
import type { Looks } from "@/game/specials";
import type { Walker } from "@/game/fazioniFarm";
import {
  CROW_URL,
  LIGHT,
  PAD_COLOR,
  SCENERY_CENTER,
  SOIL_COLORS,
  WITHER_TINT,
  alive,
  assetFor,
  depthOf,
  fenceOf,
  fishingSpot,
  footLift,
  forestRect,
  hasCrow,
  isReady,
  liftOf,
  padLayers,
  plotJoins,
  sceneryH,
  sceneryW,
  showsCrate,
  soilOf,
  type PlotJoin,
  type Soil,
} from "@/game/worldLook";
import { readyFruit } from "./crossArt";
import { FloorLayer } from "./FloorLayer";
import { Sprite } from "./Sprite";
import { WalkerDom } from "./WalkerDom";
import { LevelFlag } from "./LevelFlag";
import { levelOf } from "@/game/levels";
import { useBaked } from "@/game/artBake";

/** Mata em volta e o cenário pintado do Guilherme por baixo do terreno. */
const Ground = memo(function Ground({
  size,
  sceneFilter,
  sceneUrl,
}: {
  size: number;
  sceneFilter?: string | undefined;
  sceneUrl?: string | undefined;
}) {
  const center = farmCenter(size);
  const SCENERY_W = sceneryW(size);
  const SCENERY_H = sceneryH(size);
  const scenery = ASSETS.fundo;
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
    </>
  );
});

/** Placa do laguinho da pescaria no fundo: mostra onde tocar e abre a pescaria. */
const FishingSign = memo(function FishingSign({
  size,
  onOpen,
}: {
  size: number;
  onOpen: () => void;
}) {
  const s = fishingSpot(size);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border-4 border-wood-dark bg-card px-5 py-2 font-display text-[30px] font-extrabold leading-none text-foreground shadow-lg"
      style={{ left: s.x, top: s.y - s.ry * 0.8 }}
    >
      🎣 Pescar
    </button>
  );
});

const NO_JOIN: PlotJoin = [false, false, false, false];

/**
 * Canteiro cavado no gramado: terra escura com sulcos, sombra por dentro da borda e uma beirada
 * suave de grama, sem o "bloco" de terra por baixo.
 */
const PlotGround = memo(function PlotGround({
  col,
  row,
  ready,
  readyNeighbors,
  soil,
  join = NO_JOIN,
}: {
  col: number;
  row: number;
  ready: boolean;
  /** Lados com canteiro vizinho também pronto, um bit por lado na ordem de PlotJoin. */
  readyNeighbors: number;
  soil: Soil;
  join?: PlotJoin | undefined;
}) {
  const c = SOIL_COLORS[soil];
  const t = tileTop(col, row);
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
  });
  // Vértices do losango inteiro: canteiros vizinhos se emendam numa roça só, sem grama no meio.
  const T = t;
  const R = tileTop(col + 1, row);
  const B = tileTop(col + 1, row + 1);
  const L = tileTop(col, row + 1);
  const V = [T, R, B, L];
  const pts = diamondPoints(col, row, 1, 1, -0.5);
  const sides = [0, 1, 2, 3].map((i) => ({ a: V[i]!, b: V[(i + 1) % 4]!, joined: join[i]! }));
  const toward = (p: { x: number; y: number }, k: number) => lerp(p, { x: t.x, y: t.y + HH }, k);
  return (
    <g>
      <polygon points={pts} fill={c.base} />
      {/* Sombra nas paredes de cima (a terra fica mais funda que a grama), só onde não há vizinho */}
      {sides
        .slice(0, 1)
        .concat(sides.slice(3))
        .map((s, i) =>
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
          (readyNeighbors >> i) & 1 ? null : (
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
});

/** Desfoque da sombra projetada, em pontos da tela. */
const SHADOW_BLUR = 1.5;

/**
 * Sombra projetada no estilo DOM: a mesma imagem, preta, achatada e inclinada para a direita.
 * A silhueta desfocada vem pintada pronta (artBake); a imagem sobra `pad` pontos em cada lado
 * para caber o desfoque, e o ponto de giro continua no pé da arte.
 */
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
  const width = TILE_W * tiles * (a?.scale ?? 1);
  const lift = footLift(assetKey, tiles);
  const baked = useBaked(
    a?.imageUrl
      ? {
          kind: "sombra",
          url: a.imageUrl,
          width,
          alpha: LIGHT.shadowAlpha,
          blur: SHADOW_BLUR,
          lift,
        }
      : null,
  );
  if (!a?.imageUrl) return null;
  const deg = (Math.atan(LIGHT.skew) * 180) / Math.PI;
  return (
    <div data-sombra={assetKey} className="absolute bottom-0 left-0">
      {baked && (
        <img
          src={baked.url}
          alt=""
          draggable={false}
          className="absolute left-0 block max-w-none select-none"
          style={{
            bottom: -baked.pad,
            width: width + 2 * baked.pad,
            height: "auto",
            transformOrigin: `50% calc(100% - ${lift + baked.pad}px)`,
            transform: `translate(-50%, ${a.offsetY}px) skewX(-${deg.toFixed(1)}deg) scaleY(${LIGHT.flat}) scaleX(${flip ? -1 : 1})`,
          }}
        />
      )}
    </div>
  );
}

/** Sombra de contato: tudo que fica em pé parece apoiado na grama. */
const CONTACT = { dx: 4, dy: 5, blur: 1.5, color: "rgba(0,0,0,0.3)" } as const;
const CONTACT_SHADOW = {
  filter: `drop-shadow(${CONTACT.dx}px ${CONTACT.dy}px ${CONTACT.blur * 2}px ${CONTACT.color})`,
};

/**
 * Pedaço da cerca com a sombra de contato já pintada na imagem (artBake), em vez de um
 * drop-shadow em cada pedaço; até ficar pronta, aparece a cerca sem a sombra.
 */
function FencePiece({
  assetKey,
  tiles,
  flip,
}: {
  assetKey: AssetKey;
  tiles: number;
  flip: boolean;
}) {
  const a = ASSETS[assetKey];
  const width = TILE_W * tiles * a.scale;
  const baked = useBaked(
    a.imageUrl ? { kind: "contato", url: a.imageUrl, width, flip, ...CONTACT } : null,
  );
  if (!baked) return <Sprite assetKey={assetKey} tiles={tiles} flip={flip} />;
  return (
    <img
      src={baked.url}
      alt=""
      draggable={false}
      className="block max-w-none select-none"
      style={{
        width: width + 2 * baked.pad,
        height: "auto",
        transform: `translateY(${a.offsetY + baked.pad}px)`,
      }}
    />
  );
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

/** Piso de grama gasta sob bichos, construções e enfeites. Muda só quando algo sai do lugar. */
const Pads = memo(function Pads({ objects }: { objects: FarmObject[] }) {
  return (
    <>
      {objects.flatMap((o) =>
        padLayers(o).map((l, i) => (
          <polygon
            key={`piso-${o.id}-${i}`}
            points={l.pts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill={PAD_COLOR}
            fillOpacity={l.alpha}
          />
        )),
      )}
    </>
  );
});

/** Cerca contínua na borda, com a porteira na frente, e os mourões nos 4 cantos. */
const Fence = memo(function Fence({ size }: { size: number }) {
  const posts = [
    [0, 0, 6],
    [size, 0, 6],
    [0, size, 6],
    [size, size, 12 + 4 * size],
  ] as const;
  return (
    <>
      {posts.map(([c, r, z]) => {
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
      {fenceOf(size).map((f) => {
        const w = f.w ?? 1;
        const b = tileTop(f.col + w, f.row + w);
        return (
          <div
            key={f.key}
            className="pointer-events-none absolute"
            style={{ left: b.x, top: b.y, zIndex: f.z }}
          >
            <div className="absolute bottom-0 left-0 -translate-x-1/2">
              <FencePiece assetKey={f.asset} tiles={w} flip={!!f.flip} />
            </div>
          </div>
        );
      })}
    </>
  );
});

/** Um objeto em pé no mapa (planta, bicho, construção, enfeite), apoiado no pé do seu losango. */
const WorldObject = memo(function WorldObject({
  left,
  top,
  zIndex,
  anim,
  idleDuration,
  idleDelay,
  assetKey,
  tiles,
  flip,
  lit,
  tint,
}: {
  left: number;
  top: number;
  zIndex: number;
  anim: string;
  /** Bicho solto: ritmo próprio da respiração (animal-idle). */
  idleDuration?: string | undefined;
  idleDelay?: string | undefined;
  assetKey: AssetKey;
  tiles: number;
  flip: boolean;
  lit: boolean;
  tint?: string | undefined;
}) {
  const idle = idleDuration !== undefined;
  return (
    <div className="pointer-events-none absolute" style={{ left, top, zIndex }}>
      <div className="absolute bottom-0 left-0 -translate-x-1/2">
        <div className={anim}>
          <div
            className={idle ? "animal-idle" : undefined}
            style={
              idle ? { animationDuration: idleDuration, animationDelay: idleDelay } : undefined
            }
          >
            <Sprite assetKey={assetKey} tiles={tiles} flip={flip} lit={lit} tint={tint} />
          </div>
        </div>
      </div>
    </div>
  );
});

/** Sombra projetada de um objeto, no chão, por baixo de todos os objetos. */
const WorldShadow = memo(function WorldShadow({
  left,
  top,
  assetKey,
  tiles,
  flip,
}: {
  left: number;
  top: number;
  assetKey: AssetKey;
  tiles: number;
  flip: boolean;
}) {
  return (
    <div className="pointer-events-none absolute" style={{ left, top, zIndex: 4 }}>
      <CastShadow assetKey={assetKey} tiles={tiles} flip={flip} />
    </div>
  );
});

const MARK_CLASS = "pointer-events-none absolute max-w-none select-none animate-ready";

/** Aviso que pula em cima de um objeto: caixote, produto, fruta, corvo ou ícone do vizinho. */
const Mark = memo(function Mark({
  src,
  alt = "",
  left,
  top,
  width,
  outline = true,
}: {
  src: string;
  alt?: string;
  left: number;
  top: number;
  width: number;
  /** Contorno escuro embaixo (todos menos o corvo). */
  outline?: boolean;
}) {
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={outline ? `${MARK_CLASS} drop-shadow-[0_2px_0_var(--ink)]` : MARK_CLASS}
      style={{ left, top, width, zIndex: 450 }}
    />
  );
});

/** Gotinha pequena no canto de cima do canteiro sem água: avisa sem cobrir a plantação. */
const WaterDrop = memo(function WaterDrop({ left, top }: { left: number; top: number }) {
  return (
    <svg
      viewBox="0 0 12 16"
      width="11"
      height="15"
      className="water-drop pointer-events-none absolute"
      style={{ left, top, zIndex: 450 }}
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
});

/** Plaquinha de obra (evolução em andamento, levels.ts), desenhada aqui para não baixar imagem. */
const WorkSign = memo(function WorkSign({ left, top }: { left: number; top: number }) {
  return (
    <svg
      viewBox="0 0 28 30"
      width="26"
      height="28"
      className="pointer-events-none absolute animate-ready"
      style={{ left, top, zIndex: 450 }}
      aria-label="Em obra"
    >
      <rect x="12.5" y="18" width="3" height="11" rx="1" fill="#7a4a22" stroke="#3b2410" />
      <path d="M14 1.5 26.5 14 14 26.5 1.5 14Z" fill="#ffc83d" stroke="#3b2410" strokeWidth="1.6" />
      <path d="M9 18.5 15.5 12" stroke="#3b2410" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13.2 8.8 18.8 14.4 20.6 12.6 15 7Z" fill="#3b2410" />
    </svg>
  );
});

/** Aviso de um objeto, ou nada. */
function markOf(
  o: FarmObject,
  state: GameState,
  now: number,
  ready: boolean,
  marks: Record<string, string | null> | undefined,
): ReactNode {
  const { w, h } = sizeOf(o.kind);
  const b = tileTop(o.col + w, o.row + h);
  const key = `aviso-${o.id}`;
  if (marks) {
    const url = marks[o.id];
    if (!url) return null;
    const lift = o.kind === "plot" ? HH * 2 + 10 : liftOf(o.kind) + HH * w;
    return <Mark key={key} src={url} left={b.x - 15} top={b.y - lift} width={30} />;
  }
  if (hasCrow(state, o.id)) {
    const c = tileTop(o.col + 1, o.row + 1);
    return (
      <Mark
        key={key}
        src={CROW_URL}
        alt="Corvo"
        left={c.x - 18}
        top={c.y - HH * 2 - 26}
        width={36}
        outline={false}
      />
    );
  }
  if (needsWater(o, now)) {
    const t = tileTop(o.col, o.row);
    return <WaterDrop key={key} left={t.x - 5.5} top={t.y + 2} />;
  }
  if (o.obra !== undefined && o.obra > now && !ready) {
    const lift = liftOf(o.kind) + HH * w;
    return <WorkSign key={key} left={b.x - 13} top={b.y - lift} />;
  }
  const crate = o.kind !== "plot" && showsCrate(o.kind) && ready;
  const eggs = o.kind === "galinheiro" && !!o.housed?.length && ready;
  const product = o.kind !== "plot" && ready ? ANIMAL_PRODUCTION[o.kind]?.icon : undefined;
  const url = eggs
    ? ASSETS.ovo_ouro.imageUrl
    : crate
      ? ASSETS.i_caixa.imageUrl
      : (product ?? readyFruit(o, ready) ?? null);
  if (!url) return null;
  const size = product && !crate && !eggs ? 28 : 34;
  const lift = liftOf(o.kind) + HH * w;
  return <Mark key={key} src={url} left={b.x - size / 2} top={b.y - lift} width={size} />;
}

interface WorldProps {
  state: GameState;
  now: number;
  selectedId: string | null;
  looks: Looks;
  marks?: Record<string, string | null> | undefined;
  walker?: Walker | undefined;
  showcase: boolean;
  onFishing?: (() => void) | undefined;
}

/**
 * O mundo do mapa clássico: cenário, chão pintado, canteiros, sombras, objetos, cerca e avisos.
 *
 * Fica separado da câmera (IsoMap) e é memo: arrastar, dar zoom ou passar o mouse não redesenha
 * nada daqui, e no relógio de meio segundo cada peça só se redesenha se o que ela mostra mudou.
 * Antes o React refazia o mapa inteiro a cada movimento do dedo (31/12/2026).
 */
export const WorldDom = memo(function WorldDom({
  state,
  now,
  selectedId,
  looks,
  marks,
  walker,
  showcase,
  onFishing,
}: WorldProps) {
  const { objects } = state;
  const sorted = useMemo(() => [...objects].sort((a, b) => depthOf(a) - depthOf(b)), [objects]);
  // Caminhos e pisos vão pintados no chão (FloorLayer), emendados entre vizinhos.
  const floorSig = objects
    .filter((o) => isFloor(o.kind) || o.kind === "ponte" || hasYard(o.kind))
    .map((o) => `${o.kind}${o.col},${o.row}`)
    .join("|");
  const floors = useMemo(
    () => objects.filter((o) => isFloor(o.kind) || o.kind === "ponte" || hasYard(o.kind)),
    // Só muda quando algum pedaço de chão muda, não a cada colheita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floorSig],
  );
  const plotSig = objects
    .filter((o) => o.kind === "plot")
    .map((o) => `${o.id}${o.col},${o.row}`)
    .join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const joins = useMemo(() => plotJoins(objects), [plotSig]);

  // Uma passada só por objeto: o que está pronto e qual desenho usa agora.
  const items = sorted.map((o) => {
    const ready = isReady(o, now, state, state);
    const base = assetFor(o, now, state, state);
    const look = looks.kinds[o.kind];
    const { w, h } = sizeOf(o.kind);
    return {
      o,
      ready,
      base,
      look,
      w,
      foot: tileTop(o.col + w, o.row + h),
      life: alive(o, now),
    };
  });
  // Canteiros prontos: o contorno dourado vai em volta do grupo, não de cada quadrado.
  const readyPlots = new Set(
    items.filter((i) => i.o.kind === "plot" && i.ready).map((i) => `${i.o.col},${i.o.row}`),
  );
  const isReadyPlot = (c: number, r: number) => readyPlots.has(`${c},${r}`);

  return (
    <>
      <Ground
        size={state.size}
        sceneUrl={looks.theme?.scene}
        sceneFilter={looks.theme?.scene ? undefined : looks.theme?.filter}
      />
      {onFishing && <FishingSign size={state.size} onOpen={onFishing} />}
      <FloorLayer objects={floors} />

      {/* Canteiros e piso gasto (chão) */}
      <svg
        width={WORLD_W}
        height={WORLD_H}
        className="pointer-events-none absolute left-0 top-0"
        aria-hidden="true"
      >
        <Pads objects={sorted} />
        {items.map(({ o, ready }) =>
          o.kind === "plot" ? (
            <PlotGround
              key={o.id}
              col={o.col}
              row={o.row}
              join={joins.get(o.id)}
              ready={ready}
              readyNeighbors={
                (isReadyPlot(o.col, o.row - 1) ? 1 : 0) |
                (isReadyPlot(o.col + 1, o.row) ? 2 : 0) |
                (isReadyPlot(o.col, o.row + 1) ? 4 : 0) |
                (isReadyPlot(o.col - 1, o.row) ? 8 : 0)
              }
              soil={soilOf(o, now, state)}
            />
          ) : null,
        )}
      </svg>

      {items.map(({ o, base, look, w, foot, life }) =>
        o.kind === "plot" || isFloor(o.kind) || !base ? null : (
          <WorldShadow
            key={`sombra-${o.id}`}
            left={foot.x}
            top={foot.y}
            assetKey={look?.art ?? base}
            tiles={w}
            flip={life ? life.flip : !!o.flip}
          />
        ),
      )}

      {/* Objetos, do fundo para a frente (o chão pintado só aparece aqui quando selecionado) */}
      {items.map(({ o, ready, base, look, w, foot, life }) => {
        if (!base || (isFloor(o.kind) && o.id !== selectedId)) return null;
        const anim =
          o.id === selectedId
            ? "animate-selected"
            : ready && !(showcase && o.kind === "plot")
              ? "animate-ready"
              : "";
        return (
          <WorldObject
            key={o.id}
            left={foot.x}
            top={foot.y}
            zIndex={10 + 2 * depthOf(o)}
            anim={anim}
            idleDuration={life?.style.animationDuration}
            idleDelay={life?.style.animationDelay}
            assetKey={look?.art ?? base}
            tiles={w}
            flip={life ? life.flip : !!o.flip}
            lit={o.kind !== "plot"}
            tint={
              o.kind === "plot" && isWithered(o, now, state)
                ? WITHER_TINT
                : look?.art
                  ? undefined
                  : look?.filter
            }
          />
        );
      })}

      {walker && <WalkerDom walker={walker} />}
      <Fence size={state.size} />

      {/* Avisos: regador nas plantas sem água, caixote nas construções com produção pronta */}
      {items.map(({ o, ready }) => markOf(o, state, now, ready, marks))}
      {/* Bandeirinha dos níveis 4 a 10 (levels.ts), no canto de cima à esquerda da construção */}
      {items.map(({ o }) => {
        if (o.kind === "plot" || levelOf(o) < 4) return null;
        // Fincada no chão, no meio da borda da frente à esquerda.
        const { w, h } = sizeOf(o.kind);
        const b = tileTop(o.col + w, o.row + h);
        return (
          <LevelFlag
            key={`nivel-${o.id}`}
            level={levelOf(o)}
            left={b.x - HW * w * 0.5 - 4}
            top={b.y - HH * w * 0.5 - 34}
            size={28}
          />
        );
      })}
    </>
  );
});
