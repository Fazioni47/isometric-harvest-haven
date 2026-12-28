import { COMBO_WINDOW_MS } from "@/game/data";
import { comboBonus } from "@/game/logic";

/** Placar da sequência de colheitas, com a barra do tempo para emendar a próxima. */
export function ComboMeter({ combo, comboAt }: { combo: number; comboAt: number }) {
  if (combo < 2) return null;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-[calc(232px+env(safe-area-inset-bottom))] z-30 flex justify-center"
      aria-hidden="true"
    >
      <div key={comboAt} className="animate-combo text-center">
        <div className="text-stroke font-display text-3xl font-extrabold leading-none text-gold sm:text-5xl">
          {combo}x sequência!
        </div>
        <div className="text-stroke font-display text-base font-extrabold text-bar-foreground sm:text-xl">
          +{Math.round(comboBonus(combo) * 100)}% moedas
        </div>
        <div className="mx-auto mt-1 h-2.5 w-32 overflow-hidden rounded-full border-2 border-ink bg-ink/60">
          <div
            className="combo-timer h-full origin-left bg-gold"
            style={{ animationDuration: `${COMBO_WINDOW_MS}ms` }}
          />
        </div>
      </div>
    </div>
  );
}
