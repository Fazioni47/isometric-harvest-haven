import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatTime } from "@/game/data";
import {
  HYBRIDS,
  HYBRID_ORDER,
  hintFor,
  isHybrid,
  parentName,
  recipeFor,
  type HybridId,
  type ParentId,
} from "@/game/cross";
import {
  crossBookOf,
  crossGrowMs,
  crossParents,
  crossProgress,
  timesHarvested,
  type GameState,
} from "@/game/logic";
import { levelOf, nextLevel } from "@/game/levels";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { ShopArt } from "./ShopArt";
import { fruitUrl } from "./crossArt";
import { CoinIcon, XpIcon } from "./icons";

interface Props {
  state: GameState;
  estufaId: string | null;
  now: number;
  onClose: () => void;
  onStart: (a: ParentId, b: ParentId) => void;
  onCollect: (x: number, y: number) => void;
  /** Abre a janela de evoluir a Estufa. */
  onUpgrade?: () => void;
}

const BTN =
  "glossy rounded-lg border-2 border-ink/40 px-2 py-1 font-display text-xs font-extrabold disabled:opacity-50";

/** Desenho de uma planta: a fruta, para as híbridas, ou a planta crescida, para as comuns. */
function PlantIcon({ id, hidden = false }: { id: ParentId; hidden?: boolean }) {
  if (isHybrid(id))
    return (
      <img
        src={fruitUrl(id)}
        alt=""
        draggable={false}
        className="h-12 w-12 object-contain"
        style={hidden ? { filter: "brightness(0)", opacity: 0.3 } : undefined}
      />
    );
  return (
    <div className="flex h-12 w-12 items-end justify-center">
      <ShopArt assetKey={`${id}_4`} zoom={0.5} />
    </div>
  );
}

/** Janela da Estufa do Cruzamento: cruzar duas plantas e o álbum das híbridas. */
export function EstufaDialog({
  state,
  estufaId,
  now,
  onClose,
  onStart,
  onCollect,
  onUpgrade,
}: Props) {
  const [tab, setTab] = useState<"cruzar" | "album">("cruzar");
  const [pick, setPick] = useState<ParentId[]>([]);
  useEffect(() => {
    setPick([]);
    setTab("cruzar");
  }, [estufaId]);

  const obj = estufaId ? state.objects.find((o) => o.id === estufaId) : undefined;
  if (!obj || obj.kind !== "estufa") {
    return (
      <Dialog open={false} onOpenChange={onClose}>
        <DialogContent />
      </Dialog>
    );
  }
  const book = crossBookOf(state);
  const parents = crossParents(state);
  const [a, b] = pick;
  const recipe = a && b ? recipeFor(a, b) : null;
  const known = (id: HybridId) => book.found.includes(id);

  const toggle = (id: ParentId) =>
    setPick((cur) => (cur.includes(id) ? cur.filter((p) => p !== id) : [...cur, id].slice(-2)));

  const growing = obj.cross;
  const p = crossProgress(obj, now);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[88dvh] max-w-lg overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="pr-12 font-display text-2xl font-extrabold">
            Estufa do Cruzamento
          </DialogTitle>
          <DialogDescription className="font-bold">
            Junte duas plantas que você já colheu e descubra plantas híbridas, que rendem mais.
          </DialogDescription>
        </DialogHeader>
        {onUpgrade && (
          <button
            type="button"
            onClick={onUpgrade}
            className="glossy self-start rounded-lg border-2 border-ink/40 bg-accent px-2.5 py-1 font-display text-xs font-extrabold text-accent-foreground"
          >
            Nível {levelOf(obj)}
            {nextLevel(obj)
              ? obj.obra !== undefined && obj.obra > now
                ? " · em obra"
                : " · Evoluir"
              : " · máximo"}
          </button>
        )}

        <div className="flex gap-2">
          {(
            [
              ["cruzar", "Cruzar"],
              ["album", `Álbum ${book.found.length}/${HYBRID_ORDER.length}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`${BTN} flex-1 py-1.5 text-sm ${
                tab === id ? "bg-primary text-primary-foreground" : "bg-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "cruzar" && growing && (
          <div className="rounded-2xl border-2 border-gold-deep bg-muted/50 p-3 text-center">
            <div className="flex justify-center">
              <PlantIcon id={growing.hybrid} hidden={!known(growing.hybrid) && p < 1} />
            </div>
            <p className="font-display text-lg font-extrabold">
              {known(growing.hybrid) || p >= 1 ? HYBRIDS[growing.hybrid].name : "Planta misteriosa"}
            </p>
            <p className="flex items-center justify-center gap-1 text-sm font-bold">
              Colheita: +{HYBRIDS[growing.hybrid].coins} <CoinIcon className="size-4" /> +
              {HYBRIDS[growing.hybrid].xp} <XpIcon className="size-4" />
            </p>
            {p >= 1 ? (
              <button
                type="button"
                onClick={(e) => onCollect(e.clientX, e.clientY)}
                className={`${BTN} mt-2 animate-pop bg-primary px-4 py-1.5 text-sm text-primary-foreground`}
              >
                Colher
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
                  Pronta em {formatTime(growing.startedAt + crossGrowMs(obj) - now)}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "cruzar" && !growing && (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2">
              {[0, 1].map((i) => (
                <div key={i} className="contents">
                  {i === 1 && <span className="font-display text-2xl font-extrabold">+</span>}
                  <button
                    type="button"
                    onClick={() => pick[i] && toggle(pick[i])}
                    className="flex h-24 w-28 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-secondary p-1"
                  >
                    {pick[i] ? (
                      <>
                        <PlantIcon id={pick[i]} />
                        <span className="text-[11px] font-extrabold leading-tight">
                          {parentName(pick[i])}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-muted-foreground">
                        Escolha {i === 0 ? "a 1ª planta" : "a 2ª planta"}
                      </span>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {a && b && (
              <div className="rounded-2xl border-2 border-gold-deep bg-muted/50 p-3 text-center text-sm font-bold">
                {recipe ? (
                  <>
                    <p>
                      Vai nascer:{" "}
                      <span className="font-extrabold">
                        {known(recipe.id) ? recipe.name : "uma planta misteriosa!"}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Fica pronta em {formatTime(recipe.growMs)}
                      {known(recipe.id) && (
                        <>
                          {" "}
                          · rende +{recipe.coins} moedas e +{recipe.xp} XP
                        </>
                      )}
                    </p>
                    {state.level < recipe.level ? (
                      <p className="mt-2 text-destructive">
                        Esse cruzamento libera no nível {recipe.level}.
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={state.coins < recipe.cost}
                        onClick={() => {
                          onStart(a, b);
                          setPick([]);
                        }}
                        className={`${BTN} mt-2 inline-flex items-center gap-1 bg-primary px-4 py-1.5 text-sm text-primary-foreground`}
                      >
                        Cruzar · {recipe.cost} <CoinIcon className="size-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <p>Essas duas não cruzam. Veja as dicas no álbum.</p>
                )}
              </div>
            )}

            <div>
              <h3 className="mb-1 font-display text-base font-extrabold">
                Plantas que você já colheu
              </h3>
              {parents.length < 2 ? (
                <p className="text-sm font-bold text-muted-foreground">
                  Colha pelo menos duas plantas diferentes nos canteiros para começar a cruzar.
                </p>
              ) : (
                <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {parents.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => toggle(id)}
                        className={`flex w-full flex-col items-center rounded-xl border-2 p-1 ${
                          pick.includes(id)
                            ? "border-primary bg-primary/15"
                            : "border-border bg-secondary"
                        }`}
                      >
                        <PlantIcon id={id} />
                        <span className="text-[10px] font-extrabold leading-tight">
                          {parentName(id)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === "album" && (
          <ul className="grid grid-cols-2 gap-2">
            {HYBRID_ORDER.map((id) => {
              const def = HYBRIDS[id];
              const seen = known(id);
              return (
                <li
                  key={id}
                  className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center ${
                    def.legendary ? "border-gold-deep bg-accent/20" : "border-border bg-secondary"
                  }`}
                >
                  <PlantIcon id={id} hidden={!seen} />
                  <span className="font-display text-sm font-extrabold leading-tight">
                    {seen ? def.name : "???"}
                  </span>
                  {def.legendary && (
                    <span className="text-[10px] font-extrabold uppercase text-gold-deep">
                      Lendária
                    </span>
                  )}
                  {seen ? (
                    <>
                      <span className="text-[11px] font-bold">
                        {parentName(def.parents[0])} + {parentName(def.parents[1])}
                      </span>
                      <span className="flex items-center gap-0.5 text-[11px] font-bold text-muted-foreground">
                        {formatTime(def.growMs)} · +{def.coins} <CoinIcon className="size-3" /> +
                        {def.xp} <XpIcon className="size-3" />
                      </span>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        Colhida {timesHarvested(state, id)}x
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] font-bold">Dica: {hintFor(id)}</span>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        Nível {def.level}
                      </span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
