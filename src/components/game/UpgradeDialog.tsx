import { useEffect, useRef, useState } from "react";
import { Check, Lock, X } from "lucide-react";
import { ASSETS } from "@/config/assetsConfig";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { STRUCTURES, formatTime } from "@/game/data";
import type { GameState } from "@/game/logic";
import {
  MAX_LEVEL,
  finishWorkCost,
  isLeveled,
  type LeveledKind,
  levelArt,
  levelOf,
  levelPerk,
  nextLevel,
  upgradeNeeds,
} from "@/game/levels";
import { sfx } from "@/game/audio";
import { LevelFlag } from "./LevelFlag";
import { CashIcon, CoinIcon } from "./icons";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

interface Props {
  state: GameState;
  objectId: string | null;
  now: number;
  onClose: () => void;
  onUpgrade: () => void;
  onFinish: () => void;
  /** Atalho de um requisito: abre a construção que falta (ou a loja, se não houver). */
  onGoTo?: (kind: LeveledKind) => void;
}

const BTN =
  "glossy inline-flex items-center justify-center gap-1 rounded-xl border-2 border-ink/40 px-3 py-2 font-display text-sm font-extrabold disabled:opacity-50";

/** Uma arte de nível. A imagem só é baixada quando a janela mostra aquele nível. */
function LevelArt({ url, hidden, level }: { url: string | null; hidden?: boolean; level: number }) {
  return (
    <div className="relative flex h-28 w-full items-end justify-center">
      {!hidden && <LevelFlag level={level} left={4} top={0} size={24} />}
      {url && (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="max-h-28 max-w-full select-none object-contain"
          style={hidden ? { filter: "brightness(0) opacity(0.55)" } : undefined}
        />
      )}
      {hidden && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-extrabold text-white [text-shadow:0_2px_0_var(--ink)]">
          ?
        </span>
      )}
    </div>
  );
}

/**
 * Janela de evoluir (levels.ts): mostra o nível de agora e a arte do próximo, o que ele melhora,
 * o preço e o tempo de obra. Se o jogador ainda não tem nível, a próxima arte aparece escura.
 */
export function UpgradeDialog({
  state,
  objectId,
  now,
  onClose,
  onUpgrade,
  onFinish,
  onGoTo,
}: Props) {
  // O aviso de "falta isto" aparece ao tocar em Evoluir (e rola até ele, no celular) e some ao
  // trocar de construção.
  const [taps, setTaps] = useState(0);
  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => setTaps(0), [objectId]);
  useEffect(() => {
    if (taps) alertRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [taps]);
  const obj = objectId ? state.objects.find((o) => o.id === objectId) : undefined;
  if (!obj || obj.kind === "plot" || !isLeveled(obj.kind)) {
    return (
      <Dialog open={false} onOpenChange={onClose}>
        <DialogContent />
      </Dialog>
    );
  }
  const kind = obj.kind;
  const def = STRUCTURES[kind];
  const level = levelOf(obj);
  const next = nextLevel(obj);
  const urlOf = (lvl: number) => ASSETS[levelArt(kind, lvl)]?.imageUrl ?? null;
  const locked = !!next && state.level < next.needs;
  const needs = upgradeNeeds(state, obj, now);
  const missing = needs.filter((n) => !n.ok);
  const hasKind = (k: LeveledKind) => state.objects.some((o) => o.kind === k);
  const finishCost = finishWorkCost(obj, now);
  const working = obj.obra !== undefined && obj.obra > now;
  const workTotal = next?.ms ?? 1;
  const workLeft = working ? obj.obra! - now : 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-extrabold">{def.name}</DialogTitle>
          <DialogDescription className="font-bold">
            Nível {level} de {MAX_LEVEL}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-border bg-secondary p-2 text-center">
            <span className="font-display text-sm font-extrabold">Agora · Nível {level}</span>
            <LevelArt url={urlOf(level)} level={level} />
            <span className="text-xs font-bold leading-tight">{levelPerk(kind, level)}</span>
          </div>
          {next ? (
            <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-accent bg-accent/15 p-2 text-center">
              <span className="font-display text-sm font-extrabold">Nível {next.level}</span>
              <LevelArt url={urlOf(next.level)} hidden={locked} level={next.level} />
              <span className="text-xs font-bold leading-tight">{levelPerk(kind, next.level)}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-border bg-muted/50 p-2 text-center font-display text-sm font-extrabold">
              Nível máximo!
            </div>
          )}
        </div>

        {next && working && (
          <div className="flex flex-col gap-2 rounded-2xl border-2 border-border bg-muted/50 p-3 text-sm font-bold">
            <span>
              Em obra para o nível {next.level}: faltam {formatTime(workLeft)}
            </span>
            <div className="h-2.5 overflow-hidden rounded-full bg-ink/20">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.round((1 - workLeft / workTotal) * 100)}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">
              Enquanto isso, continua funcionando como antes.
            </span>
            <button
              type="button"
              disabled={state.cash < finishCost}
              onClick={onFinish}
              className={`${BTN} bg-primary text-primary-foreground`}
            >
              Terminar agora · {finishCost} <CashIcon className="h-3 w-4" />
            </button>
          </div>
        )}

        {next && !working && (
          <div className="flex flex-col gap-2 text-sm font-bold">
            <section
              aria-label="Necessidades para evoluir"
              className={`rounded-2xl border-2 p-3 ${missing.length ? "border-destructive/60 bg-destructive/5" : "border-border bg-muted/50"}`}
            >
              <h3 className="font-display text-base font-extrabold">Necessidades para evoluir</h3>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {needs.map((n) => (
                  <li key={n.id} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full text-white ${n.ok ? "bg-[#4caf35]" : "bg-destructive"}`}
                    >
                      {n.ok ? (
                        <Check className="size-4" strokeWidth={3.5} />
                      ) : (
                        <X className="size-4" strokeWidth={3.5} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="sr-only">{n.ok ? "Cumprido: " : "Falta: "}</span>
                      {n.label}
                      <span className="block text-xs text-muted-foreground">{n.have}</span>
                    </span>
                    {!n.ok && n.goTo && onGoTo && (
                      <button
                        type="button"
                        onClick={() => onGoTo(n.goTo!)}
                        className={`${BTN} shrink-0 bg-secondary px-2 py-1 text-xs text-secondary-foreground`}
                      >
                        {hasKind(n.goTo) ? "Ver" : "Comprar"}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Obra de {formatTime(next.ms)}. Continua funcionando durante a obra.
              </p>
            </section>
            {taps > 0 && missing.length > 0 && (
              <p
                ref={alertRef}
                role="alert"
                className="rounded-2xl border-2 border-destructive bg-destructive px-3 py-2 text-center text-destructive-foreground"
              >
                Ainda não dá para evoluir. Falta: {missing.map((n) => n.label).join(", ")}.
              </p>
            )}
            <button
              type="button"
              aria-disabled={missing.length > 0}
              onClick={() => {
                if (missing.length === 0) onUpgrade();
                else {
                  setTaps((n) => n + 1);
                  sfx.error();
                }
              }}
              className={`${BTN} ${missing.length ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground"}`}
            >
              {missing.length > 0 && <Lock className="size-4" />}
              Evoluir para o nível {next.level} · {next.cost.toLocaleString("pt-BR")}{" "}
              <CoinIcon className="size-4" />
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
