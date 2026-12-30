import { Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DAILY_REWARDS } from "@/game/data";
import { CashIcon, CoinIcon } from "./icons";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Presentes já recebidos desde o começo. */
  count: number;
  available: boolean;
  onClaim: (x: number, y: number) => void;
  /** Vídeo opcional que dobra o presente (versão para portais de jogos). */
  onClaimDouble?: ((x: number, y: number) => void) | undefined;
  /** O bloqueador de anúncios impede o vídeo: mostra um aviso no lugar do botão. */
  adblock?: boolean;
}

export function DailyDialog({
  open,
  onOpenChange,
  count,
  available,
  onClaim,
  onClaimDouble,
  adblock = false,
}: Props) {
  const size = DAILY_REWARDS.length;
  // Depois do 7º presente, o cartão cheio fica à mostra até o dia seguinte.
  const got = !available && count > 0 && count % size === 0 ? size : count % size;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-w-lg rounded-3xl border-4 border-wood-dark bg-card p-4 pt-10 sm:p-6 sm:pt-12 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <div className="awning" aria-hidden="true" />
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-extrabold">
            Presente do dia
          </DialogTitle>
          <DialogDescription className="font-bold">
            {available
              ? "Tem um presente esperando na porteira!"
              : "Você já pegou o de hoje. Amanhã tem outro!"}{" "}
            Se faltar um dia, a contagem continua de onde parou.
          </DialogDescription>
        </DialogHeader>
        <ol className="grid grid-cols-4 gap-2">
          {DAILY_REWARDS.map((r, i) => {
            const done = i < got;
            const today = available && i === got;
            return (
              <li
                key={i}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-sm font-extrabold ${
                  i === size - 1 ? "col-span-2" : ""
                } ${today ? "glossy-soft border-gold-deep bg-gold" : "border-border bg-secondary"} ${done ? "opacity-60" : ""}`}
              >
                <span className="text-xs">Dia {i + 1}</span>
                {r.coins > 0 && (
                  <span className="flex items-center gap-1">
                    {r.coins} <CoinIcon />
                  </span>
                )}
                {r.cash > 0 && (
                  <span className="flex items-center gap-1">
                    {r.cash} <CashIcon />
                  </span>
                )}
                {done && (
                  <Check
                    aria-label="Recebido"
                    className="absolute right-1 top-1 size-5 rounded-full bg-primary p-0.5 text-primary-foreground"
                  />
                )}
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          disabled={!available}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onClaim(r.left + r.width / 2, r.top);
          }}
          className="glossy mx-auto rounded-2xl border-2 border-ink/40 bg-primary px-8 py-2 font-display text-xl font-extrabold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
        >
          {available ? "Pegar presente" : "Volte amanhã"}
        </button>
        {available && onClaimDouble && (
          <button
            type="button"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onClaimDouble(r.left + r.width / 2, r.top);
            }}
            className="glossy mx-auto -mt-1 flex items-center gap-1.5 rounded-2xl border-2 border-ink/40 bg-gold px-6 py-1.5 font-display text-base font-extrabold text-ink"
          >
            <span aria-hidden="true">🎬</span> Dobrar com vídeo
          </button>
        )}
        {available && adblock && (
          <p className="-mt-1 text-center text-xs font-bold text-muted-foreground">
            O presente em dobro com vídeo não funciona com o bloqueador de anúncios ligado.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
