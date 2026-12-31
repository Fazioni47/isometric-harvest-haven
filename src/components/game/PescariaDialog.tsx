import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FISHES,
  FISH_FIRST_XP,
  FISH_FUEL,
  FISH_ORDER,
  FUEL_EVERY_MS,
  fishForStop,
  isFishNight,
  type FishId,
} from "@/game/data";
import { fuelNow, type GameState, type Result } from "@/game/logic";
import { sfx } from "@/game/audio";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { CoinIcon, XpIcon } from "./icons";

/**
 * Pescaria no laguinho do fundo (31/12/2026, pedido do Guilherme: algo para fazer enquanto as
 * plantas crescem, leve e sem aposta). Tudo é tempo e mão: esperar a boia afundar, tocar na hora
 * e parar o ponteiro no meio da barra. Só existe montada com a janela aberta; a boia e o
 * ponteiro andam por animação CSS de transform, sem laço de JavaScript por quadro. A cena e os
 * peixes são artes do ElevenLabs (com o sim dele para os créditos), em public/sitio-arte/pescaria.
 */
type Phase =
  | { s: "pronto" }
  | { s: "boiando" }
  | { s: "fisgou" }
  | { s: "puxando"; ms: number }
  | { s: "fim"; fish: FishId | null; text: string; stop?: number; first?: boolean };

interface Props {
  state: GameState;
  now: number;
  onClose: () => void;
  /** Gasta o combustível da lançada; false se não deu. */
  onCast: () => boolean;
  onLand: (fish: FishId) => Result;
}

/** Tempo para tocar depois que a boia afunda. */
const BITE_WINDOW_MS = 900;
const ART = "/sitio-arte/pescaria";
const fishUrl = (id: FishId) => `${ART}/${id}.webp`;

const BAR_ZONES =
  "linear-gradient(90deg,#d9534f 0 15%,#f2c94c 15% 35%,#6fcf57 35% 45%,#ffb300 45% 55%,#6fcf57 55% 65%,#f2c94c 65% 85%,#d9534f 85% 100%)";
const TIER_COLOR = ["#f2c94c", "#6fcf57", "#ffb300"] as const;
const TIER_ZONE = ["amarelo", "verde", "dourado"] as const;

/** A cena do laguinho com a boia por cima, onde a linha da vara pintada cai na água. */
function Pond({ phase }: { phase: Phase["s"] }) {
  const out = phase === "boiando" || phase === "fisgou" || phase === "puxando";
  return (
    <div className="relative">
      <img
        src={`${ART}/cena.webp`}
        alt=""
        draggable={false}
        width={450}
        height={280}
        className="block h-auto w-full select-none rounded-xl"
      />
      {out && (
        <svg
          viewBox="-20 -20 40 40"
          className="absolute h-[14%] w-auto -translate-x-1/2 -translate-y-1/2"
          style={{ left: "49.3%", top: "47%" }}
          aria-hidden
        >
          {phase !== "puxando" && (
            <g className="pesca-onda">
              <ellipse rx="16" ry="5" fill="none" stroke="#e8f6fd" strokeWidth="2" />
            </g>
          )}
          <g className={phase === "boiando" ? "pesca-boia" : "pesca-boia-afunda"}>
            <path d="M-7 0 A7 7 0 0 1 7 0 Z" fill="#e53935" stroke="#3b2a1a" strokeWidth="1.5" />
            <path d="M-7 0 A7 7 0 0 0 7 0 Z" fill="#fafafa" stroke="#3b2a1a" strokeWidth="1.5" />
            <rect x="-1.2" y="-12" width="2.4" height="6" fill="#3b2a1a" />
          </g>
        </svg>
      )}
    </div>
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
              {def.night ? "🌙 noite" : "☀️ dia"} · {TIER_ZONE[def.tier - 1]}
              {n ? ` · ${n} pescado${n > 1 ? "s" : ""}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function PescariaDialog({ state, now, onClose, onCast, onLand }: Props) {
  const [tab, setTab] = useState<"pescar" | "album">("pescar");
  const [phase, setPhase] = useState<Phase>({ s: "pronto" });
  const barRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);
  const night = isFishNight(new Date(now || Date.now()).getHours());
  const book = state.fishBook ?? {};
  const found = FISH_ORDER.filter((id) => book[id]).length;

  // A espera da boia e a janela para fisgar são só dois setTimeout, desfeitos ao fechar.
  useEffect(() => {
    if (phase.s === "boiando") {
      const id = window.setTimeout(
        () => {
          sfx.plant();
          setPhase({ s: "fisgou" });
        },
        1500 + Math.random() * 3000,
      );
      return () => window.clearTimeout(id);
    }
    if (phase.s === "fisgou") {
      const id = window.setTimeout(() => {
        sfx.error();
        setPhase({ s: "fim", fish: null, text: "Demorou: o peixe comeu a isca e fugiu." });
      }, BITE_WINDOW_MS);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [phase.s]);

  const tank = fuelNow(state, now);
  const lack = Math.max(0, FISH_FUEL - tank.fuel);
  const waitSecs =
    lack > 0 ? Math.max(1, Math.ceil((tank.fuelAt + lack * FUEL_EVERY_MS - now) / 1000)) : 0;

  const cast = () => {
    if (!onCast()) return;
    sfx.water();
    setPhase({ s: "boiando" });
  };

  const tapWater = () => {
    if (phase.s === "boiando") {
      sfx.error();
      setPhase({ s: "fim", fish: null, text: "Cedo demais: o peixe se assustou." });
    } else if (phase.s === "fisgou") {
      sfx.click();
      // Cada peixe puxa num ritmo: o ponteiro leva de 0,7 a 1,2 s de uma ponta à outra.
      setPhase({ s: "puxando", ms: 700 + Math.round(Math.random() * 500) });
    } else if (phase.s === "puxando") {
      const bar = barRef.current?.getBoundingClientRect();
      const needle = needleRef.current?.getBoundingClientRect();
      const stop =
        bar && needle && bar.width > 0
          ? Math.min(1, Math.max(0, (needle.left + needle.width / 2 - bar.left) / bar.width))
          : 0;
      const fish = fishForStop(stop, night);
      if (!fish) {
        sfx.error();
        setPhase({ s: "fim", fish: null, stop, text: "A linha escapou na ponta da barra." });
        return;
      }
      const res = onLand(fish);
      const first = res.ok && !!res.note;
      const def = FISHES[fish];
      if (def.tier === 3 || first) sfx.golden();
      else sfx.harvest();
      setPhase({
        s: "fim",
        fish,
        stop,
        first,
        text: def.tier === 3 ? `Que peixão! Um ${def.name}!` : `Você pescou um ${def.name}.`,
      });
    }
  };

  const hint =
    phase.s === "boiando"
      ? "Espere a boia afundar…"
      : phase.s === "fisgou"
        ? "AFUNDOU! Toque agora!"
        : phase.s === "puxando"
          ? "Toque para parar o ponteiro no meio"
          : null;
  const busy = phase.s === "boiando" || phase.s === "fisgou" || phase.s === "puxando";
  const gainXp = phase.s === "fim" && phase.fish
    ? FISHES[phase.fish].xp + (phase.first ? FISH_FIRST_XP : 0)
    : 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[88dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="pr-12 font-display text-2xl font-extrabold">Pescaria</DialogTitle>
          <DialogDescription className="font-bold">
            Espere a boia afundar e toque na hora. Depois pare o ponteiro no meio da barra: quanto
            mais perto do dourado, maior o peixe.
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
              De dia saem lambari, tilápia e tucunaré; das 18h às 6h, bagre, traíra e pintado. Cada
              peixe novo no álbum dá +{FISH_FIRST_XP} XP.
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={tapWater}
              disabled={!busy}
              aria-label={hint ?? "Laguinho"}
              className="relative block w-full touch-manipulation select-none rounded-2xl disabled:cursor-default"
            >
              <Pond phase={phase.s} />
              {hint && (
                <span
                  className={`absolute inset-x-0 top-2 mx-auto w-fit rounded-full px-3 py-1 font-display text-sm font-extrabold ${
                    phase.s === "fisgou"
                      ? "animate-pop bg-[#e53935] text-white"
                      : "bg-card/90 text-foreground"
                  }`}
                >
                  {hint}
                </span>
              )}
              {phase.s === "fim" && phase.fish && (
                <span className="pesca-salto absolute inset-x-0 top-[18%] mx-auto flex w-fit justify-center">
                  <img
                    src={fishUrl(phase.fish)}
                    alt=""
                    draggable={false}
                    className="h-24 w-auto drop-shadow-lg"
                  />
                </span>
              )}
            </button>

            {(phase.s === "puxando" || (phase.s === "fim" && phase.stop !== undefined)) && (
              <div ref={barRef} className="relative mx-1 h-7">
                <div
                  className="absolute inset-0 overflow-hidden rounded-full border-2 border-ink/50"
                  style={{ background: BAR_ZONES }}
                />
                {phase.s === "puxando" ? (
                  <div
                    className="pesca-ponteiro absolute inset-0"
                    style={{ animationDuration: `${phase.ms}ms` }}
                  >
                    <div
                      ref={needleRef}
                      className="absolute -left-1 -top-1 h-9 w-2 rounded-full border border-white bg-ink"
                    />
                  </div>
                ) : (
                  <div
                    className="absolute -top-1 h-9 w-2 -translate-x-1/2 rounded-full border border-white bg-ink"
                    style={{ left: `${(phase.s === "fim" ? (phase.stop ?? 0) : 0) * 100}%` }}
                  />
                )}
              </div>
            )}

            {phase.s === "fim" && (
              <div className="flex flex-col items-center gap-1 text-center">
                <p className="font-display text-lg font-extrabold">{phase.text}</p>
                {phase.fish && (
                  <p className="flex items-center gap-3 font-display text-base font-extrabold">
                    <span className="flex items-center gap-1">
                      <CoinIcon className="size-5" />+{FISHES[phase.fish].coins}
                    </span>
                    {gainXp > 0 && (
                      <span className="flex items-center gap-1">
                        <XpIcon className="size-5" />+{gainXp}
                      </span>
                    )}
                  </p>
                )}
                {phase.first && (
                  <p className="animate-pop rounded-full bg-[#ffb300] px-3 py-0.5 font-display text-sm font-extrabold text-ink">
                    Novo no álbum!
                  </p>
                )}
              </div>
            )}

            {!busy && (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={cast}
                  disabled={lack > 0}
                  className="glossy w-full rounded-xl border-2 border-ink/40 bg-primary px-4 py-2.5 font-display text-lg font-extrabold text-primary-foreground disabled:opacity-60"
                >
                  {phase.s === "fim" ? "Lançar de novo" : "Lançar a linha"} · ⛽ {FISH_FUEL}
                </button>
                <p className="text-xs font-bold text-muted-foreground">
                  {lack > 0
                    ? `Combustível: ${tank.fuel}. A próxima lançada libera em ${waitSecs}s.`
                    : `Combustível: ${tank.fuel}. Ele enche +1 a cada ${FUEL_EVERY_MS / 1000}s.`}
                </p>
              </div>
            )}

            <ul className="grid grid-cols-3 gap-1 text-center text-[11px] font-bold leading-tight">
              {FISH_ORDER.filter((id) => FISHES[id].night === night).map((id) => {
                const def = FISHES[id];
                return (
                  <li key={id} className="rounded-xl bg-secondary/60 px-1 py-1">
                    <span
                      className="mr-1 inline-block size-2.5 rounded-full border border-ink/40 align-middle"
                      style={{ background: TIER_COLOR[def.tier - 1] }}
                    />
                    {def.name}
                    <br />
                    <span className="text-muted-foreground">
                      {def.coins} moedas{def.xp > 0 ? ` +${def.xp} XP` : ""}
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
