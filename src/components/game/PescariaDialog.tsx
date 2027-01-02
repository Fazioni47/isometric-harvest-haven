import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BAITS,
  BAIT_ORDER,
  BAIT_SLOW,
  FISHES,
  FISH_FIRST_XP,
  FISH_FUEL,
  FISH_ORDER,
  FUEL_EVERY_MS,
  baitCost,
  fishOf,
  fishTries,
  fuelMax,
  isFishNight,
  type BaitId,
  type FishId,
  type FishTier,
} from "@/game/data";
import { fuelNow, type GameState, type Result } from "@/game/logic";
import { sfx } from "@/game/audio";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { CashIcon, CoinIcon, XpIcon } from "./icons";
import { PescariaFundo, type PescaTema } from "./PescariaFundo";

/**
 * Pescaria de lado (01/01/2027, pedido do Guilherme com um jogo de pescaria de referência; só a
 * ideia de jogo, a arte é nossa). O Fazioni fica na canoa, os peixes nadam em três funduras (os
 * maiores no fundo, mais rápidos) e o anzol sobe e desce sozinho: toque quando ele passar num
 * peixe. Cada lançada dá 3 chances (5 com o Anzol extra). Embaixo, a barra de iscas, pagas na lançada.
 *
 * Leve no iPhone: peixes, anzol e bolhas andam por animação CSS de transform, sem laço de
 * JavaScript por quadro; o acerto é medido só no toque, pela posição dos elementos na tela.
 */
type Phase =
  | { s: "pronto" }
  | { s: "agua"; tries: number; total: number; missed: number }
  | { s: "puxando"; fish: FishId; x: number; y: number; w: number; flip: boolean }
  | { s: "fim"; fish: FishId | null; text: string; first?: boolean };

interface Props {
  state: GameState;
  now: number;
  /** Tema do cenário em uso ("normal" sem tema). */
  tema: PescaTema;
  onClose: () => void;
  /** Gasta o combustível e as iscas da lançada; false se não deu. */
  onCast: (baits: BaitId[]) => boolean;
  onLand: (fish: FishId) => Result;
}

const ART = "/sitio-arte/pescaria";
const fishUrl = (id: FishId) => `${ART}/${id}.webp`;
const GUIDE = "/sitio-arte/fazioni/guia";

/** Fundura de cada faixa (centro do peixe, % da altura da cena) e largura do peixe (% da cena). */
const LANE_Y: Record<FishTier, number> = { 1: 45, 2: 63, 3: 81 };
const FISH_W: Record<FishTier, number> = { 1: 15, 2: 19, 3: 23 };
/** Segundos para cruzar o lago: os do fundo são mais rápidos. */
const PERIOD: Record<FishTier, [number, number]> = { 1: [8, 10], 2: [6, 7.5], 3: [4.6, 5.6] };
const LANE_NAME: Record<FishTier, string> = { 1: "raso", 2: "meio", 3: "fundo" };
/** Onde a linha cai na água (% da largura); a ponta da vara e o curso do anzol estão no CSS. */
const HOOK_X = 68;

interface Swimmer {
  key: number;
  tier: FishTier;
  /** Segundos para cruzar; o atraso negativo espalha os peixes pelo lago. */
  period: number;
  delay: number;
  /** Nada para a esquerda (a arte olha para a esquerda). */
  left: boolean;
}

/** O cardume de uma lançada: 3 no raso, 2 no meio, 1 no fundo, mais 3 no fundo com ceva. */
function makeSchool(baits: readonly BaitId[]): Swimmer[] {
  const tiers: FishTier[] = [1, 1, 1, 2, 2, 3];
  if (baits.includes("ceva")) tiers.push(3, 3, 3);
  const slow = baits.includes("minhoca") ? BAIT_SLOW : 1;
  return tiers.map((tier, i) => {
    const [a, b] = PERIOD[tier];
    const period = (a + Math.random() * (b - a)) * slow;
    return { key: i, tier, period, delay: -Math.random() * period, left: i % 2 === 0 };
  });
}

function BaitIcon({ id }: { id: BaitId }) {
  if (id === "minhoca")
    return (
      <svg viewBox="0 0 40 40" className="size-9" aria-hidden>
        <path
          d="M8 28 Q12 18 18 24 T28 20 Q33 17 33 12"
          stroke="#d9746a"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M14 22 l2 4 M22 22 l-1 4" stroke="#a84f47" strokeWidth="1.5" />
        <circle cx="33" cy="11" r="1.3" fill="#3b2a1a" />
      </svg>
    );
  if (id === "anzol")
    return (
      <svg viewBox="0 0 40 40" className="size-9" aria-hidden>
        <path
          d="M16 5 L16 26 Q16 34 9 33 Q4 32 5 26 L9 28"
          stroke="#6b7785"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="16" cy="5" r="3" fill="none" stroke="#6b7785" strokeWidth="2.5" />
        <text x="21" y="22" fontSize="14" fontWeight="900" fill="#2e7d32">
          +2
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 40 40" className="size-9" aria-hidden>
      <path d="M8 16 L32 16 L29 34 L11 34 Z" fill="#c9954f" stroke="#7a5030" strokeWidth="2" />
      <ellipse cx="20" cy="16" rx="12" ry="4" fill="#f2c94c" stroke="#7a5030" strokeWidth="2" />
      <circle cx="15" cy="15" r="1.8" fill="#e6a23c" />
      <circle cx="22" cy="14" r="1.8" fill="#e6a23c" />
      <circle cx="26" cy="17" r="1.6" fill="#e6a23c" />
    </svg>
  );
}

function HookMark({ used }: { used: boolean }) {
  return (
    <svg viewBox="0 0 16 20" className={`h-4 w-3 ${used ? "opacity-25" : ""}`} aria-hidden>
      <path
        d="M9 1 L9 13 Q9 18 5 17.5 Q2 17 2.5 13.5 L5 14.5"
        stroke="#3b2a1a"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Álbum: os seis peixes, quantos já vieram e a sombra dos que faltam. */
function Album({ book }: { book: Partial<Record<FishId, number>> }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {FISH_ORDER.map((id) => {
        const def = FISHES[id];
        const n = book[id] ?? 0;
        return (
          <li
            key={id}
            className="flex flex-col items-center rounded-xl bg-secondary/60 p-2 text-center"
          >
            <img
              src={fishUrl(id)}
              alt=""
              draggable={false}
              className="h-12 w-auto object-contain"
              style={n ? undefined : { filter: "brightness(0)", opacity: 0.25 }}
            />
            <span className="font-display text-sm font-extrabold">{n ? def.name : "???"}</span>
            <span className="text-[11px] font-bold text-muted-foreground">
              {def.night ? "🌙 noite" : "☀️ dia"} · {LANE_NAME[def.tier]}
              {n ? ` · ${n} pescado${n > 1 ? "s" : ""}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

type Reel = Extract<Phase, { s: "puxando" }>;

/** O peixe fisgado sobe de onde estava até a canoa (uma animação só, pela Web Animations). */
function Reeling({ reel }: { reel: Reel }) {
  const ref = useRef<HTMLImageElement>(null);
  const flip = reel.flip ? " scaleX(-1)" : "";
  useEffect(() => {
    const el = ref.current;
    const scene = el?.parentElement;
    if (!el || !scene || typeof el.animate !== "function") return;
    const dy = ((27 - reel.y) / 100) * scene.clientHeight;
    el.animate(
      [
        { transform: `translate(-50%, -50%)${flip}` },
        { transform: `translate(-50%, calc(-50% + ${dy}px))${flip}` },
      ],
      { duration: 600, easing: "ease-in", fill: "forwards" },
    );
  }, [reel, flip]);
  return (
    <>
      <div
        className="pointer-events-none absolute w-px bg-white/90"
        style={{ left: `${reel.x}%`, top: "14%", height: `${reel.y - 14}%` }}
      />
      <img
        ref={ref}
        src={fishUrl(reel.fish)}
        alt=""
        draggable={false}
        className="pointer-events-none absolute h-auto"
        style={{
          left: `${reel.x}%`,
          top: `${reel.y}%`,
          width: `${reel.w}%`,
          transform: `translate(-50%, -50%)${flip}`,
        }}
      />
    </>
  );
}

export function PescariaDialog({ state, now, tema, onClose, onCast, onLand }: Props) {
  const [tab, setTab] = useState<"pescar" | "album">("pescar");
  const [phase, setPhase] = useState<Phase>({ s: "pronto" });
  const [baits, setBaits] = useState<BaitId[]>([]);
  const [school, setSchool] = useState<Swimmer[]>(() => makeSchool([]));
  const sceneRef = useRef<HTMLDivElement>(null);
  const hookRef = useRef<HTMLDivElement>(null);
  const fishRefs = useRef(new Map<number, HTMLElement>());
  const landed = useRef<Extract<Phase, { s: "fim" }> | null>(null);
  const night = isFishNight(new Date(now || Date.now()).getHours());
  const book = state.fishBook ?? {};
  const found = FISH_ORDER.filter((id) => book[id]).length;

  // O peixe fisgado leva 0,6 s para chegar na canoa; depois aparece o resultado.
  useEffect(() => {
    if (phase.s !== "puxando") return undefined;
    const id = window.setTimeout(() => landed.current && setPhase(landed.current), 650);
    return () => window.clearTimeout(id);
  }, [phase]);

  const tank = fuelNow(state, now);
  const max = fuelMax(state.level);
  const lack = Math.max(0, FISH_FUEL - tank.fuel);
  const waitSecs =
    lack > 0 ? Math.max(1, Math.ceil((tank.fuelAt + lack * FUEL_EVERY_MS - now) / 1000)) : 0;
  const cost = baitCost(baits);
  const busy = phase.s === "agua" || phase.s === "puxando";

  const toggleBait = (id: BaitId) => {
    sfx.click();
    setBaits((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  };

  const cast = () => {
    if (!onCast(baits)) return;
    sfx.water();
    const tries = fishTries(baits);
    setSchool(makeSchool(baits));
    setPhase({ s: "agua", tries, total: tries, missed: 0 });
    setBaits([]);
  };

  const tapWater = () => {
    if (phase.s !== "agua") return;
    const hook = hookRef.current?.getBoundingClientRect();
    const scene = sceneRef.current?.getBoundingClientRect();
    if (!hook || !scene) return;
    const hx = hook.left + hook.width / 2;
    const hy = hook.top + hook.height / 2;
    // O peixe que está no anzol agora (o maior, se forem dois): a borda transparente da arte
    // não conta, com uma folga pequena para o dedo.
    let best: { s: Swimmer; r: DOMRect } | null = null;
    for (const s of school) {
      const r = fishRefs.current.get(s.key)?.getBoundingClientRect();
      if (!r) continue;
      const dx = r.width * 0.08 - 6;
      const dy = r.height * 0.15 - 6;
      const inside =
        hx >= r.left + dx && hx <= r.right - dx && hy >= r.top + dy && hy <= r.bottom - dy;
      if (inside && (!best || s.tier > best.s.tier)) best = { s, r };
    }
    if (!best) {
      sfx.error();
      const tries = phase.tries - 1;
      if (tries > 0) setPhase({ ...phase, tries, missed: phase.missed + 1 });
      else setPhase({ s: "fim", fish: null, text: "Não foi desta vez: a linha voltou vazia." });
      return;
    }
    const fish = fishOf(best.s.tier, night);
    const res = onLand(fish);
    const first = res.ok && !!res.note;
    const def = FISHES[fish];
    if (def.tier === 3 || first) sfx.golden();
    else sfx.harvest();
    landed.current = {
      s: "fim",
      fish,
      first,
      text: def.tier === 3 ? `Que peixão! Um ${def.name}!` : `Você pescou um ${def.name}.`,
    };
    const key = best.s.key;
    setSchool((list) => list.filter((s) => s.key !== key));
    setPhase({
      s: "puxando",
      fish,
      x: ((best.r.left + best.r.width / 2 - scene.left) / scene.width) * 100,
      y: ((best.r.top + best.r.height / 2 - scene.top) / scene.height) * 100,
      w: (best.r.width / scene.width) * 100,
      flip: !best.s.left,
    });
  };

  const hint =
    phase.s === "agua"
      ? phase.missed > 0
        ? "Errou! Espere o anzol passar num peixe"
        : "Toque quando o anzol passar num peixe"
      : phase.s === "pronto"
        ? "Escolha as iscas e lance a linha"
        : null;
  const caught = phase.s === "fim" ? phase.fish : null;
  const first = phase.s === "fim" && !!phase.first;
  const pose = phase.s === "puxando" || caught ? "joinha" : "explicando";
  const gainXp = caught ? FISHES[caught].xp + (first ? FISH_FIRST_XP : 0) : 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-w-md gap-3 overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-3 sm:p-5 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="pr-12 font-display text-2xl font-extrabold">Pescaria</DialogTitle>
          <DialogDescription className="font-bold">
            O anzol sobe e desce sozinho: toque quando ele passar num peixe. Os do fundo valem mais
            e nadam mais rápido.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          {(
            [
              ["pescar", "Pescar"],
              ["album", `Álbum ${found}/${FISH_ORDER.length}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => setTab(id)}
              className={`glossy flex-1 rounded-lg border-2 border-ink/40 px-2 py-1.5 font-display text-sm font-extrabold disabled:opacity-50 ${
                tab === id ? "bg-primary text-primary-foreground" : "bg-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "album" ? (
          <>
            <Album book={book} />
            <p className="text-center text-xs font-bold text-muted-foreground">
              Os peixes do dia saem das 6h às 18h, e os da noite, das 18h às 6h. Cada peixe novo no
              álbum dá +{FISH_FIRST_XP} XP.
            </p>
          </>
        ) : (
          <>
            {/* A altura vem do padding (9:10): assim a cena nunca encolhe quando a janela é baixa. */}
            <div className="relative w-full shrink-0" style={{ paddingTop: "111.111%" }}>
              <div
                ref={sceneRef}
                role="button"
                tabIndex={-1}
                aria-label={hint ?? "Laguinho"}
                onPointerDown={tapWater}
                className="absolute inset-0 touch-manipulation select-none overflow-hidden rounded-2xl border-2 border-ink/30"
              >
                <PescariaFundo tema={tema} night={night} />

                {/* Bolhas subindo do fundo. */}
                {[18, 44, 83].map((x, i) => (
                  <span
                    key={x}
                    className="pesca-bolha pointer-events-none absolute size-2 rounded-full border border-white/70"
                    style={{ left: `${x}%`, top: "92%", animationDelay: `${i * 1.3}s` }}
                  />
                ))}

                {/* Os peixes: cada um cruza o lago na sua fundura, por CSS. */}
                {school.map((s) => (
                  <div
                    key={s.key}
                    className="pesca-nada pointer-events-none absolute inset-x-0"
                    style={{
                      top: `${LANE_Y[s.tier]}%`,
                      animationDuration: `${s.period}s`,
                      animationDelay: `${s.delay}s`,
                      animationDirection: s.left ? "reverse" : "normal",
                    }}
                  >
                    <div className="pesca-bob" style={{ width: `${FISH_W[s.tier]}%` }}>
                      <img
                        ref={(el) => {
                          if (el) fishRefs.current.set(s.key, el);
                          else fishRefs.current.delete(s.key);
                        }}
                        src={fishUrl(fishOf(s.tier, night))}
                        alt=""
                        draggable={false}
                        className="block h-auto w-full"
                        style={{ transform: `translateY(-50%)${s.left ? "" : " scaleX(-1)"}` }}
                      />
                    </div>
                  </div>
                ))}

                {/* Linha e anzol: parados perto da água, ou subindo e descendo juntos (CSS). */}
                {phase.s === "puxando" ? (
                  <Reeling reel={phase} />
                ) : (
                  <>
                    <div
                      className={`pesca-linha pointer-events-none absolute w-px bg-white/90 ${phase.s === "agua" ? "pesca-vai" : ""}`}
                      style={{ left: `${HOOK_X}%`, top: "14%", height: "86%" }}
                    />
                    <div
                      className={`pesca-anzol pointer-events-none absolute inset-0 ${phase.s === "agua" ? "pesca-vai" : ""}`}
                    >
                      <div
                        ref={hookRef}
                        className="absolute h-[5%] w-[4%] -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${HOOK_X}%` }}
                      >
                        <svg viewBox="0 0 16 20" className="h-full w-full" aria-hidden>
                          <path
                            d="M9 5 L9 14 Q9 18.5 5 18 Q2 17.5 2.5 14 L5 15"
                            stroke="#eef3f6"
                            strokeWidth="2.2"
                            fill="none"
                            strokeLinecap="round"
                          />
                          <circle
                            cx="9"
                            cy="3.5"
                            r="3.2"
                            fill="#e53935"
                            stroke="#3b2a1a"
                            strokeWidth="1"
                          />
                        </svg>
                      </div>
                    </div>
                  </>
                )}

                {/* O Fazioni na canoa, com a vara presa na frente. */}
                <img
                  src={`${GUIDE}/${pose}.webp`}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute h-auto"
                  style={{ left: "24%", top: "3%", width: "25%" }}
                />
                <svg
                  viewBox="0 0 360 400"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden
                >
                  <path
                    d="M200 110 Q222 76 245 56"
                    stroke="#6b4423"
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="206"
                    cy="100"
                    r="5"
                    fill="#9aa4ad"
                    stroke="#3b2a1a"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M58 104 L214 104 Q206 126 184 130 L92 130 Q68 126 58 104 Z"
                    fill="#a0602e"
                    stroke="#5a3418"
                    strokeWidth="3"
                  />
                  <path d="M64 111 L209 111" stroke="#c98a4a" strokeWidth="3" />
                  <path d="M72 104 L67 96 M202 104 L208 96" stroke="#5a3418" strokeWidth="3" />
                </svg>

                {hint && (
                  <span
                    className={`pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit max-w-[92%] rounded-full px-3 py-1 text-center font-display text-sm font-extrabold ${
                      phase.s === "agua" && phase.missed > 0
                        ? "bg-[#e53935] text-white"
                        : "bg-card/90 text-foreground"
                    }`}
                  >
                    {hint}
                  </span>
                )}
                {phase.s === "agua" && (
                  <span
                    className="pointer-events-none absolute left-2 top-2 flex gap-0.5 rounded-full bg-card/90 px-2 py-1"
                    aria-label={`${phase.tries} chances`}
                  >
                    {Array.from({ length: phase.total }, (_, i) => (
                      <HookMark key={i} used={i >= phase.tries} />
                    ))}
                  </span>
                )}
                {caught && (
                  <span className="pesca-salto pointer-events-none absolute inset-x-0 top-[36%] mx-auto flex w-fit justify-center">
                    <img
                      src={fishUrl(caught)}
                      alt=""
                      draggable={false}
                      className="h-24 w-auto drop-shadow-lg"
                    />
                  </span>
                )}
              </div>
            </div>

            {phase.s === "fim" && (
              <div className="flex flex-col items-center gap-1 text-center">
                <p className="font-display text-lg font-extrabold">{phase.text}</p>
                {caught && (
                  <p className="flex items-center gap-3 font-display text-base font-extrabold">
                    <span className="flex items-center gap-1">
                      <CoinIcon className="size-5" />+{FISHES[caught].coins}
                    </span>
                    {gainXp > 0 && (
                      <span className="flex items-center gap-1">
                        <XpIcon className="size-5" />+{gainXp}
                      </span>
                    )}
                  </p>
                )}
                {first && (
                  <p className="animate-pop rounded-full bg-[#ffb300] px-3 py-0.5 font-display text-sm font-extrabold text-ink">
                    Novo no álbum!
                  </p>
                )}
              </div>
            )}

            {/* Barra de iscas: toque para levar na próxima lançada; paga só ao lançar. */}
            <div className="flex items-stretch gap-1.5 rounded-2xl border-2 border-ink/30 bg-secondary/70 p-1.5">
              {BAIT_ORDER.map((id) => {
                const def = BAITS[id];
                const on = baits.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    onClick={() => toggleBait(id)}
                    aria-pressed={on}
                    className={`relative flex flex-1 flex-col items-center rounded-xl border-2 px-1 py-1 transition-transform active:translate-y-0.5 disabled:opacity-50 ${
                      on ? "border-primary bg-primary/15" : "border-transparent bg-card/70"
                    }`}
                  >
                    {on && (
                      <span className="absolute right-1 top-1 rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                        ✓
                      </span>
                    )}
                    <span className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-[#bfe7f5] shadow-inner">
                      <BaitIcon id={id} />
                    </span>
                    <span className="font-display text-xs font-extrabold leading-tight">
                      {def.name}
                    </span>
                    <span className="flex items-center gap-0.5 text-[11px] font-bold">
                      {def.cash > 0 ? (
                        <CashIcon className="size-3.5" />
                      ) : (
                        <CoinIcon className="size-3.5" />
                      )}
                      {def.cash > 0 ? def.cash : def.coins}
                    </span>
                  </button>
                );
              })}
              <div className="flex min-w-[4.5rem] flex-col items-center justify-center rounded-xl bg-card/70 px-1 text-center">
                <span className="font-display text-2xl font-extrabold leading-none">
                  ⛽{tank.fuel}
                </span>
                <span className="text-[11px] font-extrabold uppercase text-muted-foreground">
                  máx {max}
                </span>
              </div>
            </div>

            {!busy && (
              <div className="flex flex-col items-center gap-1.5">
                {baits.length > 0 && (
                  <p className="text-center text-xs font-bold">
                    {baits.map((b) => BAITS[b].desc).join(" ")}
                  </p>
                )}
                <button
                  type="button"
                  onClick={cast}
                  disabled={lack > 0}
                  className="glossy flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-ink/40 bg-primary px-4 py-2.5 font-display text-lg font-extrabold text-primary-foreground disabled:opacity-60"
                >
                  {phase.s === "fim" ? "Lançar de novo" : "Lançar a linha"} · ⛽ {FISH_FUEL}
                  {cost.coins > 0 && (
                    <span className="flex items-center gap-0.5">
                      + <CoinIcon className="size-4" />
                      {cost.coins}
                    </span>
                  )}
                  {cost.cash > 0 && (
                    <span className="flex items-center gap-0.5">
                      + <CashIcon className="size-4" />
                      {cost.cash}
                    </span>
                  )}
                </button>
                <p className="text-center text-xs font-bold text-muted-foreground">
                  {lack > 0
                    ? `A próxima lançada libera em ${waitSecs}s. O combustível enche +1 a cada ${FUEL_EVERY_MS / 1000}s.`
                    : `Cada lançada dá ${fishTries(baits)} chances de fisgar.`}
                </p>
              </div>
            )}

            <ul className="grid grid-cols-3 gap-1 text-center text-[11px] font-bold leading-tight">
              {([1, 2, 3] as FishTier[]).map((tier) => {
                const def = FISHES[fishOf(tier, night)];
                return (
                  <li key={tier} className="rounded-xl bg-secondary/60 px-1 py-1">
                    {def.name}
                    <br />
                    <span className="text-muted-foreground">
                      {LANE_NAME[tier]} · {def.coins} moedas{def.xp > 0 ? ` +${def.xp} XP` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-center text-[11px] font-bold text-muted-foreground">
              {night ? "🌙 Peixes da noite (18h às 6h)" : "☀️ Peixes do dia (6h às 18h)"}
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
