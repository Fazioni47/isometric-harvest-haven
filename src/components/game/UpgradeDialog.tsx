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
  BUILDERS,
  MAX_LEVEL,
  finishWorkCost,
  isLeveled,
  levelArt,
  levelOf,
  levelPerk,
  nextLevel,
  upgradeBlock,
  worksOn,
} from "@/game/levels";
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
export function UpgradeDialog({ state, objectId, now, onClose, onUpgrade, onFinish }: Props) {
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
  const block = next ? upgradeBlock(state, obj, now) : null;
  const finishCost = finishWorkCost(obj, now);
  const busy = worksOn(state, now);
  const working = obj.obra !== undefined && obj.obra > now;
  const workTotal = next?.ms ?? 1;
  const workLeft = working ? obj.obra! - now : 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[88dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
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
            {locked ? (
              <p className="rounded-2xl border-2 border-border bg-muted/50 p-3 text-center">
                Desbloqueia no nível {next.needs}. Você está no nível {state.level}.
              </p>
            ) : block ? (
              <p className="rounded-2xl border-2 border-border bg-muted/50 p-3 text-center">
                {block}
              </p>
            ) : (
              <>
                <p className="text-center text-muted-foreground">
                  Obra de {formatTime(next.ms)}. Continua funcionando durante a obra. Construtores
                  livres: {BUILDERS - busy} de {BUILDERS}.
                </p>
                <button
                  type="button"
                  disabled={state.coins < next.cost}
                  onClick={onUpgrade}
                  className={`${BTN} bg-accent text-accent-foreground`}
                >
                  Evoluir para o nível {next.level} · {next.cost.toLocaleString("pt-BR")}{" "}
                  <CoinIcon className="size-4" />
                </button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
