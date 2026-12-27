import { Lock } from "lucide-react";
import { ASSETS } from "@/config/assetsConfig";
import { MACHINES, MACHINE_ORDER, type MachineId } from "@/game/data";

interface Props {
  active: MachineId | null;
  level: number;
  /** Combustível de agora e o máximo, mostrado aqui no celular (na barra de cima no computador). */
  fuel: number;
  fuelMax: number;
  onPick: (machine: MachineId) => void;
}

const LOOK: Record<MachineId, { art: string | null }> = {
  trator: { art: ASSETS.trator.imageUrl },
  semeadeira: { art: ASSETS.semeadeira.imageUrl },
  colheitadeira: { art: ASSETS.colheitadeira.imageUrl },
};

/** Máquinas 2x2, à esquerda, acima da barra de ferramentas. */
export function MachineDock({ active, level, fuel, fuelMax, onPick }: Props) {
  return (
    <div
      aria-label="Máquinas"
      className="pointer-events-none absolute bottom-[calc(150px+env(safe-area-inset-bottom))] left-2 z-30 flex flex-col gap-1.5 sm:bottom-[140px] sm:left-4"
    >
      <div
        aria-label={`Combustível: ${fuel} de ${fuelMax}`}
        className="glossy-soft pointer-events-auto flex w-[66px] items-center justify-center gap-1 rounded-full border-2 border-bar-deep bg-card py-0.5 font-display text-sm font-extrabold text-foreground sm:hidden"
      >
        <span aria-hidden="true">⛽</span>
        {fuel}
      </div>
      {MACHINE_ORDER.map((id) => {
        const def = MACHINES[id];
        const locked = level < def.level;
        const look = LOOK[id];
        const on = active === id;
        return (
          <button
            key={id}
            type="button"
            title={
              locked
                ? `${def.name}: libera no nível ${def.level}`
                : `${def.name}: ${def.action} 4 canteiros de uma vez (1 ⛽)`
            }
            aria-pressed={on}
            onClick={() => onPick(id)}
            className={`glossy pointer-events-auto relative flex w-[66px] flex-col items-center rounded-2xl border-2 border-wood-dark bg-wood px-1 pb-0.5 pt-1 font-display text-[9px] font-extrabold leading-none text-tool-foreground transition-transform hover:-translate-y-0.5 sm:w-[72px] sm:text-[11px] ${on ? "translate-x-1 ring-4 ring-accent" : ""} ${locked ? "opacity-70" : ""}`}
          >
            {look.art ? (
              <img
                src={look.art}
                alt=""
                draggable={false}
                className={`h-8 w-full object-contain sm:h-10 ${locked ? "grayscale" : ""}`}
              />
            ) : (
              <span className="h-8 sm:h-10" />
            )}
            <span className="text-outline mt-0.5">{def.name}</span>
            {locked && (
              <span className="absolute -right-1 -top-1 flex items-center gap-0.5 rounded-full bg-ink px-1 py-0.5 text-[9px] text-white">
                <Lock className="size-2.5" /> {def.level}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
