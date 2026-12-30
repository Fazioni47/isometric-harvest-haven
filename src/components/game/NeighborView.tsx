import { useMemo, useState } from "react";
import { ASSETS } from "@/config/assetsConfig";
import {
  CROPS,
  HELPS_MAX,
  HELP_COINS,
  HELP_XP,
  NEIGHBOR_FARM,
  STRUCTURES,
  formatTime,
  type NeighborPiece,
} from "@/game/data";
import {
  canHelp,
  createInitialState,
  helpNextIn,
  helpsNow,
  type FarmObject,
  type GameState,
} from "@/game/logic";
import { IsoMap, type TileClick } from "./IsoMap";

interface Props {
  state: GameState;
  now: number;
  onHelp: (pieceId: string, x: number, y: number) => void;
  engine?: "dom" | "phaser";
}

const PIECES = new Map(NEIGHBOR_FARM.map((p) => [p.id, p]));
const noop = () => {};

/** Monta a fazenda do Zé como uma fazenda comum, para o mesmo mapa desenhar. */
function neighborState(now: number, helped: string[]): GameState {
  const objects: FarmObject[] = NEIGHBOR_FARM.map((p: NeighborPiece) => {
    const grow = p.crop ? CROPS[p.crop].growMs : 0;
    // A plantação regada cresce um pouco na hora: dá para ver a ajuda.
    const grown = Math.min(0.95, (p.grown ?? 0) + (helped.includes(p.id) ? 0.3 : 0));
    return {
      id: p.id,
      kind: p.kind,
      col: p.col,
      row: p.row,
      flip: !!p.flip,
      crop: p.crop ?? null,
      plantedAt: p.crop ? now - grown * grow : null,
      lastCollect: p.kind !== "plot" && STRUCTURES[p.kind].produce ? now : null,
      watered: true,
    };
  });
  return { ...createInitialState(), objects, witherSince: now, size: 12 };
}

export function NeighborView({ state, now, onHelp, engine = "dom" }: Props) {
  // Se o mapa animado falhar neste aparelho, a visita cai no mapa clássico em vez de ficar vazia.
  const [engineFailed, setEngineFailed] = useState(false);
  const helped = state.neighbor.helpedIds;
  // O relógio anda a cada meio segundo; a fazenda só muda quando alguém ajuda.
  const minute = Math.floor(now / 60_000);
  const farm = useMemo(() => neighborState(minute * 60_000, helped), [minute, helped]);
  const { helps } = helpsNow(state, now);
  const next = helpNextIn(state, now);
  const marks = useMemo(() => {
    const url = ASSETS.i_vizinho.imageUrl;
    const out: Record<string, string | null> = {};
    for (const p of NEIGHBOR_FARM) out[p.id] = canHelp(p) && !helped.includes(p.id) ? url : null;
    return out;
  }, [helped]);

  const click = ({ obj, clientX, clientY }: TileClick) => {
    if (obj) onHelp(obj.id, clientX, clientY);
  };
  const canSweep = (obj: FarmObject) => {
    const p = PIECES.get(obj.id);
    return !!p && canHelp(p) && !helped.includes(obj.id) && helps > 0;
  };

  const bubble = (obj: FarmObject) => {
    const p = PIECES.get(obj.id);
    if (!p) return null;
    const name = p.crop
      ? `${CROPS[p.crop].name} do Zé`
      : `${STRUCTURES[p.kind as keyof typeof STRUCTURES]?.name ?? ""} do Zé`;
    let sub = "Só para enfeitar.";
    if (canHelp(p)) {
      const verb = p.kind === "plot" ? "regar" : "alimentar";
      sub = helped.includes(p.id)
        ? "Você já ajudou aqui nesta rodada."
        : `Toque para ${verb}: +${HELP_COINS} moedas e +${HELP_XP} XP`;
    }
    return (
      <div className="animate-pop min-w-40 max-w-56 rounded-2xl border-2 border-wood-dark bg-card px-3 py-2 text-center shadow-lg">
        <div className="font-display text-base font-extrabold leading-tight">{name}</div>
        <div className="text-xs font-bold text-muted-foreground">{sub}</div>
      </div>
    );
  };

  return (
    <>
      <IsoMap
        engine={engineFailed ? "dom" : engine}
        onEngineError={() => setEngineFailed(true)}
        state={farm}
        now={now}
        ghost={null}
        selectedId={null}
        pinnedId={null}
        pickSprites
        onTileClick={click}
        canSweep={canSweep}
        onSweep={click}
        renderBubble={bubble}
        marks={marks}
      />
      <aside
        aria-label="Fazenda do Fazendeiro Zé"
        className="pointer-events-none absolute left-2 top-[calc(124px+env(safe-area-inset-top))] z-20 w-56 sm:left-3 sm:top-[calc(100px+env(safe-area-inset-top))] sm:w-64"
      >
        <div className="glossy pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-wood-dark bg-card p-2 shadow-lg">
          {ASSETS.ze.imageUrl && (
            <img
              src={ASSETS.ze.imageUrl}
              alt="Fazendeiro Zé"
              draggable={false}
              className="size-16 shrink-0 object-contain sm:size-20"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-display text-sm font-extrabold leading-tight sm:text-base">
              Fazenda do Zé
            </div>
            <p className="text-[11px] font-bold leading-tight text-muted-foreground sm:text-xs">
              Oi, vizinho! Me dá uma mão com as plantas e os bichos?
            </p>
            <div className="mt-1 flex items-center gap-1 text-xs font-extrabold">
              <span>
                Ajudas {helps}/{HELPS_MAX}
              </span>
              {next > 0 && (
                <span className="font-bold text-muted-foreground">· +1 em {formatTime(next)}</span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1">
              {Array.from({ length: HELPS_MAX }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 flex-1 rounded-full ${i < helped.length ? "bg-primary" : "bg-muted"}`}
                />
              ))}
              {ASSETS.i_presente_aberto.imageUrl && (
                <img
                  src={ASSETS.i_presente_aberto.imageUrl}
                  alt="Bônus ao completar 5 ajudas"
                  title="Bônus ao completar 5 ajudas"
                  className="size-5 object-contain"
                />
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
