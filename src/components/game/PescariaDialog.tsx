import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FISHES, FISH_FUEL, FUEL_EVERY_MS, fishForStop, type FishId } from "@/game/data";
import { fuelNow, type GameState } from "@/game/logic";
import { sfx } from "@/game/audio";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { CoinIcon, XpIcon } from "./icons";

/**
 * Pescaria na Lagoa (31/12/2026, pedido do Guilherme: algo para fazer enquanto as plantas
 * crescem, leve e sem aposta). Tudo é tempo e mão: esperar a boia afundar, tocar na hora e
 * parar o ponteiro no meio da barra. Só existe montada com a janela aberta; a boia e o
 * ponteiro andam por animação CSS de transform, sem laço de JavaScript por quadro.
 */
type Phase =
  | { s: "pronto" }
  | { s: "boiando" }
  | { s: "fisgou" }
  | { s: "puxando"; ms: number }
  | { s: "fim"; fish: FishId | null; text: string; stop?: number };

interface Props {
  state: GameState;
  now: number;
  onClose: () => void;
  /** Gasta o combustível da lançada; false se não deu. */
  onCast: () => boolean;
  onLand: (fish: FishId) => void;
}

/** Tempo para tocar depois que a boia afunda. */
const BITE_WINDOW_MS = 900;

const BAR_ZONES =
  "linear-gradient(90deg,#d9534f 0 15%,#f2c94c 15% 35%,#6fcf57 35% 45%,#ffb300 45% 55%,#6fcf57 55% 65%,#f2c94c 65% 85%,#d9534f 85% 100%)";

const FISH_LOOK: Record<FishId, { body: string; belly: string; fin: string; size: number }> = {
  lambari: { body: "#b9c6d2", belly: "#eef3f7", fin: "#e8c547", size: 0.7 },
  tilapia: { body: "#7f8f9e", belly: "#e9c6c0", fin: "#5f6e7c", size: 0.85 },
  tucunare: { body: "#cdb52f", belly: "#f3e7a1", fin: "#d9692b", size: 1 },
};

function FishArt({ id }: { id: FishId }) {
  const l = FISH_LOOK[id];
  return (
    <svg viewBox="0 0 120 60" className="h-16 w-32" aria-hidden>
      <g transform={`translate(60 30) scale(${l.size}) translate(-60 -30)`}>
        <path d="M92 30 L116 12 L110 30 L116 48 Z" fill={l.fin} stroke="#3b2a1a" strokeWidth="2" />
        <ellipse cx="55" cy="30" rx="40" ry="20" fill={l.body} stroke="#3b2a1a" strokeWidth="2.5" />
        <path d="M22 36 Q55 52 90 34 Q55 44 22 36 Z" fill={l.belly} />
        <path d="M45 11 Q58 2 70 12" fill={l.fin} stroke="#3b2a1a" strokeWidth="2" />
        {id === "tucunare" &&
          [44, 58, 72].map((x) => (
            <rect key={x} x={x} y="13" width="5" height="22" rx="2.5" fill="#2f3b1f" opacity="0.75" />
          ))}
        {id === "tucunare" && <circle cx="96" cy="30" r="4" fill="#e85d2a" />}
        {id === "tilapia" &&
          [42, 54, 66].map((x) => (
            <path key={x} d={`M${x} 14 L${x - 4} 40`} stroke="#5f6e7c" strokeWidth="3" />
          ))}
        <circle cx="28" cy="25" r="5" fill="#fff" stroke="#3b2a1a" strokeWidth="1.5" />
        <circle cx="27" cy="25" r="2.4" fill={id === "tucunare" ? "#b3261e" : "#1d1d1d"} />
      </g>
    </svg>
  );
}

/** A lagoa com a boia: tudo SVG simples, sem filtro nem máscara. */
function Pond({ phase }: { phase: Phase["s"] }) {
  const out = phase === "boiando" || phase === "fisgou" || phase === "puxando";
  return (
    <svg viewBox="0 0 300 150" className="block h-auto w-full" aria-hidden>
      <ellipse cx="150" cy="80" rx="146" ry="66" fill="#7a5a32" />
      <ellipse cx="150" cy="76" rx="138" ry="60" fill="#3e9ad0" />
      <ellipse cx="150" cy="70" rx="118" ry="46" fill="#5bb4e3" />
      <path d="M70 60 Q90 55 110 60 M190 98 Q210 93 230 98 M120 112 Q135 108 150 112" stroke="#a9dcf5" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="60" cy="96" rx="16" ry="7" fill="#4f9a3a" />
      <path d="M60 96 L74 92" stroke="#3b7a2b" strokeWidth="2" />
      <ellipse cx="238" cy="58" rx="13" ry="6" fill="#4f9a3a" />
      <circle cx="244" cy="55" r="3" fill="#f6a5c0" />
      {[18, 26, 34, 270, 278].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 120 Q${x + 2} 85 ${x - 2} ${70 - i * 3}`} stroke="#4c7a2a" strokeWidth="3" fill="none" />
          <rect x={x - 4} y={64 - i * 3} width="6" height="16" rx="3" fill="#7b4a22" />
        </g>
      ))}
      {out && (
        <g transform="translate(150 78)">
          <path d="M0 0 L60 -80" stroke="#f5f0e6" strokeWidth="1" opacity="0.8" />
          {phase !== "puxando" && (
            <g className="pesca-onda">
              <ellipse rx="18" ry="6" fill="none" stroke="#e8f6fd" strokeWidth="2" />
            </g>
          )}
          <g className={phase === "boiando" ? "pesca-boia" : "pesca-boia-afunda"}>
            <path d="M-7 0 A7 7 0 0 1 7 0 Z" fill="#e53935" stroke="#3b2a1a" strokeWidth="1.5" />
            <path d="M-7 0 A7 7 0 0 0 7 0 Z" fill="#fafafa" stroke="#3b2a1a" strokeWidth="1.5" />
            <rect x="-1.2" y="-12" width="2.4" height="6" fill="#3b2a1a" />
          </g>
        </g>
      )}
    </svg>
  );
}

export function PescariaDialog({ state, now, onClose, onCast, onLand }: Props) {
  const [phase, setPhase] = useState<Phase>({ s: "pronto" });
  const barRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);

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
  const waitSecs = lack > 0 ? Math.max(1, Math.ceil((tank.fuelAt + lack * FUEL_EVERY_MS - now) / 1000)) : 0;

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
      const fish = fishForStop(stop);
      if (!fish) {
        sfx.error();
        setPhase({ s: "fim", fish: null, stop, text: "A linha escapou na ponta da barra." });
        return;
      }
      onLand(fish);
      if (fish === "tucunare") sfx.golden();
      else sfx.harvest();
      const def = FISHES[fish];
      setPhase({
        s: "fim",
        fish,
        stop,
        text: fish === "tucunare" ? `Que peixão! Um ${def.name}!` : `Você pescou um ${def.name}.`,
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

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[88dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 sm:p-6 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="pr-12 font-display text-2xl font-extrabold">Pescaria</DialogTitle>
          <DialogDescription className="font-bold">
            Lance a linha, espere a boia afundar e toque na hora. Depois pare o ponteiro no meio da
            barra: quanto mais perto do dourado, maior o peixe.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={tapWater}
          disabled={phase.s === "pronto" || phase.s === "fim"}
          aria-label={hint ?? "Lagoa"}
          className="relative block w-full touch-manipulation select-none rounded-2xl bg-[#8fc85a] p-1 disabled:cursor-default"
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
            <span className="pesca-salto absolute inset-x-0 top-6 mx-auto flex w-fit justify-center">
              <FishArt id={phase.fish} />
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
                {FISHES[phase.fish].xp > 0 && (
                  <span className="flex items-center gap-1">
                    <XpIcon className="size-5" />+{FISHES[phase.fish].xp}
                  </span>
                )}
              </p>
            )}
          </div>
        )}

        {(phase.s === "pronto" || phase.s === "fim") && (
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
          {(
            [
              ["lambari", "#f2c94c", "amarelo"],
              ["tilapia", "#6fcf57", "verde"],
              ["tucunare", "#ffb300", "dourado"],
            ] as const
          ).map(([id, color, zone]) => (
            <li key={id} className="rounded-xl bg-secondary/60 px-1 py-1">
              <span
                className="mr-1 inline-block size-2.5 rounded-full border border-ink/40 align-middle"
                style={{ background: color }}
              />
              {FISHES[id].name}
              <br />
              <span className="text-muted-foreground">
                {zone}: {FISHES[id].coins} moedas
                {FISHES[id].xp > 0 ? ` +${FISHES[id].xp} XP` : ""}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
