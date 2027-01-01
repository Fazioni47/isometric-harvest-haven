import { ChevronLeft, ChevronRight, Clock, Star } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CASH_PRICE,
  CROPS,
  CROP_ORDER,
  EXPANSIONS,
  MASTERY_GOALS,
  PROTECTIONS,
  SPEEDUPS,
  STRUCTURES,
  STRUCTURE_ORDER,
  formatTime,
  masteryStars,
  type CropId,
  type ShopSection,
  type SpeedupKind,
  type StructureId,
} from "@/game/data";
import { nextExpansion, protectionLeft, type GameState } from "@/game/logic";
import { ASSETS } from "@/config/assetsConfig";
import { SPECIALS, SPECIAL_GROUPS, formatBRL, type Special } from "@/game/specials";
import { ShopArt } from "./ShopArt";
import { describeItem, itemFxOn, produceOf } from "@/game/fx";
import { hasRoomFor, shopRoomText } from "@/game/houses";
import { CoinIcon } from "./icons";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { ShopTabIcon } from "./ShopTabIcon";
import { platform } from "@/game/platform";

export type ShopTab =
  | "sementes"
  | ShopSection
  | "veiculos"
  | "expansoes"
  | "ajudas"
  | "especiais";

/** Ajudas pagas com Notas Verdes: proteção contra murchar (em horas) ou um acelerador. */
export type HelpPick = { protect: number } | { speed: SpeedupKind };

/** O que a loja precisa saber dos itens especiais (pagos em reais pelo Pix). */
export interface SpecialsView {
  /** Itens que o servidor diz que já foram pagos. */
  owned: readonly string[];
  /** Visuais escolhidos para usar. */
  looks: readonly string[];
  signedIn: boolean;
  /** Pagamento ligado (chave do Mercado Pago e tabela de compras prontas). */
  payEnabled: boolean;
  onBuy: (id: string) => void;
  onToggle: (id: string) => void;
}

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
  onBuyHelp: (pick: HelpPick) => void;
  specials: SpecialsView;
}

const TABS: [ShopTab, string][] = [
  ["sementes", "Sementes"],
  ["arvores", "Árvores"],
  ["animais", "Animais"],
  ["construcoes", "Construções"],
  ["decoracoes", "Decorações"],
  ["veiculos", "Veículos"],
  ["expansoes", "Expansão"],
  ["ajudas", "Ajudas"],
  ["especiais", "Especiais"],
];

/** Máquinas da loja ficam na aba Veículos, e não em Construções. */
const VEHICLES: StructureId[] = ["trator", "semeadeira", "colheitadeira"];

/** Sub-filtros de cada aba: nome e quem entra. */
const CROP_GROUPS: Record<string, CropId[]> = {
  Grãos: ["trigo", "milho"],
  Frutas: ["morango", "melancia", "abacaxi", "uva"],
  Vegetais: [
    "espinafre",
    "alface",
    "cenoura",
    "berinjela",
    "tomate",
    "pimenta",
    "abobora",
    "batata",
    "cebola",
    "repolho",
  ],
  Flores: [
    "trevo_da_sorte",
    "margarida",
    "girassol",
    "rosa_vermelha",
    "tulipa",
    "lirio",
    "orquidea",
  ],
};
const ANIMAL_GROUPS: Record<string, (id: StructureId) => boolean> = {
  Aves: (id) => /galinha|pato|ganso|peru|avestruz|pavao/.test(id),
  Gado: (id) => /vaca|porco|ovelha|cabra|bufalo|lhama/.test(id),
  Cavalos: (id) => /cavalo|potrinho/.test(id),
  Outros: (id) => /coelho|cachorro|gato/.test(id),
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
  /** Preço em reais no lugar das moedas (itens especiais). */
  priceLabel?: string;
  action: string;
  onPick: () => void;
}

/** Quantas colunas cabem: menos no celular, para nada ficar cortado. */
function useColumns() {
  const [cols, setCols] = useState(5);
  useEffect(() => {
    const update = () => setCols(window.innerWidth < 360 ? 2 : window.innerWidth < 640 ? 3 : 5);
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
    <li className="flex h-full min-w-0 flex-col items-center rounded-2xl border-2 border-[#e2c88f] bg-[#fdf3d8] px-1 pb-1.5 pt-1 text-center text-[#3b2610] shadow-[0_3px_0_rgba(60,35,10,0.45)] sm:rounded-[18px] sm:px-1.5 sm:pb-2 sm:pt-1.5">
      <h3 className="flex min-h-[2.1em] w-full items-center justify-center font-display text-[13px] font-extrabold leading-[1.05] [overflow-wrap:anywhere] sm:min-h-0 sm:text-base">
        {card.name}
      </h3>
      <div className="mt-0.5 flex h-16 w-full items-end justify-center overflow-hidden sm:h-20">
        <div className={locked ? "grayscale" : ""}>{card.preview}</div>
      </div>
      <div className="mt-1 text-[11px] font-semibold leading-tight text-[#5b3f1c] sm:text-xs">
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
      <div className="mt-auto flex flex-col items-center pt-1">
        {locked ? (
          <div className="mt-1 min-w-[5.5rem] rounded-xl border-2 border-[#3a2412] bg-gradient-to-b from-[#7a5435] to-[#4e321c] px-2 py-1 font-display text-xs font-black leading-tight text-[#fdf3d8] shadow-inner">
            Bloqueado
            <br />
            Nível {card.level}
          </div>
        ) : (
          <>
            {card.priceLabel ? (
              <div className="mt-0.5 font-display text-lg font-black text-[#2f6d14]">
                {card.priceLabel}
              </div>
            ) : (
              <div className="mt-0.5 flex items-center gap-1 font-display text-base font-black sm:text-lg">
                <CoinIcon className="size-4 sm:size-5" />
                {card.cost.toLocaleString("pt-BR")}
              </div>
            )}
            {card.status ? (
              <div className="mt-1 rounded-xl bg-[#e8d6a8] px-2.5 py-1 font-display text-[13px] font-extrabold leading-tight text-[#6b5233]">
                {card.status}
              </div>
            ) : (
              <button
                type="button"
                disabled={missing > 0}
                onClick={card.onPick}
                aria-label={`${card.action} ${card.name}`}
                className="mt-1 min-w-[5.5rem] rounded-xl border-2 border-[#2f6d14] bg-gradient-to-b from-[#7fd34f] to-[#3e9a22] px-3 py-1 font-display text-[13px] font-black text-white shadow-[0_2px_0_#1f4d0c] [text-shadow:0_1px_0_#1f4d0c] transition-transform hover:-translate-y-0.5 disabled:from-[#c9bfa6] disabled:to-[#a99c7d] disabled:border-[#857a5e] disabled:shadow-none sm:text-sm"
              >
                {missing > 0 ? `Faltam ${missing}` : card.action}
              </button>
            )}
          </>
        )}
      </div>
    </li>
  );
}

const OVERLAY_BADGE = { neve: "❄️", bandeirinhas: "🎉", sol: "☀️" } as const;

function SpecialPreview({ special }: { special: Special }) {
  if (special.target === "cenario") {
    return (
      <div className="relative h-16 w-24 overflow-hidden rounded-xl border-2 border-[#e2c88f] sm:h-20 sm:w-28">
        {(special.scene ?? ASSETS.fundo.imageUrl) && (
          <img
            src={special.scene ?? ASSETS.fundo.imageUrl ?? ""}
            alt=""
            className="size-full object-cover"
            style={special.scene ? undefined : { filter: special.filter }}
          />
        )}
        {special.overlay && (
          <span className="absolute right-1 top-0.5 text-lg">{OVERLAY_BADGE[special.overlay]}</span>
        )}
      </div>
    );
  }
  const big = special.kind === "estilo";
  return (
    <ShopArt
      assetKey={special.art ?? special.preview}
      tiles={big ? 2 : 1}
      zoom={big ? 0.42 : 0.6}
      tint={special.art ? undefined : special.filter}
    />
  );
}

/** Desenho das ajudas: escudo (proteção) ou raio sobre folha ou pata (aceleradores). */
function HelpArt({ kind }: { kind: "escudo" | SpeedupKind }) {
  return (
    <svg viewBox="0 0 64 64" className="size-14 sm:size-16" aria-hidden="true">
      {kind === "escudo" ? (
        <>
          <path
            d="M32 5 54 13v16c0 15-9 25-22 30C19 54 10 44 10 29V13Z"
            fill="#3e9a22"
            stroke="#1f4d0c"
            strokeWidth="3"
          />
          <path d="M32 11 48 17v12c0 11-6 19-16 23Z" fill="#7fd34f" />
          <path d="m21 31 8 8 15-16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="32" cy="34" r="25" fill={kind === "plantas" ? "#8fc24a" : "#e9b36a"} stroke="#5b3f1c" strokeWidth="3" />
          {kind === "plantas" ? (
            <path d="M18 46c2-16 12-24 28-26-2 16-12 25-28 26Zm0 0 14-14" fill="#3e9a22" stroke="#1f4d0c" strokeWidth="2.5" strokeLinejoin="round" />
          ) : (
            <g fill="#7a4f22">
              <ellipse cx="32" cy="42" rx="9" ry="7" />
              <circle cx="20" cy="32" r="4" />
              <circle cx="27" cy="25" r="4" />
              <circle cx="37" cy="25" r="4" />
              <circle cx="44" cy="32" r="4" />
            </g>
          )}
          <path d="M40 2 28 26h9l-6 20 18-28h-10l6-16Z" fill="#ffd23f" stroke="#8a5a00" strokeWidth="2.5" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

const hoursText = (ms: number) => {
  const h = Math.ceil(ms / 3_600_000);
  return h <= 1 ? "menos de 1h" : `${h}h`;
};

function helpCards(state: GameState, onBuy: (pick: HelpPick) => void): Card[] {
  const left = protectionLeft(state, Date.now());
  const priced = (cash: number) => ({
    cost: 0,
    level: 1,
    priceLabel: `${cash} Notas Verdes`,
    ...(state.cash < cash ? { status: `Faltam ${cash - state.cash} notas` } : {}),
  });
  const protections: Card[] = PROTECTIONS.map((p) => ({
    key: `protege${p.hours}`,
    name: `Proteção ${p.hours}h`,
    preview: <HelpArt kind="escudo" />,
    note: (
      <>
        <p className="font-semibold">Nenhuma plantação murcha por {p.hours} horas.</p>
        {left > 0 && (
          <p className="mt-0.5 font-extrabold text-[#2f6d14]">Ativa: mais {hoursText(left)}. Soma.</p>
        )}
      </>
    ),
    ...priced(p.cash),
    action: left > 0 ? "Somar" : "Comprar",
    onPick: () => onBuy({ protect: p.hours }),
  }));
  const speeds: Card[] = (Object.keys(SPEEDUPS) as SpeedupKind[]).map((kind) => ({
    key: `acelera_${kind}`,
    name: kind === "plantas" ? "Acelerador de plantações" : "Acelerador de animais",
    preview: <HelpArt kind={kind} />,
    note: (
      <p className="font-semibold">
        {kind === "plantas"
          ? `Adianta ${SPEEDUPS.plantas.hours}h em todas as plantações que estão crescendo.`
          : `Adianta ${SPEEDUPS.animais.hours}h em todos os animais e abrigos.`}
      </p>
    ),
    ...priced(SPEEDUPS[kind].cash),
    action: "Usar",
    onPick: () => onBuy({ speed: kind }),
  }));
  return [...protections, ...speeds];
}

function specialCard(special: Special, view: SpecialsView): Card {
  const owned = view.owned.includes(special.id);
  const inUse = owned && view.looks.includes(special.id);
  const base = {
    key: special.id,
    name: special.name,
    preview: <SpecialPreview special={special} />,
    note: <p className="font-semibold">{special.desc}</p>,
    cost: 0,
    level: 1,
    priceLabel: owned ? (inUse ? "Em uso" : "Já é seu") : formatBRL(special.priceCents),
  };
  if (owned)
    return { ...base, action: inUse ? "Tirar" : "Usar", onPick: () => view.onToggle(special.id) };
  if (!view.signedIn)
    return { ...base, status: "Entre na conta para comprar", action: "", onPick: () => {} };
  if (!view.payEnabled)
    return { ...base, status: "Pagamento em breve", action: "", onPick: () => {} };
  return { ...base, action: "Comprar com Pix", onPick: () => view.onBuy(special.id) };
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
      className={`inline-flex shrink-0 items-center gap-[3px] rounded-xl border-2 align-top font-display font-black shadow-[0_2px_0_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5 sm:gap-1 ${small ? "px-3 py-0.5 text-[13px] sm:text-sm" : "px-[7px] py-1 text-[13px] sm:px-3 sm:text-base"} ${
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
  onBuyHelp,
  specials,
}: Props) {
  const cols = useColumns();
  /** No celular a loja rola para baixo, sem páginas nem setas por cima dos cards. */
  const scroll = cols < 5;
  const perPage = scroll ? 999 : cols * 2;
  const [filter, setFilter] = useState("Todos");
  const [page, setPage] = useState(0);
  useEffect(() => {
    setFilter("Todos");
    setPage(0);
  }, [tab]);
  useEffect(() => setPage(0), [filter, perPage]);

  const structureCard = (id: StructureId): Card => {
    const def = STRUCTURES[id];
    const produce = produceOf(id);
    const room = shopRoomText(state, id);
    const full = !hasRoomFor(state, id);
    return {
      key: id,
      name: def.name,
      preview: <ShopArt assetKey={def.asset} tiles={def.w} zoom={def.w === 2 ? 0.42 : 0.55} />,
      ...(produce ? { xp: produce.xp, time: produce.everyMs } : {}),
      sellFor: Math.floor(def.cost / 2),
      ...(itemFxOn() || room
        ? {
            note: (
              <>
                {itemFxOn() && (
                  <p className="mt-0.5 text-[11px] font-semibold leading-tight text-[#6b4a1e]">
                    {describeItem(id)}
                  </p>
                )}
                {room && (
                  <p
                    className={`mt-0.5 text-[11px] font-extrabold leading-tight ${full ? "text-[#b3261e]" : "text-[#2f6d14]"}`}
                  >
                    {room}
                  </p>
                )}
              </>
            ),
          }
        : {}),
      ...(CASH_PRICE[id] ? { priceLabel: `${CASH_PRICE[id]} Notas Verdes` } : {}),
      ...(CASH_PRICE[id] && state.cash < CASH_PRICE[id] && state.level >= def.level
        ? { status: `Faltam ${CASH_PRICE[id]! - state.cash} notas` }
        : {}),
      ...(full && state.level >= def.level
        ? { status: id === "estufa" ? "Já tem" : "Sem vaga" }
        : {}),
      cost: def.cost,
      level: def.level,
      action: "Comprar",
      onPick: () => onPickStructure(id),
    };
  };

  const listed = (which: ShopSection) =>
    STRUCTURE_ORDER.filter(
      (id) =>
        (STRUCTURES[id].shop ?? STRUCTURES[id].tab) === which &&
        !STRUCTURES[id].hidden &&
        !VEHICLES.includes(id),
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
          preview: <ShopArt assetKey={`${id}_4`} zoom={0.75} />,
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
  } else if (tab === "ajudas") {
    cards = helpCards(state, onBuyHelp);
  } else if (tab === "especiais") {
    groups = SPECIAL_GROUPS.map((g) => g.label);
    const kind = SPECIAL_GROUPS.find((g) => g.label === filter)?.kind;
    cards = SPECIALS.filter((s) => !kind || s.kind === kind).map((s) => specialCard(s, specials));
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
      <DialogContent
        className={`max-h-[92dvh] w-[calc(100vw-1rem)] max-w-4xl grid-cols-[minmax(0,1fr)] overflow-y-auto overflow-x-hidden rounded-3xl ${HIDE_DEFAULT_CLOSE} border-[5px] border-[#4e2f12] p-2.5 pt-3 shadow-2xl sm:p-4 [background:repeating-linear-gradient(0deg,#9a6232_0px,#9a6232_34px,#86532a_34px,#86532a_36px),#9a6232]`}
      >
        <DialogTitle className="sr-only">Loja do Sítio</DialogTitle>
        <DialogDescription className="sr-only">
          {plantMode
            ? "Escolha a semente para plantar neste canteiro."
            : "Sementes, árvores, animais, construções, decorações, veículos, expansões, ajudas e itens especiais."}
        </DialogDescription>

        {/* O X flutua à direita só na altura da 1ª linha: as outras abas usam a largura toda. */}
        <div
          role="tablist"
          className="flow-root pb-0.5 [&>[role=tab]]:mr-1 [&>[role=tab]]:mb-1.5"
        >
          <div className="float-right ml-2 h-8">
            <GameClose label="Fechar a loja" className="-mt-1.5" />
          </div>
          {TABS.filter(([value]) => value !== "especiais" || platform().paidExtras).map(
            ([value, label]) => (
              <Plaque key={value} on={tab === value} onClick={() => onTabChange(value)}>
                <ShopTabIcon tab={value} />
                {label}
              </Plaque>
            ),
          )}
        </div>
        {groups.length > 0 && (
          <div role="tablist" className="mt-1 flex flex-wrap gap-1.5 pb-1">
            {["Todos", ...groups].map((g) => (
              <Plaque key={g} small on={filter === g} onClick={() => setFilter(g)}>
                {g}
              </Plaque>
            ))}
          </div>
        )}

        <div className={`relative mt-2 ${scroll ? "" : "px-6 sm:px-10"}`}>
          <button
            type="button"
            hidden={scroll}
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
            hidden={scroll}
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
