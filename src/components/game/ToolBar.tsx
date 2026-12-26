import { MousePointer2, Move, Shovel, Store } from "lucide-react";
import type { ReactNode } from "react";
import { HoeIcon } from "./icons";

export type Tool = "select" | "hoe" | "shovel" | "move";

interface Props {
  tool: Tool;
  shopOpen: boolean;
  onTool: (tool: Tool) => void;
  onShop: () => void;
}

const ICON = "size-6 sm:size-8";
const TOOLS: { id: Tool; label: string; hint: string; color: string; icon: ReactNode }[] = [
  {
    id: "select",
    label: "Seta",
    hint: "Selecionar, plantar, colher e interagir (1)",
    color: "bg-tool-select",
    icon: <MousePointer2 className={ICON} />,
  },
  {
    id: "hoe",
    label: "Enxada",
    hint: "Arar terreno: 5 moedas por canteiro (2)",
    color: "bg-tool-hoe",
    icon: <HoeIcon className={ICON} />,
  },
  {
    id: "shovel",
    label: "Pá",
    hint: "Remover canteiro ou vender objeto (3)",
    color: "bg-tool-shovel",
    icon: <Shovel className={ICON} />,
  },
  {
    id: "move",
    label: "Mover",
    hint: "Mover e girar objetos (4)",
    color: "bg-tool-move",
    icon: <Move className={ICON} />,
  },
];

const BTN =
  "glossy flex size-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-ink/50 font-display text-[11px] font-extrabold leading-none text-tool-foreground transition-transform hover:-translate-y-1 active:translate-y-0 sm:size-20 sm:text-sm";

export function ToolBar({ tool, shopOpen, onTool, onShop }: Props) {
  return (
    <nav
      aria-label="Ferramentas"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-2"
    >
      <div className="glossy pointer-events-auto flex items-end gap-1.5 rounded-3xl border-2 border-wood-dark bg-wood px-2 py-2 sm:gap-3 sm:px-4">
        {TOOLS.map((t) => {
          const active = tool === t.id && !shopOpen;
          return (
            <button
              key={t.id}
              type="button"
              title={t.hint}
              aria-pressed={active}
              onClick={() => onTool(t.id)}
              className={`${BTN} ${t.color} ${active ? "-translate-y-2 ring-4 ring-accent" : ""}`}
            >
              {t.icon}
              <span className="text-outline">{t.label}</span>
            </button>
          );
        })}
        <div className="mx-0.5 h-14 w-0.5 rounded-full bg-wood-dark sm:h-16" />
        <button
          type="button"
          title="Abrir a loja (5)"
          onClick={onShop}
          className={`${BTN} bg-tool-shop ${shopOpen ? "-translate-y-2 ring-4 ring-accent" : ""}`}
        >
          <Store className={ICON} />
          <span className="text-outline">Loja</span>
        </button>
      </div>
    </nav>
  );
}
