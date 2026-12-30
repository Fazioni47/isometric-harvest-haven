import { ASSETS } from "@/config/assetsConfig";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EGGS, FOAL_CHANCE, SHELTERS, STRUCTURES, formatTime, type StructureId } from "@/game/data";
import { cycleMs, produceProgress, yieldOf, type GameState } from "@/game/logic";
import { HOUSES, capacity, headcount, isHouse, slotsOf, upgradeCost } from "@/game/houses";
import { ShopArt } from "./ShopArt";
import { CoinIcon, XpIcon } from "./icons";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

interface Props {
  state: GameState;
  shelterId: string | null;
  now: number;
  onClose: () => void;
  onHouse: (animalId: string) => void;
  onHouseAll: () => void;
  onRelease: (slot: number) => void;
  onCollect: (x: number, y: number) => void;
  /** Amplia a casa (mais vagas para bichos no sítio). */
  onExpand?: () => void;
}

const BTN =
  "glossy rounded-lg border-2 border-ink/40 px-2 py-1 font-display text-xs font-extrabold disabled:opacity-50";

/** Janela do Galinheiro e do Estábulo: vagas, recolher e soltar bichos, e a coleta com bônus. */
export function ShelterDialog({
  state,
  shelterId,
  now,
  onClose,
  onHouse,
  onHouseAll,
  onRelease,
  onCollect,
  onExpand,
}: Props) {
  const obj = shelterId ? state.objects.find((o) => o.id === shelterId) : undefined;
  const def = obj && obj.kind !== "plot" ? SHELTERS[obj.kind] : undefined;
  if (!obj || obj.kind === "plot" || !def) {
    return (
      <Dialog open={false} onOpenChange={onClose}>
        <DialogContent />
      </Dialog>
    );
  }
  const name = STRUCTURES[obj.kind].name;
  const housed = obj.housed ?? [];
  const free = def.slots - housed.length;
  const outside = state.objects.filter(
    (o) => o.kind !== "plot" && def.accepts.includes(o.kind as StructureId),
  );
  const isCoop = obj.kind === "galinheiro";
  const p = produceProgress(obj, now);
  const left = (obj.lastCollect ?? now) + cycleMs(obj) - now;
  const gain = yieldOf(obj);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[88dvh] max-w-lg overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-extrabold">{name}</DialogTitle>
          <DialogDescription className="font-bold">
            {isCoop
              ? `${def.slots} vagas para galinhas, patos, gansos, perus e avestruzes.`
              : `${def.slots} vagas para cavalos, garanhões e potrinhos.`}{" "}
            Com bichos dentro, fica pronto a cada {formatTime(def.everyMs)}.
          </DialogDescription>
        </DialogHeader>

        {isHouse(obj.kind) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-border bg-muted/50 px-3 py-2 text-sm font-bold">
            <span>
              Casa com {slotsOf(obj)} vagas · bichos no sítio: {headcount(state, obj.kind)} de{" "}
              {capacity(state, obj.kind)}
            </span>
            {onExpand && upgradeCost(obj) !== null && (
              <button
                type="button"
                disabled={state.coins < (upgradeCost(obj) ?? 0)}
                onClick={onExpand}
                className={`${BTN} inline-flex items-center gap-1 bg-accent text-accent-foreground`}
              >
                Ampliar +{HOUSES[obj.kind].step} · {upgradeCost(obj)}{" "}
                <CoinIcon className="size-3.5" />
              </button>
            )}
          </div>
        )}

        <ul className="grid grid-cols-3 gap-2">
          {Array.from({ length: def.slots }, (_, i) => {
            const kind = housed[i];
            return (
              <li
                key={i}
                className="flex flex-col items-center gap-1 rounded-2xl border-2 border-border bg-secondary p-2 text-center"
              >
                <div className="flex h-16 w-full items-end justify-center overflow-hidden">
                  {kind ? (
                    <ShopArt assetKey={STRUCTURES[kind].asset} zoom={0.55} />
                  ) : (
                    <span className="text-xs font-bold text-muted-foreground">Vaga livre</span>
                  )}
                </div>
                {kind && (
                  <>
                    <span className="text-[11px] font-extrabold leading-tight">
                      {STRUCTURES[kind].name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRelease(i)}
                      className={`${BTN} bg-secondary text-secondary-foreground`}
                    >
                      Soltar
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>

        {housed.length > 0 && (
          <div className="rounded-2xl border-2 border-gold-deep bg-muted/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-sm font-extrabold">
              Coleta: +{gain.coins} <CoinIcon className="size-4" /> +{gain.xp}{" "}
              <XpIcon className="size-4" />
            </div>
            <div className="mt-1 flex items-center justify-center gap-1 text-xs font-bold text-muted-foreground">
              {isCoop ? (
                <>
                  Bônus: Ovo Misterioso
                  {EGGS.map((e) => {
                    const url = ASSETS[`ovo_${e.tier}`].imageUrl;
                    return url ? (
                      <img key={e.tier} src={url} alt={e.name} title={e.name} className="size-5" />
                    ) : null;
                  })}
                </>
              ) : (
                <>Bônus: {Math.round(FOAL_CHANCE * 100)}% de chance de nascer um Potrinho</>
              )}
            </div>
            {p >= 1 ? (
              <button
                type="button"
                onClick={(e) => onCollect(e.clientX, e.clientY)}
                className={`${BTN} mt-2 animate-pop bg-primary px-4 py-1.5 text-sm text-primary-foreground`}
              >
                Coletar
              </button>
            ) : (
              <div className="mt-2">
                <div className="h-2.5 overflow-hidden rounded-full border border-border bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${p * 100}%` }}
                  />
                </div>
                <p className="mt-1 text-xs font-bold text-muted-foreground">
                  Pronto em {formatTime(left)}
                </p>
              </div>
            )}
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-extrabold">No terreno</h3>
            {outside.length > 0 && free > 0 && (
              <button
                type="button"
                onClick={onHouseAll}
                className={`${BTN} bg-accent text-accent-foreground`}
              >
                Recolher todos
              </button>
            )}
          </div>
          {outside.length === 0 ? (
            <p className="text-sm font-bold text-muted-foreground">
              {isCoop
                ? "Nenhuma ave solta. Compre aves na loja, aba Animais."
                : "Nenhum cavalo solto. Compre cavalos na loja, aba Animais."}
            </p>
          ) : (
            <ul className="space-y-1">
              {outside.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-secondary px-2 py-1"
                >
                  <span className="text-sm font-bold">
                    {STRUCTURES[o.kind as StructureId].name}
                  </span>
                  <button
                    type="button"
                    disabled={free <= 0}
                    onClick={() => onHouse(o.id)}
                    className={`${BTN} bg-primary text-primary-foreground`}
                  >
                    {free > 0 ? "Recolher" : "Sem vaga"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
