import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { CROPS, STRUCTURES } from "@/game/data";
import { HYBRIDS } from "@/game/cross";
import {
  BONECO_ROSTO,
  FAZIONI_FARM,
  FAZIONI_HYBRID,
  FAZIONI_LOOKS,
  FAZIONI_SIZE,
  FAZIONI_WALKER,
  fazioniStats,
  isPaidPiece,
  pieceName,
  type FazioniPiece,
} from "@/game/fazioniFarm";
import { createInitialState, type FarmObject, type GameState } from "@/game/logic";
import { activeLooks } from "@/game/specials";
import { IsoMap, type TileClick } from "./IsoMap";
import { fruitUrl } from "./crossArt";

interface Props {
  now: number;
  /** Não é usado: a Fazenda do Fazioni sempre abre no mapa clássico. */
  engine?: "dom" | "phaser";
}

const PIECES = new Map(FAZIONI_FARM.map((p) => [p.id, p]));
const STATS = fazioniStats();
/** Todos os visuais pagos ligados (aqui não depende de compra: é a vitrine do jogo). */
const LOOKS = activeLooks(FAZIONI_LOOKS, FAZIONI_LOOKS);
/** Sem avisos de regar ou coletar (é só para olhar); só a fruta híbrida em cima da Estufa. */
const ESTUFA = FAZIONI_FARM.find((p) => p.kind === "estufa");
const MARKS: Record<string, string | null> = ESTUFA
  ? { [ESTUFA.id]: fruitUrl(FAZIONI_HYBRID) }
  : {};
const never = () => false;
const noop = () => {};

/** Monta a Fazenda do Fazioni como uma fazenda comum, para o mesmo mapa desenhar. */
function fazioniState(now: number): GameState {
  const objects: FarmObject[] = FAZIONI_FARM.map((p: FazioniPiece) => {
    const grow = p.crop ? CROPS[p.crop].growMs : 0;
    const produces = p.kind !== "plot" && !!STRUCTURES[p.kind].produce;
    return {
      id: p.id,
      kind: p.kind,
      col: p.col,
      row: p.row,
      flip: !!p.flip,
      crop: p.crop ?? null,
      // Plantações prontas, com os frutos à mostra (sem brilho: showcase). Nada murcha porque a
      // contagem para murchar começa em witherSince, agora.
      plantedAt: p.crop ? now - grow - 1000 : null,
      lastCollect: produces ? now : null,
      watered: true,
      ...(p.kind === "estufa"
        ? { cross: { hybrid: FAZIONI_HYBRID, startedAt: now - HYBRIDS[FAZIONI_HYBRID].growMs } }
        : {}),
    };
  });
  return { ...createInitialState(), objects, witherSince: now, size: FAZIONI_SIZE, level: 50 };
}

function label(p: FazioniPiece): string {
  const paid = isPaidPiece(p.kind);
  if (paid === "notas") return "Bicho especial, pago com Notas Verdes.";
  if (paid === "pix") return "Visual especial da loja.";
  if (p.kind === "estufa") return "Híbrida lendária, pronta para colher.";
  return "Da Fazenda do Fazioni. Só para olhar.";
}

export function FazioniFarmView({ now }: Props) {
  // O relógio anda a cada meio segundo; a fazenda é montada de novo só a cada minuto.
  const minute = Math.floor(now / 60_000);
  const farm = useMemo(() => fazioniState(minute * 60_000), [minute]);

  const click = ({ obj }: TileClick) => {
    const p = obj ? PIECES.get(obj.id) : undefined;
    if (!p) return;
    toast(pieceName(p), { id: "fazioni", description: label(p) });
  };

  const bubble = (obj: FarmObject) => {
    const p = PIECES.get(obj.id);
    if (!p) return null;
    return (
      <div className="animate-pop min-w-40 max-w-56 rounded-2xl border-2 border-wood-dark bg-card px-3 py-2 text-center shadow-lg">
        <div className="font-display text-base font-extrabold leading-tight">{pieceName(p)}</div>
        <div className="text-xs font-bold text-muted-foreground">{label(p)}</div>
      </div>
    );
  };

  // O quadro de cima pode ser fechado no X (30/12/2026, pedido do Guilherme); volta na próxima visita.
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <>
      <IsoMap
        // Sempre o mapa clássico (30/12/2026): no iPhone o mapa animado ficava vazio nesta
        // fazenda de 30x30 com tudo da loja, e ela é só para olhar.
        engine="dom"
        state={farm}
        now={now}
        ghost={null}
        selectedId={null}
        pinnedId={null}
        pickSprites
        onTileClick={click}
        canSweep={never}
        onSweep={noop}
        renderBubble={bubble}
        marks={MARKS}
        showcase
        looks={LOOKS}
        walker={FAZIONI_WALKER}
      />
      {infoOpen && (
        <aside
          aria-label="Fazenda do Fazioni"
          className="pointer-events-none absolute left-2 top-[calc(124px+env(safe-area-inset-top))] z-20 w-56 sm:left-3 sm:top-[calc(100px+env(safe-area-inset-top))] sm:w-64"
        >
          <div className="glossy pointer-events-auto relative flex items-center gap-2 rounded-2xl border-2 border-wood-dark bg-card p-2 shadow-lg">
            <button
              type="button"
              aria-label="Fechar o quadro da Fazenda do Fazioni"
              onClick={() => setInfoOpen(false)}
              className="absolute -right-2.5 -top-2.5 flex size-8 items-center justify-center rounded-full border-[3px] border-[#7a1f10] bg-gradient-to-b from-[#ff8a66] via-[#e8573a] to-[#b8381f] text-white shadow-[0_2px_0_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.45)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <X className="size-4" strokeWidth={3.5} />
            </button>
            <img
              src={BONECO_ROSTO}
              alt="Fazioni"
              draggable={false}
              className="size-16 shrink-0 object-contain sm:size-20"
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-extrabold leading-tight sm:text-base">
                Fazenda do Fazioni
              </div>
              <p className="text-[11px] font-bold leading-tight text-muted-foreground sm:text-xs">
                A fazenda modelo do Sítio: terreno máximo e tudo da loja. Só para olhar!
              </p>
              <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-extrabold sm:text-[11px]">
                <span className="rounded-full bg-muted px-1.5 py-0.5">
                  {FAZIONI_SIZE}x{FAZIONI_SIZE}
                </span>
                <span className="rounded-full bg-muted px-1.5 py-0.5">{STATS.plots} canteiros</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5">{STATS.animals} bichos</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5">{STATS.items} itens</span>
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
