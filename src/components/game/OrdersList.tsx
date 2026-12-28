import { RefreshCw } from "lucide-react";
import { CROPS, NEIGHBORS } from "@/game/data";
import { orderReady, type GameState } from "@/game/logic";
import { GOODS, GOOD_ORDER, extrasOf, itemFxOn, type GoodId } from "@/game/fx";
import { Sprite } from "./Sprite";
import { CashIcon, CoinIcon, XpIcon } from "./icons";

interface Props {
  state: GameState;
  onDeliver: (id: number, x: number, y: number) => void;
  onSwap: (id: number) => void;
  /** Vende um produto da despensa (funções novas dos itens). */
  onSell?: ((good: GoodId) => void) | undefined;
}

/** Mural de pedidos dos vizinhos. */
export function OrdersList({ state, onDeliver, onSwap, onSell }: Props) {
  const pantry = extrasOf(state).pantry;
  const stocked = GOOD_ORDER.filter((g) => pantry[g] > 0);
  return (
    <ul className="space-y-1.5">
      {itemFxOn() && (
        <li className="rounded-xl bg-secondary p-2" aria-label="Despensa">
          <div className="text-sm font-extrabold">Despensa</div>
          {stocked.length === 0 ? (
            <div className="text-[11px] font-bold text-muted-foreground">
              Ovos, farinha, bolos, peixes e buquês aparecem aqui.
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {stocked.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onSell?.(g)}
                  aria-label={`Vender 1 ${GOODS[g].name}`}
                  title={`Vender 1 por ${GOODS[g].coins} moedas`}
                  className="flex items-center gap-1 rounded-lg border-2 border-ink/20 bg-card px-1.5 py-0.5 text-xs font-extrabold"
                >
                  <span aria-hidden="true">{GOODS[g].emoji}</span>
                  {pantry[g]}
                  <span className="text-muted-foreground">· vender {GOODS[g].coins}</span>
                  <CoinIcon className="size-3" />
                </button>
              ))}
            </div>
          )}
        </li>
      )}
      {state.orders.map((order) => {
        const who = NEIGHBORS[order.neighbor];
        if (!who) return null;
        const done = orderReady(order, state);
        return (
          <li
            key={order.id}
            className={`rounded-xl p-2 ${done ? "bg-accent ring-2 ring-gold-deep" : "bg-secondary"}`}
          >
            <div className="flex items-center gap-2">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-wood-dark bg-sky-bottom">
                <span style={{ zoom: 0.6 }}>
                  <Sprite assetKey={who.asset} />
                </span>
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-sm font-extrabold">{who.name}</div>
                <div className="text-[11px] font-bold text-muted-foreground">{who.line}</div>
              </div>
              {!done && (
                <button
                  type="button"
                  onClick={() => onSwap(order.id)}
                  aria-label={`Trocar o pedido de ${who.name}`}
                  title="Trocar por outro pedido"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <RefreshCw className="size-3.5" />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
              {(order.goods ?? []).map((g) => (
                <span key={g.good} className="flex items-center gap-1 text-xs font-extrabold">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {GOODS[g.good].emoji}
                  </span>
                  {GOODS[g.good].name}{" "}
                  <span
                    className={pantry[g.good] >= g.need ? "text-primary" : "text-muted-foreground"}
                  >
                    {Math.min(pantry[g.good], g.need)}/{g.need}
                  </span>
                </span>
              ))}
              {order.items.map((i) => (
                <span key={i.crop} className="flex items-center gap-1 text-xs font-extrabold">
                  <span className="flex h-16 items-end" style={{ zoom: 0.36 }} aria-hidden="true">
                    <Sprite assetKey={`${i.crop}_4`} />
                  </span>
                  {CROPS[i.crop].name}{" "}
                  <span className={i.have >= i.need ? "text-primary" : "text-muted-foreground"}>
                    {i.have}/{i.need}
                  </span>
                </span>
              ))}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-1">
              <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                +{order.coins} <CoinIcon className="size-3.5" />+{order.xp}{" "}
                <XpIcon className="size-3.5" />
                {order.cash > 0 && (
                  <>
                    +{order.cash} <CashIcon className="h-3 w-4" />
                  </>
                )}
              </span>
              {done && (
                <button
                  type="button"
                  onClick={(e) => onDeliver(order.id, e.clientX, e.clientY)}
                  aria-label={`Entregar o pedido de ${who.name}`}
                  className="glossy animate-pop rounded-lg border-2 border-ink/40 bg-primary px-2 py-0.5 font-display text-xs font-extrabold text-primary-foreground"
                >
                  Entregar
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
