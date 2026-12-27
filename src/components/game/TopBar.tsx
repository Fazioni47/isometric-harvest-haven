import { Settings } from "lucide-react";
import { fuelMax, titleForLevel, xpForLevel } from "@/game/data";
import type { GameState } from "@/game/logic";
import { CashIcon, CoinIcon, XpIcon } from "./icons";

interface Props {
  state: GameState;
  /** Combustível de agora (já somadas as recargas) e quanto falta para o próximo. */
  fuel: number;
  fuelNextMs: number;
  onSettings: () => void;
  onToggleSound: () => void;
}

const fmt = (n: number) => n.toLocaleString("pt-BR");

export function TopBar({ state, fuel, fuelNextMs, onSettings, onToggleSound }: Props) {
  const max = fuelMax(state.level);
  const base = xpForLevel(state.level);
  const need = xpForLevel(state.level + 1) - base;
  const cur = state.xp - base;
  const pct = Math.min(100, Math.round((cur / need) * 100));
  const iconBtn =
    "glossy-soft flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-bar-deep bg-card text-foreground transition-transform hover:scale-105 active:scale-95";

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-2">
      <div className="glossy pointer-events-auto flex w-full max-w-4xl items-center gap-2 rounded-3xl border-2 border-bar-deep bg-bar px-2.5 py-2 text-bar-foreground sm:gap-3 sm:px-4">
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <img src="/favicon.svg" alt="" className="size-9 rounded-xl border-2 border-bar-deep" />
          <h1 className="text-outline font-display text-xl font-extrabold leading-none">
            Sítio Pé de Vento
          </h1>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div
            id="hud-xp"
            aria-label={`Nível ${state.level}`}
            className="glossy-soft relative flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-gold-deep bg-gold font-display text-xl font-extrabold text-foreground"
          >
            <span data-testid="hud-nivel">{state.level}</span>
            <XpIcon className="absolute -bottom-1 -right-1 size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-outline font-display text-xs font-bold leading-tight sm:text-sm">
              <span className="sm:hidden">Nível {state.level}</span>
              <span className="hidden truncate sm:block">{titleForLevel(state.level)}</span>
            </div>
            <div
              role="progressbar"
              aria-label="Progresso de XP"
              aria-valuemin={0}
              aria-valuemax={need}
              aria-valuenow={cur}
              className="relative h-4 overflow-hidden rounded-full border-2 border-bar-deep bg-bar-deep"
            >
              <div
                className="glossy-soft h-full rounded-full bg-xp transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
              <span
                data-testid="hud-xp-texto"
                className="text-outline absolute inset-0 flex items-center justify-center whitespace-nowrap text-[10px] font-extrabold leading-none"
              >
                {cur}/{need}
                <span className="ml-1 hidden sm:inline">XP</span>
              </span>
            </div>
          </div>
        </div>

        <div
          id="hud-coins"
          aria-label={`Moedas de Ouro: ${state.coins}`}
          title="Moedas de Ouro"
          className="glossy-soft flex shrink-0 items-center gap-1.5 rounded-full border-2 border-bar-deep bg-card px-2.5 py-1 font-display text-base font-extrabold text-foreground sm:text-lg"
        >
          <CoinIcon />
          <span data-testid="hud-moedas">{fmt(state.coins)}</span>
        </div>
        <div
          id="hud-fuel"
          aria-label={`Combustível: ${fuel} de ${max}`}
          title={
            fuel >= max
              ? `Combustível das máquinas: tanque cheio (${max})`
              : `Combustível das máquinas: +1 em ${Math.ceil(fuelNextMs / 1000)}s (máx. ${max})`
          }
          className="glossy-soft flex shrink-0 items-center gap-1 rounded-full border-2 border-bar-deep bg-card px-2 py-1 font-display text-base font-extrabold text-foreground sm:text-lg"
        >
          <span aria-hidden="true">⛽</span>
          <span data-testid="hud-combustivel">{fuel}</span>
        </div>
        <div
          id="hud-cash"
          aria-label={`Notas Verdes: ${state.cash}`}
          title="Notas Verdes"
          className="glossy-soft flex shrink-0 items-center gap-1.5 rounded-full border-2 border-bar-deep bg-card px-2.5 py-1 font-display text-base font-extrabold text-foreground sm:text-lg"
        >
          <CashIcon />
          <span data-testid="hud-notas">{fmt(state.cash)}</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={state.muted ? "Ligar som" : "Desligar som"}
          title={state.muted ? "Som desligado" : "Som ligado"}
          className={iconBtn}
        >
          <span aria-hidden="true" className="text-base leading-none">
            {state.muted ? "🔇" : "🔊"}
          </span>
        </button>
        <button type="button" onClick={onSettings} aria-label="Configurações" className={iconBtn}>
          <Settings className="size-4" />
        </button>
      </div>
    </header>
  );
}
