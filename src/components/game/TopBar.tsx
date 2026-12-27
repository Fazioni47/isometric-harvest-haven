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
/** No celular, valores grandes ficam curtos (12,3 mil) para caber na barra. */
const short = (n: number) =>
  n >= 100_000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil` : fmt(n);

export function TopBar({ state, fuel, fuelNextMs, onSettings, onToggleSound }: Props) {
  const max = fuelMax(state.level);
  const base = xpForLevel(state.level);
  const need = xpForLevel(state.level + 1) - base;
  const cur = state.xp - base;
  const pct = Math.min(100, Math.round((cur / need) * 100));
  const iconBtn =
    "glossy-soft flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 border-2 border-bar-deep bg-card text-foreground transition-transform hover:scale-105 active:scale-95";

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-2">
      <div className="glossy pointer-events-auto flex w-full max-w-4xl items-center gap-1.5 rounded-3xl border-2 border-bar-deep bg-bar px-2 py-2 text-bar-foreground sm:gap-3 sm:px-4">
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <img src="/favicon.svg" alt="" className="size-9 rounded-xl border-2 border-bar-deep" />
          <h1 className="text-outline font-display text-xl font-extrabold leading-none">
            Sítio Pé de Vento
          </h1>
        </div>

        {/* No celular o XP precisa de espaço: o combustível vai para perto das máquinas. */}
        <div className="flex min-w-[96px] flex-1 items-center gap-2.5">
          <div
            id="hud-xp"
            aria-label={`Nível ${state.level}`}
            className="glossy-soft relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-gold-deep bg-gold font-display text-lg sm:size-11 sm:text-xl font-extrabold text-foreground"
          >
            <span data-testid="hud-nivel">{state.level}</span>
            <XpIcon className="absolute -bottom-1 -right-1 size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-outline font-display text-xs font-bold leading-tight sm:text-sm">
              <span className="block whitespace-nowrap sm:hidden">Nível {state.level}</span>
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
          className="glossy-soft flex shrink-0 items-center gap-1 rounded-full border-2 border-bar-deep bg-card px-2 py-1 font-display text-sm font-extrabold text-foreground sm:gap-1.5 sm:px-2.5 sm:text-lg"
        >
          <CoinIcon />
          <span data-testid="hud-moedas">
            <span className="sm:hidden">{short(state.coins)}</span>
            <span className="hidden sm:inline">{fmt(state.coins)}</span>
          </span>
        </div>
        <div
          id="hud-fuel"
          aria-label={`Combustível: ${fuel} de ${max}`}
          title={
            fuel >= max
              ? `Combustível das máquinas: tanque cheio (${max})`
              : `Combustível das máquinas: +1 em ${Math.ceil(fuelNextMs / 1000)}s (máx. ${max})`
          }
          className="glossy-soft hidden shrink-0 items-center gap-1 rounded-full border-2 border-bar-deep bg-card px-2 py-1 font-display text-base font-extrabold text-foreground sm:flex sm:text-lg"
        >
          <span aria-hidden="true">⛽</span>
          <span data-testid="hud-combustivel">{fuel}</span>
        </div>
        <div
          id="hud-cash"
          aria-label={`Notas Verdes: ${state.cash}`}
          title="Notas Verdes"
          className="glossy-soft flex shrink-0 items-center gap-1 rounded-full border-2 border-bar-deep bg-card px-2 py-1 font-display text-sm font-extrabold text-foreground sm:gap-1.5 sm:px-2.5 sm:text-lg"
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
