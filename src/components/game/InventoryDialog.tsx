import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { STRUCTURES, type StructureId } from "@/game/data";
import { storedKinds, type GameState } from "@/game/logic";
import { ShopArt } from "./ShopArt";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { HUD_ART } from "./hudArt";

interface Props {
  open: boolean;
  state: GameState;
  onOpenChange: (open: boolean) => void;
  /** Escolhe um item do baú para colocar no terreno. */
  onPlace: (kind: StructureId) => void;
  /** Liga o modo de guardar: o próximo toque num item do terreno guarda ele. */
  onStoreMode: () => void;
}

const BTN =
  "glossy rounded-lg border-2 border-ink/40 px-2 py-1 font-display text-xs font-extrabold disabled:opacity-50";

/** Baú (inventário): itens tirados do terreno sem vender, para colocar de volta quando quiser. */
export function InventoryDialog({ open, state, onOpenChange, onPlace, onStoreMode }: Props) {
  const rows = storedKinds(state);
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[88dvh] max-w-lg overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <img src={HUD_ART.bauAberto} alt="" className="size-9 object-contain" />
            Baú
          </DialogTitle>
          <DialogDescription className="font-bold">
            Guarde itens da fazenda sem vender e coloque de volta quando quiser.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={onStoreMode}
          className={`${BTN} w-full bg-[#c98a3a] py-2 text-sm text-white`}
        >
          Guardar itens da fazenda
        </button>

        {total === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-wood-dark/40 p-4 text-center text-sm font-bold text-muted-foreground">
            O baú está vazio. Toque em Guardar itens da fazenda e depois no item do terreno.
          </p>
        ) : (
          <ul aria-label="Itens guardados" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {rows.map(({ kind, count }) => {
              const def = STRUCTURES[kind];
              return (
                <li
                  key={kind}
                  className="relative flex flex-col items-center gap-1 rounded-xl border-2 border-[#b08850] bg-[#f6e7c1] p-1.5 text-[#3b2610]"
                >
                  <span className="absolute right-1 top-1 rounded-full bg-[#7a4f22] px-1.5 text-[10px] font-black text-white">
                    x{count}
                  </span>
                  <div className="flex h-16 w-full items-end justify-center overflow-hidden">
                    <ShopArt assetKey={def.asset} tiles={def.w} zoom={def.w >= 2 ? 0.42 : 0.55} />
                  </div>
                  <span className="line-clamp-2 min-h-[2lh] text-center text-[11px] font-extrabold leading-tight">
                    {def.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlace(kind)}
                    className={`${BTN} w-full bg-[#4caf35] text-white`}
                  >
                    Colocar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
