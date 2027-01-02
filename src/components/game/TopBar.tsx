import { Music, Settings } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FUEL_EVERY_MS, fuelMax, titleForLevel, xpForLevel } from "@/game/data";
import { itemFxOn } from "@/game/fx";
import type { GameState } from "@/game/logic";
import { CashIcon, CoinIcon } from "./icons";
import { HUD_ART } from "./hudArt";
import { GUIDE_HEAD } from "./fazioniGuideArt";
import { KeepOnScreen } from "./KeepOnScreen";

interface Props {
  state: GameState;
  /** Combustível de agora (já somadas as recargas) e quanto falta para o próximo. */
  fuel: number;
  fuelNextMs: number;
  visiting: boolean;
  /** Nome da fazenda visitada (o Zé, se não vier). */
  visitName?: string;
  onSettings: () => void;
  onToggleSound: () => void;
  /** Música calma e som de fundo; sem onToggleMusic, o botão de música não aparece. */
  musicOn?: boolean | undefined;
  onToggleMusic?: (() => void) | undefined;
  /** Abre o mural de troféus (com quantos prêmios esperam resgate). */
  onTrophies?: (() => void) | undefined;
  /** Abre o Como jogar, com o Fazioni explicando. */
  onHelp?: (() => void) | undefined;
  trophyBadge?: number;
  /** Visual da época (barra de XP dourada, dinheiro numa faixa escura no centro, botões azuis). */
  classic?: boolean;
  /** O que vem logo abaixo de "Minha Fazenda" (o botão de Missões), no mesmo fluxo, sem sobrepor. */
  children?: ReactNode;
}

const fmt = (n: number) => n.toLocaleString("pt-BR");
/** No celular, valores grandes ficam curtos (123 mil) para caber. */
const short = (n: number) =>
  n >= 100_000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil` : fmt(n);

/**
 * Contador de combustível que explica a si mesmo: mostra "+1 em Ns" enquanto enche e, ao tocar,
 * abre um balão com de onde vem e para que serve (antes só havia o title, que o celular não mostra).
 */
function FuelCounter({
  fuel,
  max,
  nextMs,
  className,
  icon,
}: {
  fuel: number;
  max: number;
  nextMs: number;
  className: string;
  icon: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const full = fuel >= max;
  const secs = Math.max(1, Math.ceil(nextMs / 1000));
  const every = Math.round(FUEL_EVERY_MS / 1000);
  return (
    <div ref={ref} className="pointer-events-auto relative">
      <button
        type="button"
        id="hud-fuel"
        className={className}
        aria-label={`Combustível: ${fuel} de ${max}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        <span data-testid="hud-combustivel">{fuel}</span>
        {!full && (
          <span className="whitespace-nowrap text-[9px] font-bold opacity-90 sm:text-[11px]">
            +1 em {secs}s
          </span>
        )}
      </button>
      {open && (
        // No iPhone o contador fica à direita do painel: o balão é empurrado para dentro da tela.
        <KeepOnScreen className="absolute left-1/2 top-full z-50 mt-2 w-60 -translate-x-1/2 sm:w-64">
          <div
            role="dialog"
            aria-label="Combustível das máquinas"
            className="animate-pop rounded-2xl border-2 border-wood-dark bg-card px-3 py-2 text-left text-xs font-bold leading-snug text-foreground shadow-lg sm:text-sm"
          >
            <p className="font-display text-sm font-extrabold sm:text-base">
              Combustível das máquinas e da pescaria: {fuel} de {max}
            </p>
            <p className="mt-1">
              {full ? "Tanque cheio." : `Enche sozinho: +1 a cada ${every}s. Próximo em ${secs}s.`}
            </p>
            <p className="mt-1">Subir de nível enche o tanque e aumenta ele em 2.</p>
            {itemFxOn() && (
              <p className="mt-1">
                Também ganha: presente da Cerejeira em Flor e o veículo Trator, que às vezes acha
                combustível ao arar.
              </p>
            )}
            <p className="mt-1 text-muted-foreground">
              Gasta 1 por uso do Trator, da Semeadeira e da Colheitadeira.
            </p>
          </div>
        </KeepOnScreen>
      )}
    </div>
  );
}

/** Estrela dourada com o número do nível, no fim da barra de XP. */
function LevelStar({ level }: { level: number }) {
  return (
    <div className="relative -ml-3 size-11 shrink-0 sm:size-14" aria-label={`Nível ${level}`}>
      <svg
        viewBox="0 0 48 48"
        className="size-full drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]"
        aria-hidden="true"
      >
        <path
          d="M24 2 L30 17 L46 18 L33.5 28 L38 44 L24 35 L10 44 L14.5 28 L2 18 L18 17 Z"
          fill="#ffd23f"
          stroke="#7a4a00"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M24 7 L28.5 18.5 L40 19 L24 12 Z" fill="#fff6c2" opacity="0.7" />
      </svg>
      <span
        data-testid="hud-nivel"
        className="hud-text absolute inset-0 flex items-center justify-center pt-1 font-display text-base font-black text-white sm:text-lg"
      >
        {level}
      </span>
    </div>
  );
}

/**
 * Topo no estilo dos jogos de fazenda de 2009: nada de barra, os números flutuam sobre o cenário
 * com contorno preto. XP ciano terminando na estrela do nível; moedas, notas e combustível ao
 * lado; embaixo, o nome da fazenda (o botão de Missões fica logo abaixo dele).
 */
export function TopBar({
  state,
  fuel,
  fuelNextMs,
  visiting,
  visitName = "Fazenda do Zé",
  onSettings,
  onToggleSound,
  musicOn,
  onToggleMusic,
  onTrophies,
  onHelp,
  trophyBadge = 0,
  classic = false,
  children,
}: Props) {
  const off = state.muted;
  if (classic)
    return (
      <ClassicTop
        state={state}
        fuel={fuel}
        fuelNextMs={fuelNextMs}
        visiting={visiting}
        visitName={visitName}
        onSettings={onSettings}
        onToggleSound={onToggleSound}
        musicOn={musicOn}
        onToggleMusic={onToggleMusic}
        onTrophies={onTrophies}
        onHelp={onHelp}
        trophyBadge={trophyBadge}
      >
        {children}
      </ClassicTop>
    );
  const max = fuelMax(state.level);
  const base = xpForLevel(state.level);
  const need = xpForLevel(state.level + 1) - base;
  const cur = state.xp - base;
  const pct = Math.min(100, Math.round((cur / need) * 100));
  const roundBtn =
    "glossy-soft pointer-events-auto flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink/70 bg-card text-foreground shadow-md transition-transform hover:scale-105 active:scale-95";
  const counter =
    "hud-text flex items-center gap-1 font-display text-lg font-black text-white sm:text-2xl";

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:p-3 sm:pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center" title={titleForLevel(state.level)}>
            <div
              id="hud-xp"
              role="progressbar"
              aria-label="Progresso de XP"
              aria-valuemin={0}
              aria-valuemax={need}
              aria-valuenow={cur}
              className="relative h-5 w-28 overflow-hidden rounded-full border-2 border-[#0b3550] bg-[#0b3550]/70 shadow-[0_2px_0_rgba(0,0,0,0.5)] sm:h-6 sm:w-52"
            >
              <div
                className="h-full rounded-full bg-gradient-to-b from-[#7ff3ff] to-[#14b5d8] transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
              <span
                data-testid="hud-xp-texto"
                className="hud-text absolute inset-0 flex items-center justify-center whitespace-nowrap text-[10px] font-black text-white sm:text-xs"
              >
                {cur}/{need}
              </span>
            </div>
            <LevelStar level={state.level} />
          </div>
          <div className="flex items-center gap-2.5 sm:gap-4">
            <div
              id="hud-coins"
              className={counter}
              title="Moedas de Ouro"
              aria-label={`Moedas de Ouro: ${state.coins}`}
            >
              <CoinIcon className="size-6 sm:size-8" />
              <span data-testid="hud-moedas">
                <span className="sm:hidden">{short(state.coins)}</span>
                <span className="hidden sm:inline">{fmt(state.coins)}</span>
              </span>
            </div>
            <div
              id="hud-cash"
              className={counter}
              title="Notas Verdes"
              aria-label={`Notas Verdes: ${state.cash}`}
            >
              <CashIcon className="h-5 w-7 sm:h-6 sm:w-8" />
              <span data-testid="hud-notas">{fmt(state.cash)}</span>
            </div>
            <FuelCounter
              fuel={fuel}
              max={max}
              nextMs={fuelNextMs}
              className={counter}
              icon={
                <span aria-hidden="true" className="text-base sm:text-xl">
                  ⛽
                </span>
              }
            />
          </div>
        </div>
        <h1 className="hud-text font-display text-base font-black leading-tight text-white sm:text-xl">
          {visiting ? visitName : "Minha Fazenda"}
        </h1>
        {children}
      </div>

      <div className="flex shrink-0 gap-1.5">
        {onHelp && !visiting && (
          <button
            type="button"
            onClick={onHelp}
            aria-label="Como jogar"
            title="Como jogar: o Fazioni explica"
            className={`${roundBtn} relative overflow-visible p-0`}
          >
            <img
              src={GUIDE_HEAD}
              alt=""
              className="size-full rounded-full object-cover object-top"
            />
            <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full border border-white bg-[#f09a1c] text-[10px] font-black leading-none text-white shadow sm:size-5 sm:text-xs">
              ?
            </span>
          </button>
        )}
        {onTrophies && (
          <button
            type="button"
            onClick={onTrophies}
            aria-label={
              trophyBadge > 0
                ? `Mural de troféus: ${trophyBadge} prêmios para resgatar`
                : "Mural de troféus"
            }
            title="Mural de troféus"
            className={`${roundBtn} relative`}
          >
            <span aria-hidden="true" className="text-base leading-none">
              🏆
            </span>
            {trophyBadge > 0 && (
              <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-destructive px-1 text-[10px] font-black leading-4 text-destructive-foreground">
                {trophyBadge}
              </span>
            )}
          </button>
        )}
        {onToggleMusic && (
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicOn ? "Desligar música" : "Ligar música"}
            aria-pressed={!!musicOn}
            title={musicOn ? "Música ligada" : "Música desligada"}
            className={`${roundBtn} relative`}
          >
            <Music className={`size-4 ${musicOn ? "" : "opacity-50"}`} aria-hidden="true" />
            {!musicOn && <MutedSlash />}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={off ? "Ligar efeitos sonoros" : "Desligar efeitos sonoros"}
          title={off ? "Efeitos sonoros desligados" : "Efeitos sonoros ligados"}
          className={roundBtn}
        >
          <span aria-hidden="true" className="text-base leading-none">
            {off ? "🔇" : "🔊"}
          </span>
        </button>
        <button type="button" onClick={onSettings} aria-label="Configurações" className={roundBtn}>
          <Settings className="size-4" />
        </button>
      </div>
    </header>
  );
}

/** Botão redondo azul e brilhante do topo, no estilo dos jogos de navegador de 2009. */
const BLUE =
  "pointer-events-auto relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-[#0d3f7a] bg-[radial-gradient(circle_at_50%_30%,#9fdcff_0%,#3a9df0_45%,#1663c4_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_0_#0a2e5a] transition-transform hover:scale-105 active:scale-95 sm:size-10";

/** Painel escuro e translúcido onde ficam o XP e o dinheiro. */
const PANEL =
  "rounded-lg border border-black/40 bg-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(0,0,0,0.3)]";

/** Número do XP curto: até 99.999 inteiro, depois em mil (123 mil). */
const xpShort = (n: number) =>
  n >= 100_000 ? `${Math.floor(n / 1000).toLocaleString("pt-BR")} mil` : String(n);

/** Balãozinho de fala amarelo, ao lado do nome da fazenda. */
function Balloon() {
  return (
    <img
      src={HUD_ART.balao}
      alt=""
      aria-hidden="true"
      className="size-4 shrink-0 object-contain drop-shadow-[0_1px_0_rgba(0,0,0,0.5)] sm:size-5"
    />
  );
}

/**
 * Topo clássico, como nos jogos de fazenda de 2009: à esquerda um painel escuro com a barra de XP
 * laranja, a estrelinha e o nível; embaixo o nome da fazenda com o balão; no centro, outro painel
 * escuro com moedas, notas e combustível; à direita, os botões azuis redondos lado a lado.
 */
function ClassicTop({
  state,
  fuel,
  fuelNextMs,
  visiting,
  visitName = "Fazenda do Zé",
  onSettings,
  onToggleSound,
  musicOn,
  onToggleMusic,
  onTrophies,
  onHelp,
  trophyBadge = 0,
  children,
}: Omit<Props, "classic">) {
  const off = state.muted;
  const max = fuelMax(state.level);
  const base = xpForLevel(state.level);
  const need = xpForLevel(state.level + 1) - base;
  const cur = state.xp - base;
  const pct = Math.min(100, Math.round((cur / need) * 100));
  /** Texto do XP que sempre cabe na barra: números grandes viram "mil". */
  const xpText = `${xpShort(Math.max(0, cur))}/${xpShort(need)}`;
  const money =
    "flex items-center gap-1 font-display text-sm font-black text-white [text-shadow:0_1px_0_rgba(0,0,0,0.8)] sm:gap-1.5 sm:text-lg";
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start gap-1.5 p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] sm:gap-3 sm:p-3 sm:pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex min-w-0 shrink-0 flex-col gap-1">
        <div
          className={`${PANEL} pointer-events-auto flex w-max items-center gap-1 py-1 pl-1 pr-2 sm:gap-1.5 sm:pl-1.5 sm:pr-2.5`}
          title={titleForLevel(state.level)}
        >
          <div
            id="hud-xp"
            role="progressbar"
            aria-label="Progresso de XP"
            aria-valuemin={0}
            aria-valuemax={need}
            aria-valuenow={cur}
            className="relative h-4 w-[88px] shrink-0 overflow-hidden rounded-full border border-black/70 bg-[#3a2410] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)] sm:h-5 sm:w-40"
          >
            <div
              className="h-full rounded-full bg-gradient-to-b from-[#ffc46b] via-[#f08a24] to-[#c9600d] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
            <span
              data-testid="hud-xp-texto"
              className={`absolute inset-0 flex items-center justify-center overflow-hidden whitespace-nowrap px-1.5 font-black leading-none tracking-tight text-white [text-shadow:0_1px_0_rgba(0,0,0,0.8)] ${xpText.length > 9 ? "text-[7px] sm:text-[10px]" : "text-[8px] sm:text-[11px]"}`}
            >
              {xpText}
            </span>
          </div>
          <img
            src={HUD_ART.estrela}
            alt=""
            className="size-4 shrink-0 object-contain drop-shadow-[0_1px_0_rgba(0,0,0,0.6)] sm:size-5"
          />
          <span
            data-testid="hud-nivel"
            aria-label={`Nível ${state.level}`}
            className="shrink-0 whitespace-nowrap font-display text-base font-black leading-none tabular-nums text-white [text-shadow:0_1px_0_rgba(0,0,0,0.8)] sm:text-2xl"
          >
            {state.level}
          </span>
        </div>
        <h1 className="hud-text flex items-center gap-1 pl-0.5 font-display text-xs font-black leading-tight text-white sm:text-base">
          <Balloon />
          {visiting ? visitName : "Minha Fazenda"}
        </h1>
        {/* As Missões não alargam a coluna: assim o painel do dinheiro cabe no iPhone. */}
        <div className="w-0">{children}</div>
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        <div
          className={`${PANEL} pointer-events-auto flex items-center gap-1.5 px-1.5 py-1 sm:min-w-72 sm:gap-6 sm:px-5 sm:py-1.5`}
        >
          <div
            id="hud-coins"
            className={money}
            title="Moedas de Ouro"
            aria-label={`Moedas de Ouro: ${state.coins}`}
          >
            <img
              src={HUD_ART.moedasPilha}
              alt=""
              className="h-5 w-6 object-contain sm:h-7 sm:w-8"
            />
            <span data-testid="hud-moedas">
              <span className="sm:hidden">{short(state.coins)}</span>
              <span className="hidden sm:inline">{fmt(state.coins)}</span>
            </span>
          </div>
          <div
            id="hud-cash"
            className={money}
            title="Notas Verdes"
            aria-label={`Notas Verdes: ${state.cash}`}
          >
            <img src={HUD_ART.notas} alt="" className="h-5 w-6 object-contain sm:h-7 sm:w-8" />
            <span data-testid="hud-notas">{fmt(state.cash)}</span>
          </div>
          <FuelCounter
            fuel={fuel}
            max={max}
            nextMs={fuelNextMs}
            className={money}
            icon={
              <img src={HUD_ART.combustivel} alt="" className="size-4 object-contain sm:size-6" />
            }
          />
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:gap-1.5">
        {onHelp && !visiting && (
          <button
            type="button"
            onClick={onHelp}
            aria-label="Como jogar"
            title="Como jogar: o Fazioni explica"
            className={`${BLUE} relative overflow-visible p-0`}
          >
            <img
              src={GUIDE_HEAD}
              alt=""
              className="size-full rounded-full object-cover object-top"
            />
            <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full border border-white bg-[#f09a1c] text-[10px] font-black leading-none text-white shadow sm:size-5 sm:text-xs">
              ?
            </span>
          </button>
        )}
        {onTrophies && (
          <button
            type="button"
            onClick={onTrophies}
            aria-label={
              trophyBadge > 0
                ? `Mural de troféus: ${trophyBadge} prêmios para resgatar`
                : "Mural de troféus"
            }
            title="Mural de troféus"
            className={BLUE}
          >
            <img src={HUD_ART.trofeu} alt="" className="size-5 object-contain sm:size-6" />
            {trophyBadge > 0 && (
              <span className="absolute -right-1 -top-1.5 flex size-4 items-center justify-center rounded-full border border-white bg-[#e5262b] text-[10px] font-black leading-none text-white shadow sm:size-5">
                !
              </span>
            )}
          </button>
        )}
        {onToggleMusic && (
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicOn ? "Desligar música" : "Ligar música"}
            aria-pressed={!!musicOn}
            title={musicOn ? "Música ligada" : "Música desligada"}
            className={`${BLUE} relative`}
          >
            <Music
              className={`size-5 text-white drop-shadow sm:size-6 ${musicOn ? "" : "opacity-60"}`}
              strokeWidth={2.75}
              aria-hidden="true"
            />
            {!musicOn && <MutedSlash />}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={off ? "Ligar efeitos sonoros" : "Desligar efeitos sonoros"}
          title={off ? "Efeitos sonoros desligados" : "Efeitos sonoros ligados"}
          className={BLUE}
        >
          <img
            src={off ? HUD_ART.mudo : HUD_ART.som}
            alt=""
            className="size-5 object-contain sm:size-6"
          />
        </button>
        <button type="button" onClick={onSettings} aria-label="Configurações" className={BLUE}>
          <img src={HUD_ART.config} alt="" className="size-5 object-contain sm:size-6" />
        </button>
      </div>
    </header>
  );
}

/** Risco vermelho por cima do botão de música desligada. */
function MutedSlash() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 h-[3px] w-[70%] -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-[#e5262b] shadow"
    />
  );
}
