import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { GameState } from "@/game/logic";
import {
  TIER_NAMES,
  TIER_PRIZES,
  TROPHIES,
  trophyClaimed,
  trophyIcon,
  trophyTier,
  trophyValue,
  type TrophyDef,
} from "@/game/trophies";
import { CashIcon, CoinIcon } from "./icons";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

/** Cor de cada nível pintada sobre a estatueta cinza: bloqueado (sombra), bronze, prata e ouro. */
const TIER_PAINT = [
  "rgba(40, 24, 10, 0.55)",
  "linear-gradient(160deg, #f6c08e, #b5652a)",
  "linear-gradient(160deg, #ffffff, #aeb9c4)",
  "linear-gradient(160deg, #fff3b0, #e0a018)",
] as const;

/** Estatueta do troféu: silhueta enquanto bloqueado, depois bronze, prata e ouro. */
export function TrophyArt({
  id,
  tier,
  className = "",
}: {
  id: string;
  tier: number;
  className?: string;
}) {
  const src = trophyIcon(id);
  const mask = {
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center bottom",
    maskPosition: "center bottom",
  } as const;
  return (
    <span className={`relative isolate block ${className}`} aria-hidden="true">
      <span className="absolute inset-0" style={{ ...mask, background: TIER_PAINT[tier] }} />
      {tier > 0 && (
        <img
          src={src}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full select-none object-contain object-bottom mix-blend-multiply"
        />
      )}
    </span>
  );
}
const TIER_RING = [
  "border-transparent",
  "border-[#b06a32]",
  "border-[#c9d3dc]",
  "border-[#f5c04a]",
];

const SHELF = "/sitio-arte/trofeus/prateleira.webp";

interface Props {
  state: GameState;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClaim: (id: string) => void;
}

const fmt = (n: number) => n.toLocaleString("pt-BR");

/** Mural com os 100 troféus: silhueta até o bronze, depois bronze, prata e ouro. */
export function TrophyWall({ state, open, onOpenChange, onClaim }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const rows = useMemo(() => {
    const out: TrophyDef[][] = [];
    for (let i = 0; i < TROPHIES.length; i += 5) out.push(TROPHIES.slice(i, i + 5));
    return out;
  }, []);
  const gold = TROPHIES.filter((t) => trophyClaimed(state, t.id) >= 3).length;
  const sel = TROPHIES.find((t) => t.id === picked) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[92dvh] w-[calc(100vw-1rem)] max-w-xl overflow-y-auto rounded-3xl border-[5px] border-[#4e2f12] bg-[#5b3a1c] p-2 pt-3 shadow-2xl sm:p-4 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogTitle className="text-center font-display text-xl font-black text-[#fdf3d8] [text-shadow:0_2px_0_#000]">
          Mural de Troféus
        </DialogTitle>
        <DialogDescription className="text-center text-xs font-bold text-[#f1dcae]">
          {gold} de {TROPHIES.length} no ouro. Toque num troféu para ver a tarefa. Os que brilham têm
          prêmio: um toque e é seu.
        </DialogDescription>

        {sel && <TrophyDetail state={state} t={sel} />}

        <div className="mt-1 space-y-1">
          {rows.map((row, r) => (
            <div key={r} className="relative px-1 pb-2">
              <div className="relative z-10 grid grid-cols-5 gap-1">
                {row.map((t) => {
                  const got = trophyClaimed(state, t.id);
                  const ready = trophyTier(state, t) > got;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setPicked(t.id);
                        if (ready) onClaim(t.id);
                      }}
                      aria-label={`${t.name}${got ? `: ${TIER_NAMES[got - 1]}` : ""}${ready ? ", toque para pegar o prêmio" : ""}`}
                      className={`relative flex aspect-square items-end justify-center rounded-xl border-2 p-0.5 ${ready ? "border-[#ffe066] bg-[#ffe066]/30" : `${TIER_RING[got]} ${picked === t.id ? "bg-white/15" : ""}`}`}
                    >
                      <TrophyArt
                        id={t.id}
                        tier={got}
                        className={`size-full ${ready ? "animate-ready" : ""}`}
                      />
                      {ready && (
                        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 animate-pulse rounded-full border-2 border-white bg-destructive px-1.5 font-display text-[10px] font-black leading-4 text-white">
                          Pegar
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <img
                src={SHELF}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-5 w-full select-none object-fill"
              />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TrophyDetail({ state, t }: { state: GameState; t: TrophyDef }) {
  const got = trophyClaimed(state, t.id);
  const reached = trophyTier(state, t);
  const value = trophyValue(state, t.metric);
  const next = Math.min(got, 2) as 0 | 1 | 2;
  const goal = t.tiers[next];
  const prize = TIER_PRIZES[next];
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-[#e2c88f] bg-[#fdf3d8] p-2 text-[#3b2610]">
      <TrophyArt id={t.id} tier={got} className="size-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="font-display text-base font-black leading-tight">{t.name}</div>
        <div className="text-xs font-bold">
          {got >= 3
            ? "Completo no ouro!"
            : reached > got
              ? "Prêmio pronto: toque no troféu de novo para pegar."
              : t.text.replaceAll("{n}", fmt(goal))}
        </div>
        {got < 3 && (
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#e2c88f]">
            <div
              className="h-full bg-[#5aa52b]"
              style={{ width: `${Math.min(100, (value / goal) * 100)}%` }}
            />
          </div>
        )}
        <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-[#6b4a1e]">
          {got < 3 && (
            <>
              {fmt(Math.min(value, goal))}/{fmt(goal)} · {TIER_NAMES[next]}: +{prize.coins}
              <CoinIcon className="size-3" />
              {prize.cash > 0 && (
                <>
                  +{prize.cash} <CashIcon className="h-3 w-4" />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
