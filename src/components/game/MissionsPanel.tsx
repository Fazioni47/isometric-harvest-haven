import { ChevronDown, Gift, ScrollText } from "lucide-react";
import { useEffect, useState } from "react";
import { ASSETS } from "@/config/assetsConfig";
import { MISSIONS, VISIBLE_MISSIONS } from "@/game/data";
import { orderReady, type GameState } from "@/game/logic";
import { OrdersList } from "./OrdersList";
import { CashIcon, CoinIcon, XpIcon } from "./icons";

interface Props {
  state: GameState;
  onClaim: (missionId: string, x: number, y: number) => void;
  onDeliver: (orderId: number, x: number, y: number) => void;
  onSwap: (orderId: number) => void;
  giftReady: boolean;
  onGift: () => void;
}

export function MissionsPanel({ state, onClaim, onDeliver, onSwap, giftReady, onGift }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"missoes" | "pedidos">("missoes");
  useEffect(() => {
    setOpen(window.innerWidth >= 768);
  }, []);

  const active = MISSIONS.filter((m) => !state.claimed.includes(m.id)).slice(0, VISIBLE_MISSIONS);
  const ready = active.filter((m) => m.progress(state.stats) >= m.goal).length;
  const deliveries = state.orders.filter(orderReady).length;
  const badge = (n: number) =>
    n > 0 && (
      <span className="rounded-full bg-destructive px-1.5 text-xs text-destructive-foreground">
        {n}
      </span>
    );

  return (
    <aside
      className="pointer-events-none absolute left-2 top-[76px] z-20 w-56 sm:left-3 sm:w-60"
      aria-label="Missões e pedidos"
    >
      <div className="pointer-events-auto flex gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="glossy flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 border-wood-dark bg-wood px-3 py-1.5 font-display text-base font-extrabold text-tool-foreground"
        >
          {ASSETS.i_prancheta.imageUrl ? (
            <img
              src={ASSETS.i_prancheta.imageUrl}
              alt=""
              draggable={false}
              className="-my-1 size-7 object-contain"
            />
          ) : (
            <ScrollText className="size-4" />
          )}
          <span className="text-outline flex-1 text-left">Tarefas</span>
          {badge(ready + deliveries)}
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={onGift}
          aria-label={giftReady ? "Presente do dia disponível" : "Presente do dia"}
          title="Presente do dia"
          className={`glossy flex size-10 shrink-0 items-center justify-center rounded-2xl border-2 border-wood-dark bg-tool-shovel text-tool-foreground ${giftReady ? "animate-nudge" : ""}`}
        >
          {ASSETS.i_presente.imageUrl ? (
            <img
              src={ASSETS.i_presente.imageUrl}
              alt=""
              draggable={false}
              className="size-7 object-contain"
            />
          ) : (
            <Gift className="size-5" />
          )}
        </button>
      </div>
      {open && (
        <div className="pointer-events-auto mt-1.5 max-h-[calc(100dvh-260px)] overflow-y-auto rounded-2xl border-2 border-wood-dark bg-card p-2 shadow-lg">
          <div role="tablist" className="mb-1.5 grid grid-cols-2 gap-1">
            {(
              [
                ["missoes", "Missões", ready],
                ["pedidos", "Pedidos", deliveries],
              ] as const
            ).map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex items-center justify-center gap-1 rounded-xl py-1 font-display text-sm font-extrabold ${tab === id ? "glossy-soft bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {label} {badge(n)}
              </button>
            ))}
          </div>
          {tab === "pedidos" ? (
            <OrdersList state={state} onDeliver={onDeliver} onSwap={onSwap} />
          ) : (
            <ul className="space-y-1.5">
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
                          className="glossy animate-pop inline-flex items-center gap-1 rounded-lg border-2 border-ink/40 bg-primary px-2 py-0.5 font-display text-xs font-extrabold text-primary-foreground"
                        >
                          {ASSETS.i_presente_aberto.imageUrl && (
                            <img
                              src={ASSETS.i_presente_aberto.imageUrl}
                              alt=""
                              className="size-4 object-contain"
                            />
                          )}
                          Resgatar recompensa
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
