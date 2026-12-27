import { Droplets, MousePointer2, Move, Shovel, Store } from "lucide-react";
import type { ReactNode } from "react";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import type { MachineId } from "@/game/data";
import { HoeIcon } from "./icons";

export type Tool = "select" | "hoe" | "water" | "shovel" | "move" | MachineId;

interface Props {
  tool: Tool;
  shopOpen: boolean;
  onTool: (tool: Tool) => void;
  onShop: () => void;
  /** Ferramenta que os primeiros passos pedem para tocar. */
  attention?: Tool | null;
  /** Na fazenda do vizinho a barra mostra só o botão de voltar. */
  visiting: boolean;
  onVisit: () => void;
}

const ICON = "size-6 sm:size-8";
const ART = "size-8 object-contain drop-shadow-[0_2px_0_var(--ink)] sm:size-11";

/** Usa o desenho do assetsConfig quando existe; senão, o ícone provisório. */
function ToolArt({ assetKey, fallback }: { assetKey: AssetKey; fallback: ReactNode }) {
  const url = ASSETS[assetKey].imageUrl;
  if (!url) return <>{fallback}</>;
  return <img src={url} alt="" draggable={false} className={ART} />;
}
const TOOLS: { id: Tool; label: string; hint: string; color: string; icon: ReactNode }[] = [
  {
    id: "select",
    label: "Seta",
    hint: "Selecionar, plantar, colher e interagir (1)",
    color: "bg-tool-select",
    icon: <ToolArt assetKey="icone_seta" fallback={<MousePointer2 className={ICON} />} />,
  },
  {
    id: "hoe",
    label: "Enxada",
    hint: "Arar terreno: 5 moedas por canteiro (2)",
    color: "bg-tool-hoe",
    icon: <ToolArt assetKey="icone_enxada" fallback={<HoeIcon className={ICON} />} />,
  },
  {
    id: "water",
    label: "Regador",
    hint: "Regar as plantas: crescem mais rápido (3)",
    color: "bg-tool-water",
    icon: <ToolArt assetKey="i_regador" fallback={<Droplets className={ICON} />} />,
  },
  {
    id: "shovel",
    label: "Pá",
    hint: "Remover canteiro ou vender objeto (4)",
    color: "bg-tool-shovel",
    icon: <ToolArt assetKey="icone_pa" fallback={<Shovel className={ICON} />} />,
  },
  {
    id: "move",
    label: "Mover",
    hint: "Mover e girar objetos (5)",
    color: "bg-tool-move",
    icon: <ToolArt assetKey="icone_mover" fallback={<Move className={ICON} />} />,
  },
];

const BTN =
  "glossy flex size-12 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-ink/50 font-display text-[10px] font-extrabold leading-none text-tool-foreground transition-transform hover:-translate-y-1 active:translate-y-0 sm:size-20 sm:text-sm";

export function ToolBar({ tool, shopOpen, onTool, onShop, attention, visiting, onVisit }: Props) {
  return (
    <nav
      aria-label="Ferramentas"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="glossy pointer-events-auto flex items-end gap-0.5 rounded-3xl border-2 border-wood-dark bg-wood px-1.5 py-2 sm:gap-3 sm:px-4">
        {!visiting &&
          TOOLS.map((t) => {
            const active = tool === t.id && !shopOpen;
            return (
              <button
                key={t.id}
                type="button"
                title={t.hint}
                aria-pressed={active}
                onClick={() => onTool(t.id)}
                className={`${BTN} ${t.color} ${active ? "-translate-y-2 ring-4 ring-accent" : attention === t.id ? "animate-nudge" : ""}`}
              >
                {t.icon}
                <span className="text-outline">{t.label}</span>
              </button>
            );
          })}
        {!visiting && (
          <>
            <div className="mx-0.5 h-12 w-0.5 rounded-full bg-wood-dark sm:h-16" />
            <button
              type="button"
              title="Abrir a loja (6)"
              onClick={onShop}
              className={`${BTN} bg-tool-shop ${shopOpen ? "-translate-y-2 ring-4 ring-accent" : ""}`}
            >
              <ToolArt assetKey="icone_loja" fallback={<Store className={ICON} />} />
              <span className="text-outline">Loja</span>
            </button>
          </>
        )}
        <button
          type="button"
          title={
            visiting ? "Voltar para a Minha Fazenda (V)" : "Visitar o vizinho, Fazendeiro Zé (V)"
          }
          onClick={onVisit}
          className={`${visiting ? BTN.replace("size-12", "h-12 px-4").replace("sm:size-20", "sm:h-20 sm:px-6") : BTN} bg-tool-move`}
        >
          <ToolArt
            assetKey={visiting ? "casa" : "i_vizinho"}
            fallback={<Store className={ICON} />}
          />
          <span className="text-outline whitespace-nowrap">
            {visiting ? "Minha Fazenda" : "Vizinho"}
          </span>
        </button>
      </div>
    </nav>
  );
}
