import { ChevronLeft, ChevronRight, Clock, Star } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CROPS,
  CROP_ORDER,
  EXPANSIONS,
  MASTERY_GOALS,
  STRUCTURES,
  STRUCTURE_ORDER,
  formatTime,
  masteryStars,
  type CropId,
  type ShopSection,
  type StructureId,
} from "@/game/data";
import { nextExpansion, type GameState } from "@/game/logic";
import { Sprite } from "./Sprite";
import { CoinIcon } from "./icons";

export type ShopTab = "sementes" | ShopSection | "veiculos" | "expansoes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: ShopTab;
  onTabChange: (tab: ShopTab) => void;
  state: GameState;
  plantMode: boolean;
  onPickSeed: (id: CropId) => void;
  onPickStructure: (id: StructureId) => void;
  onBuyExpansion: () => void;
}

const TABS: [ShopTab, string][] = [
  ["sementes", "Sementes"],
  ["arvores", "Árvores"],
  ["animais", "Animais"],
  ["construcoes", "Construções"],
  ["decoracoes", "Decorações"],
  ["veiculos", "Veículos"],
  ["expansoes", "Expansão"],
];

/** Máquinas da loja ficam na aba Veículos, e não em Construções. */
const VEHICLES: StructureId[] = ["trator", "semeadeira", "colheitadeira"];

/** Sub-filtros de cada aba: nome e quem entra. */
const CROP_GROUPS: Record<string, CropId[]> = {
  Grãos: ["trigo", "milho"],
  Frutas: ["morango", "melancia"],
  Vegetais: ["cenoura", "tomate", "abobora"],
  Flores: ["girassol"],
};
const ANIMAL_GROUPS: Record<string, (id: StructureId) => boolean> = {
  Aves: (id) => /galinha|pato|ganso|peru|avestruz|galinheiro/.test(id),
  Gado: (id) => /vaca|porco|ovelha|cabra/.test(id),
  Cavalos: (id) => /cavalo|potrinho/.test(id),
  Outros: (id) => /coelho|cachorro|gato|colmeia/.test(id),
};

interface Card {
  key: string;
  name: string;
  preview: ReactNode;
  xp?: number;
  time?: number;
  sellFor?: number;
  cost: number;
  level: number;
  note?: ReactNode;
  /** Texto no lugar do botão, quando o item não pode ser comprado (ex.: expansão já feita). */
  status?: string;
  action: string;
  onPick: () => void;
}

/** Quantas colunas cabem: menos no celular, para nada ficar cortado. */
function useColumns() {
  const [cols, setCols] = useState(5);
  useEffect(() => {
    const update = () => setCols(window.innerWidth < 420 ? 2 : window.innerWidth < 640 ? 3 : 5);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return cols;
}

function ItemCard({ card, state }: { card: Card; state: GameState }) {
  const locked = state.level < card.level;
  const missing = card.cost - state.coins;
  return (
    <li className="flex min-w-0 flex-col items-center rounded-[18px] border-2 border-[#e2c88f] bg-[#fdf3d8] px-1.5 pb-2 pt-1.5 text-center text-[#3b2610] shadow-[0_3px_0_rgba(60,35,10,0.45)]">
      <h3 className="w-full truncate font-display text-sm font-black leading-tight sm:text-base">
        {card.name}
      </h3>
      <div className="flex h-16 w-full items-end justify-center overflow-hidden sm:h-20">
        <div className={locked ? "grayscale" : ""}>{card.preview}</div>
      </div>
      <div className="min-h-[2.4rem] text-[11px] font-bold leading-tight sm:text-xs">
        {(card.xp !== undefined || card.time !== undefined) && (
          <p className="flex items-center justify-center gap-1.5">
            {card.xp !== undefined && <span>XP: {card.xp}</span>}
            {card.time !== undefined && (
              <span className="inline-flex items-center gap-0.5">
                <Clock className="size-3" />
                {formatTime(card.time)}
              </span>
            )}
          </p>
        )}
        {card.sellFor !== undefined && <p>Vender por: {card.sellFor}</p>}
        {card.note}
      </div>
      {locked ? (
        <div className="mt-1 rounded-xl border-2 border-[#3a2412] bg-gradient-to-b from-[#7a5435] to-[#4e321c] px-2 py-1 font-display text-xs font-black leading-tight text-[#fdf3d8] shadow-inner">
          Bloqueado
          <br />
          Nível {card.level}
        </div>
      ) : (
        <>
          <div className="mt-0.5 flex items-center gap-1 font-display text-lg font-black">
            <CoinIcon className="size-5" />
            {card.cost.toLocaleString("pt-BR")}
          </div>
          {card.status ? (
            <div className="mt-1 rounded-lg bg-[#e8d6a8] px-2 py-0.5 text-xs font-extrabold text-[#6b5233]">
              {card.status}
            </div>
          ) : (
            <button
              type="button"
              disabled={missing > 0}
              onClick={card.onPick}
              aria-label={`${card.action} ${card.name}`}
              className="mt-1 rounded-lg border-2 border-[#2f6d14] bg-gradient-to-b from-[#7fd34f] to-[#3e9a22] px-3 py-0.5 font-display text-xs font-black text-white shadow-[0_2px_0_#1f4d0c] [text-shadow:0_1px_0_#1f4d0c] transition-transform hover:-translate-y-0.5 disabled:from-[#c9bfa6] disabled:to-[#a99c7d] disabled:border-[#857a5e] disabled:shadow-none sm:text-sm"
            >
              {missing > 0 ? `Faltam ${missing}` : card.action}
            </button>
          )}
        </>
      )}
    </li>
  );
}

/** Plaquinha de madeira das abas e dos filtros. */
function Plaque({
  on,
  children,
  onClick,
  small = false,
}: {
  on: boolean;
  children: ReactNode;
  onClick: () => void;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`shrink-0 rounded-xl border-2 font-display font-black shadow-[0_2px_0_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5 ${small ? "px-2.5 py-0.5 text-xs sm:text-sm" : "px-3 py-1 text-sm sm:text-base"} ${
        on
          ? "border-[#8a5a00] bg-gradient-to-b from-[#ffe58a] to-[#f5b92e] text-[#3b2610]"
          : "border-[#3a2412] bg-gradient-to-b from-[#a8743e] to-[#6e4521] text-[#fdf3d8] [text-shadow:0_1px_0_#000]"
      }`}
    >
      {children}
    </button>
  );
}

export function ShopDialog({
  open,
  onOpenChange,
  tab,
  onTabChange,
  state,
  plantMode,
  onPickSeed,
  onPickStructure,
  onBuyExpansion,
}: Props) {
  const cols = useColumns();
  const perPage = cols * 2;
  const [filter, setFilter] = useState("Todos");
  const [page, setPage] = useState(0);
  useEffect(() => {
    setFilter("Todos");
    setPage(0);
  }, [tab]);
  useEffect(() => setPage(0), [filter, perPage]);

  const structureCard = (id: StructureId): Card => {
    const def = STRUCTURES[id];
    return {
      key: id,
      name: def.name,
      preview: (
        <div style={{ zoom: def.w === 2 ? 0.42 : 0.55 }}>
          <Sprite assetKey={def.asset} tiles={def.w} />
        </div>
      ),
      ...(def.produce ? { xp: def.produce.xp, time: def.produce.everyMs } : {}),
      sellFor: Math.floor(def.cost / 2),
      cost: def.cost,
      level: def.level,
      action: "Comprar",
      onPick: () => onPickStructure(id),
    };
  };

  const listed = (which: ShopSection) =>
    STRUCTURE_ORDER.filter(
      (id) => STRUCTURES[id].tab === which && !STRUCTURES[id].hidden && !VEHICLES.includes(id),
    );

  const next = nextExpansion(state);
  let groups: string[] = [];
  let cards: Card[] = [];
  if (tab === "sementes") {
    groups = Object.keys(CROP_GROUPS);
    cards = CROP_ORDER.filter((id) => filter === "Todos" || CROP_GROUPS[filter]?.includes(id)).map(
      (id) => {
        const def = CROPS[id];
        const stars = masteryStars(state.stats.harvested[id]);
        return {
          key: id,
          name: def.name,
          preview: (
            <div style={{ zoom: 0.75 }}>
              <Sprite assetKey={`${id}_4`} />
            </div>
          ),
          xp: def.xp,
          time: def.growMs,
          sellFor: def.coins,
          cost: def.cost,
          level: def.level,
          note: (
            <span
              className="mt-0.5 flex items-center justify-center gap-0.5"
              title="Cada estrela de maestria rende +5% de moedas nesta cultura"
            >
              {MASTERY_GOALS.map((goal, i) => (
                <Star
                  key={goal}
                  aria-hidden="true"
                  className={`size-3 ${i < stars ? "fill-gold text-gold-deep" : "text-[#c9b27e]"}`}
                />
              ))}
            </span>
          ),
          action: plantMode ? "Plantar" : "Comprar",
          onPick: () => onPickSeed(id),
        };
      },
    );
  } else if (tab === "animais") {
    groups = Object.keys(ANIMAL_GROUPS);
    const fit = ANIMAL_GROUPS[filter];
    cards = listed("animais")
      .filter((id) => !fit || fit(id))
      .map(structureCard);
  } else if (tab === "veiculos") {
    cards = VEHICLES.map(structureCard);
  } else if (tab === "expansoes") {
    cards = EXPANSIONS.map((e) => {
      const owned = e.size <= state.size;
      const isNext = next?.size === e.size;
      return {
        key: `exp${e.size}`,
        name: `${e.size}x${e.size}`,
        preview: (
          <svg viewBox="-40 -2 80 44" className="h-14 w-20" aria-hidden="true">
            <polygon
              points="0,0 36,18 0,36 -36,18"
              fill="#8fc24a"
              stroke="#5e8a2a"
              strokeWidth="1.5"
            />
            <polygon
              points={`0,0 ${(36 * state.size) / e.size},${(18 * state.size) / e.size} 0,${(36 * state.size) / e.size} ${(-36 * state.size) / e.size},${(18 * state.size) / e.size}`}
              fill="#b5dd6a"
              stroke="#7a4f22"
              strokeWidth="1.5"
            />
          </svg>
        ),
        cost: e.cost,
        level: e.level,
        note: owned ? undefined : <p>+{e.size * e.size - state.size * state.size} quadrados</p>,
        ...(owned
          ? { status: "Já é seu" }
          : !isNext
            ? { status: `Antes: ${next?.size}x${next?.size}` }
            : {}),
        action: "Expandir",
        onPick: onBuyExpansion,
      };
    });
  } else {
    cards = listed(tab).map(structureCard);
  }

  const pages = Math.max(1, Math.ceil(cards.length / perPage));
  const current = Math.min(page, pages - 1);
  const shown = cards.slice(current * perPage, current * perPage + perPage);
  const arrow =
    "absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#3a2412] bg-gradient-to-b from-[#fdf3d8] to-[#e2c88f] text-[#3b2610] shadow-[0_3px_0_rgba(0,0,0,0.45)] disabled:opacity-30 sm:size-12";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto rounded-3xl border-[5px] border-[#4e2f12] p-2 pt-3 shadow-2xl sm:p-4 [background:repeating-linear-gradient(0deg,#9a6232_0px,#9a6232_34px,#86532a_34px,#86532a_36px),#9a6232]">
        <DialogTitle className="sr-only">Loja do Sítio</DialogTitle>
        <DialogDescription className="sr-only">
          {plantMode
            ? "Escolha a semente para plantar neste canteiro."
            : "Sementes, árvores, animais, construções, decorações, veículos e expansões."}
        </DialogDescription>

        <div
          role="tablist"
          className="flex gap-1.5 overflow-x-auto pb-1 pr-8 sm:flex-wrap sm:pr-10"
        >
          {TABS.map(([value, label]) => (
            <Plaque key={value} on={tab === value} onClick={() => onTabChange(value)}>
              {label}
            </Plaque>
          ))}
        </div>
        {groups.length > 0 && (
          <div role="tablist" className="mt-1 flex gap-1.5 overflow-x-auto pb-1">
            {["Todos", ...groups].map((g) => (
              <Plaque key={g} small on={filter === g} onClick={() => setFilter(g)}>
                {g}
              </Plaque>
            ))}
          </div>
        )}

        <div className="relative mt-2 px-6 sm:px-10">
          <button
            type="button"
            aria-label="Página anterior"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
            className={`${arrow} -left-1`}
          >
            <ChevronLeft className="size-6" />
          </button>
          {shown.length === 0 ? (
            <p className="py-10 text-center font-display font-black text-[#fdf3d8]">
              Nada por aqui ainda.
            </p>
          ) : (
            <ul
              className="grid gap-2 sm:gap-3"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {shown.map((c) => (
                <ItemCard key={c.key} card={c} state={state} />
              ))}
            </ul>
          )}
          <button
            type="button"
            aria-label="Próxima página"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
            className={`${arrow} -right-1`}
          >
            <ChevronRight className="size-6" />
          </button>
        </div>
        {pages > 1 && (
          <p className="mt-1 text-center font-display text-xs font-black text-[#fdf3d8] [text-shadow:0_1px_0_#000]">
            Página {current + 1} de {pages}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
