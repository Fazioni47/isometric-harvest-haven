import { Lock } from "lucide-react";
import { HUD_ART, type HudArt } from "./hudArt";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { MACHINES, MACHINE_ORDER, type MachineId } from "@/game/data";

/** "store" guarda no baú o item tocado no terreno. */
export type Tool = "select" | "hoe" | "water" | "shovel" | "move" | "store" | MachineId;

/**
 * Cartões da barra de amigos: você, o Fazioni e o Zé, os amigos de verdade ("amigo:<id>"), o botão
 * "amigos" que abre a janela, e os vizinhos de mentirinha.
 */
export interface Friend {
  id: "voce" | "ze" | "amigos" | string;
  name: string;
  level: number;
  points: number;
  art?: AssetKey;
  /** Desenho que não está no mapa de artes (o rosto do Fazioni). */
  url?: string;
  emoji?: string;
  /** Bolinha vermelha com o número (mensagens não lidas, pedidos de amizade). */
  badge?: number;
}

interface Props {
  tool: Tool;
  shopOpen: boolean;
  visiting: boolean;
  /** Qual vizinho está sendo visitado (para marcar o cartão dele). */
  visitingId?: string | null;
  level: number;
  fuel: number;
  fuelMax: number;
  /** Milissegundos até o próximo litro (0 com o tanque cheio). */
  fuelNextMs?: number;
  friends: Friend[];
  missionsOpen: boolean;
  missionsBadge: number;
  /** Pedidos prontos para entregar (selinho do celeiro no visual clássico). */
  ordersBadge?: number;
  /** Celeiro do visual clássico: abre os pedidos e a despensa. */
  onBarn?: () => void;
  giftReady: boolean;
  /** Ferramenta que os primeiros passos pedem para tocar. */
  attention?: Tool | null;
  onTool: (tool: Tool) => void;
  onMachine: (machine: MachineId) => void;
  onShop: () => void;
  onMissions: () => void;
  onGift: () => void;
  onFriend: (id: string) => void;
  /** Baú (inventário): abre a janela dos itens guardados. */
  onInventory: () => void;
  inventoryOpen?: boolean;
  /** Quantos itens estão guardados no baú. */
  inventoryCount?: number;
  /** Visual da época: moldura dourada, cartas de vizinho, Loja e ferramentas verdes brilhantes. */
  classic?: boolean;
}

const img = (key: AssetKey, className: string, style?: React.CSSProperties) => {
  const url = ASSETS[key].imageUrl;
  return url ? (
    <img src={url} alt="" draggable={false} className={className} style={style} />
  ) : null;
};

const GREEN =
  "relative flex size-10 items-center justify-center rounded-xl border-2 border-[#dff7b8] bg-gradient-to-b from-[#7fd34f] to-[#3e8e27] shadow-[0_3px_0_#235a14] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:size-14";

/** Botão verde quadrado e brilhante do visual clássico (o brilho de cima vem de um span). */
const GREEN_CLASSIC =
  "relative flex size-12 items-center justify-center rounded-[30%] bg-[length:100%_100%] bg-no-repeat drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:size-[60px]";
const GREEN_BG = { backgroundImage: `url(${HUD_ART.botaoVerde})` };
/** Selinho branco com seta para cima, no canto das ferramentas. */
const UP_BADGE = (
  <img
    src={HUD_ART.selo}
    alt=""
    aria-hidden="true"
    draggable={false}
    className="absolute right-0.5 top-0.5 z-10 size-4 sm:size-5"
  />
);

const fmt = (n: number) => n.toLocaleString("pt-BR");

/**
 * Barra de baixo no estilo de 2009: amigos numa moldura de madeira, o botão LOJA de pergaminho e a
 * grade verde 3x2 com as ferramentas.
 */
export function BottomHud(props: Props) {
  const { tool, visiting, level, fuel, fuelMax, friends, attention, classic = false } = props;
  const fuelNextMs = props.fuelNextMs ?? 0;
  const greenCls = classic ? GREEN_CLASSIC : GREEN;
  const [toolsOpen, setToolsOpen] = useState(false);
  const moreActive = tool === "move" || tool === "water" || tool in MACHINES;
  const gridRef = useRef<HTMLDivElement>(null);
  // O leque da seta fecha ao tocar fora dele (no mapa ou em outro botão).
  useEffect(() => {
    if (!toolsOpen) return;
    const close = (e: PointerEvent) => {
      if (!gridRef.current?.contains(e.target as Node)) setToolsOpen(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [toolsOpen]);
  /**
   * A seta abre o leque de Mover, Regador e máquinas. Com uma delas escolhida, a seta mostra a
   * ferramenta e um toque volta para a seta comum.
   */
  const tapArrow = () => {
    if (moreActive) {
      setToolsOpen(false);
      props.onTool("select");
    } else if (tool === "select") {
      setToolsOpen((o) => !o);
    } else {
      props.onTool("select");
      setToolsOpen(true);
    }
  };
  // No HUD clássico o destaque fica dentro do botão (sem subir nem vazar), para não cobrir
  // os botões de zoom logo acima.
  const ring = (on: boolean, nudge = false) =>
    on
      ? classic
        ? "ring-[3px] ring-inset ring-[#ffd84a] brightness-110"
        : "-translate-y-1 ring-4 ring-accent"
      : nudge
        ? "animate-nudge"
        : "";

  const green = (
    id: string,
    label: string,
    icon: ReactNode,
    onClick: () => void,
    on = false,
    nudge = false,
    extra?: ReactNode,
    badge = false,
  ) => (
    <button
      key={id}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className={`${greenCls} ${ring(on, nudge)}`}
      style={classic ? GREEN_BG : undefined}
    >
      <span className="relative">{icon}</span>
      {extra ?? (classic && badge ? UP_BADGE : null)}
    </button>
  );
  const ICON = "size-7 object-contain drop-shadow-[0_2px_0_rgba(0,0,0,0.5)] sm:size-10";
  /** No visual clássico, os ícones vetoriais nítidos; senão, as artes de sempre. */
  const icon = (key: AssetKey, vector: HudArt, cls = ICON) =>
    classic ? (
      <img
        src={HUD_ART[vector]}
        alt=""
        draggable={false}
        className={
          cls === ICON
            ? "size-10 object-contain drop-shadow-[0_1px_0_rgba(0,0,0,0.35)] sm:size-[52px]"
            : cls
        }
      />
    ) : (
      img(key, cls)
    );

  const gift = green(
    "presente",
    props.giftReady ? "Presente do dia disponível" : "Presente do dia",
    icon("i_presente", "presente"),
    props.onGift,
    false,
    props.giftReady,
    props.giftReady && (
      <span className="absolute -right-1 -top-1 size-3.5 rounded-full border-2 border-white bg-destructive" />
    ),
  );
  const chestOpen = !!props.inventoryOpen || tool === "store";
  const stored = props.inventoryCount ?? 0;
  const chest = green(
    "bau",
    "Baú: guardar itens sem vender",
    <img
      src={chestOpen ? HUD_ART.bauAberto : HUD_ART.bau}
      alt=""
      draggable={false}
      className={
        classic
          ? "size-10 object-contain drop-shadow-[0_1px_0_rgba(0,0,0,0.35)] sm:size-[52px]"
          : ICON
      }
    />,
    () => {
      setToolsOpen(false);
      props.onInventory();
    },
    chestOpen,
    false,
    stored > 0 && (
      <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full border border-white bg-[#7a4f22] px-0.5 text-[9px] font-black text-white">
        {stored}
      </span>
    ),
  );

  const pick = (fn: () => void) => () => {
    setToolsOpen(false);
    fn();
  };

  return (
    <nav
      aria-label="Ferramentas"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end gap-1.5 p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-3"
    >
      {/* Amigos, numa moldura de madeira clara */}
      <div
        className={
          classic
            ? "pointer-events-auto min-w-0 flex-1 rounded-xl border-[3px] border-[#a85b0c] bg-gradient-to-b from-[#ffd76a] to-[#f09a1c] p-1 shadow-[inset_0_2px_0_rgba(255,255,255,0.6),0_3px_0_#6b3a05] sm:p-1.5"
            : "pointer-events-auto min-w-0 flex-1 rounded-2xl border-[3px] border-[#7a4f22] bg-gradient-to-b from-[#e0b273] to-[#b9844a] p-1 shadow-[inset_0_2px_0_rgba(255,255,255,0.4),0_3px_0_#4d2f10] sm:p-1.5"
        }
      >
        <ul className="flex gap-1 overflow-x-auto sm:gap-1.5" aria-label="Amigos">
          {friends.map((f) => {
            const here =
              f.id === "voce" ? !visiting : visiting && f.id === (props.visitingId ?? "ze");
            return (
              <li key={f.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => props.onFriend(f.id)}
                  title={
                    f.id === "voce"
                      ? "Minha Fazenda"
                      : f.id === "amigos"
                        ? "Adicionar e conversar com amigos"
                        : `Visitar ${f.name}`
                  }
                  className={`relative flex w-12 flex-col items-center rounded-lg border-2 px-0.5 py-0.5 sm:w-20 sm:py-1 ${classic ? "bg-gradient-to-b from-[#fffbe8] to-[#f1dfa6] text-[#2f5a12] shadow-[0_2px_0_#b0700f]" : "bg-[#f6e7c1] text-[#3b2610] shadow-[0_2px_0_#8a6232]"} ${here ? "border-accent ring-2 ring-accent" : classic ? "border-[#e0b45a]" : "border-[#b08850]"}`}
                >
                  <span
                    className={`flex size-8 items-center justify-center overflow-hidden rounded-md sm:size-12 ${classic ? "bg-[#fff4cf]" : "bg-[#d9e9a8]"}`}
                  >
                    {f.art ? (
                      img(f.art, "size-full object-contain")
                    ) : f.url ? (
                      <img
                        src={f.url}
                        alt=""
                        draggable={false}
                        className="size-full object-contain"
                      />
                    ) : (
                      <span className="text-lg sm:text-2xl">{f.emoji}</span>
                    )}
                  </span>
                  <span
                    className={`w-full truncate text-center text-[9px] font-extrabold leading-tight sm:text-xs ${classic ? "uppercase" : ""}`}
                  >
                    {f.name}
                  </span>
                  {f.id === "amigos" ? (
                    <span className="text-[8px] font-bold leading-none sm:text-[10px]">Chat</span>
                  ) : (
                    <span className="text-[8px] font-bold leading-none sm:text-[10px]">
                      Nv {f.level}
                      <span className="hidden sm:inline"> · {fmt(f.points)}</span>
                    </span>
                  )}
                  {!!f.badge && (
                    <span className="absolute right-0 top-0 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] font-extrabold leading-4 text-white">
                      {f.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {!visiting && (
        <>
          {/* LOJA de pergaminho, com a cesta da colheita */}
          <button
            type="button"
            title="Abrir a loja (6)"
            onClick={props.onShop}
            style={classic ? { backgroundImage: `url(${HUD_ART.botaoLoja})` } : undefined}
            className={`pointer-events-auto relative flex shrink-0 flex-col items-center justify-center gap-0.5 transition-transform hover:-translate-y-0.5 ${classic ? "h-[100px] w-[74px] rounded-[22%] sm:h-[126px] sm:w-24" : "h-[84px] w-16 overflow-hidden rounded-xl border-[3px] sm:h-[118px] sm:w-24"} ${classic ? "border-0 bg-[length:100%_100%] bg-no-repeat drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]" : "border-[#7a4f22] bg-gradient-to-b from-[#fbf0d2] to-[#e3c78e] shadow-[inset_0_0_0_2px_#f9e9c0,0_3px_0_#4d2f10]"} ${props.shopOpen ? (classic ? "ring-[3px] ring-inset ring-[#ffd84a]" : "ring-4 ring-accent") : ""}`}
          >
            {icon(
              "carrinho_mao",
              "loja",
              classic
                ? "relative size-14 object-contain drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:size-[76px]"
                : "relative size-11 object-contain drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:size-16",
            )}
            <span
              className={`relative font-display text-sm font-black tracking-wide sm:text-lg ${classic ? "hud-text text-white" : "text-black"}`}
            >
              {classic ? "Loja" : "LOJA"}
            </span>
          </button>

          {/* Grade verde 3x2: a seta abre o leque de ferramentas; o baú guarda itens */}
          <div
            ref={gridRef}
            className="pointer-events-auto relative grid shrink-0 grid-cols-3 gap-1 sm:gap-1.5"
          >
            {green(
              "colher",
              "Seta: colher, plantar e interagir (1)",
              !moreActive
                ? icon("icone_seta", "seta")
                : tool === "water"
                  ? icon("i_regador", "regador")
                  : tool === "move"
                    ? icon("icone_mover", "mover")
                    : img(tool as AssetKey, ICON),
              tapArrow,
              tool === "select" || moreActive || toolsOpen,
              attention === "select",
              undefined,
              true,
            )}
            {green(
              "arar",
              "Enxada: arar a terra (2)",
              icon("icone_enxada", "enxada"),
              () => props.onTool("hoe"),
              tool === "hoe",
              attention === "hoe",
              undefined,
              true,
            )}
            {green(
              "vender",
              "Pá: vender ou remover (4)",
              icon("icone_pa", "pa"),
              () => props.onTool("shovel"),
              tool === "shovel",
              false,
              undefined,
              true,
            )}
            {classic ? (
              <>
                {chest}
                {gift}
                {green(
                  "celeiro",
                  "Celeiro: pedidos e despensa",
                  icon("celeiro", "celeiro"),
                  props.onBarn ?? props.onMissions,
                  false,
                  false,
                  (props.ordersBadge ?? 0) > 0 && (
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full border border-white bg-destructive text-[9px] font-black text-white">
                      {props.ordersBadge}
                    </span>
                  ),
                )}
              </>
            ) : (
              <>
                {green(
                  "missoes",
                  "Missões",
                  icon("estrela_xp", "missoes"),
                  props.onMissions,
                  props.missionsOpen,
                  false,
                  props.missionsBadge > 0 && (
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full border border-white bg-destructive text-[9px] font-black text-white">
                      {props.missionsBadge}
                    </span>
                  ),
                )}
                {gift}
                {chest}
              </>
            )}

            {toolsOpen && (
              <div className="absolute bottom-full right-0 mb-2 flex gap-1 rounded-2xl border-[3px] border-[#7a4f22] bg-[#f6e7c1] p-1.5 shadow-lg sm:gap-1.5">
                <div
                  className="flex flex-col items-center justify-center px-1 font-display text-xs font-black text-[#3b2610]"
                  title="Combustível das máquinas"
                >
                  <span aria-hidden="true">⛽</span>
                  {fuel}/{fuelMax}
                  {fuel < fuelMax && fuelNextMs > 0 && (
                    <span className="whitespace-nowrap text-[9px] font-bold leading-none">
                      +1 em {Math.ceil(fuelNextMs / 1000)}s
                    </span>
                  )}
                </div>
                {green(
                  "mover",
                  "Mover e girar (5)",
                  icon("icone_mover", "mover"),
                  pick(() => props.onTool("move")),
                  tool === "move",
                )}
                {green(
                  "regar",
                  "Regador (3)",
                  icon("i_regador", "regador"),
                  pick(() => props.onTool("water")),
                  tool === "water",
                )}
                {MACHINE_ORDER.map((m) => {
                  const locked = level < MACHINES[m].level;
                  return green(
                    m,
                    locked
                      ? `${MACHINES[m].name}: libera no nível ${MACHINES[m].level}`
                      : `${MACHINES[m].name}: ${MACHINES[m].action} 4 canteiros (1 ⛽)`,
                    img(m, `${ICON} ${locked ? "grayscale" : ""}`),
                    pick(() => props.onMachine(m)),
                    tool === m,
                    false,
                    locked && (
                      <span className="absolute -right-1 -top-1 flex items-center gap-0.5 rounded-full bg-ink px-1 text-[9px] font-bold text-white">
                        <Lock className="size-2.5" />
                        {MACHINES[m].level}
                      </span>
                    ),
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </nav>
  );
}
