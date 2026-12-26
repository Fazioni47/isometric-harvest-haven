import { ChevronDown, ScrollText } from "lucide-react";
import { useEffect, useState } from "react";
import { MISSIONS, VISIBLE_MISSIONS } from "@/game/data";
import type { GameState } from "@/game/logic";
import { CashIcon, CoinIcon, XpIcon } from "./icons";

interface Props {
  state: GameState;
  onClaim: (missionId: string, x: number, y: number) => void;
}

export function MissionsPanel({ state, onClaim }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(window.innerWidth >= 768);
  }, []);

  const active = MISSIONS.filter((m) => !state.claimed.includes(m.id)).slice(0, VISIBLE_MISSIONS);
  const ready = active.filter((m) => m.progress(state.stats) >= m.goal).length;

  return (
    <aside className="absolute left-2 top-[76px] z-20 w-52 sm:left-3 sm:w-56" aria-label="Missões">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="glossy flex w-full items-center gap-2 rounded-2xl border-2 border-wood-dark bg-wood px-3 py-1.5 font-display text-base font-extrabold text-tool-foreground"
      >
        <ScrollText className="size-4" />
        <span className="text-outline flex-1 text-left">Missões</span>
        {ready > 0 && (
          <span className="rounded-full bg-destructive px-1.5 text-xs text-destructive-foreground">
            {ready}
          </span>
        )}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-1.5 space-y-1.5 rounded-2xl border-2 border-wood-dark bg-card p-2 shadow-lg">
          {active.length === 0 && (
            <li className="p-2 text-center text-sm font-bold text-muted-foreground">
              Todas as missões concluídas. Parabéns!
            </li>
          )}
          {active.map((m) => {
            const value = Math.min(m.goal, m.progress(state.stats));
            const done = value >= m.goal;
            return (
              <li key={m.id} className="rounded-xl bg-secondary p-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-extrabold leading-tight">{m.title}</span>
                  <span className="text-xs font-bold text-muted-foreground">
                    {value}/{m.goal}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${(value / m.goal) * 100}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                    +{m.coins} <CoinIcon className="size-3.5" />
                    {m.xp > 0 && (
                      <>
                        +{m.xp} <XpIcon className="size-3.5" />
                      </>
                    )}
                    {m.cash > 0 && (
                      <>
                        +{m.cash} <CashIcon className="h-3 w-4" />
                      </>
                    )}
                  </span>
                  {done && (
                    <button
                      type="button"
                      onClick={(e) => onClaim(m.id, e.clientX, e.clientY)}
                      aria-label={`Resgatar: ${m.title}`}
                      className="glossy animate-pop rounded-lg border-2 border-ink/40 bg-primary px-2 py-0.5 font-display text-xs font-extrabold text-primary-foreground"
                    >
                      Resgatar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
