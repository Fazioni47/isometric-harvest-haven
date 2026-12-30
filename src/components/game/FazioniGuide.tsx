import { useEffect, useState } from "react";
import type { GuideFace } from "@/game/guide";
import { GUIDE_ART, GUIDE_PARTY } from "./fazioniGuideArt";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Animação do Fazioni: quando `talk` muda, a boca abre e fecha por um tempo que acompanha o
 * tamanho da fala; de tempos em tempos ele pisca. Devolve qual arte mostrar por cima da base.
 */
export function useGuideAnimation(talk: string | undefined) {
  const [mouthClosed, setMouthClosed] = useState(false);
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!talk || reducedMotion()) return;
    const until = Date.now() + Math.min(4000, 600 + talk.length * 35);
    const t = window.setInterval(() => {
      if (Date.now() > until) {
        window.clearInterval(t);
        setMouthClosed(false);
        return;
      }
      setMouthClosed((m) => !m);
    }, 150);
    return () => {
      window.clearInterval(t);
      setMouthClosed(false);
    };
  }, [talk]);
  useEffect(() => {
    if (reducedMotion()) return;
    let open = 0;
    let shut = 0;
    const next = () => {
      open = window.setTimeout(
        () => {
          setBlink(true);
          shut = window.setTimeout(() => {
            setBlink(false);
            next();
          }, 140);
        },
        2200 + Math.random() * 2800,
      );
    };
    next();
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(shut);
    };
  }, []);
  return blink ? "pisca" : mouthClosed ? "boca" : "base";
}

/** O Fazioni da cintura para cima, com a plaquinha do nome embaixo. Fala e pisca. */
export function GuideFaceBadge({
  face,
  size = "md",
  talk,
}: {
  face: GuideFace;
  size?: "md" | "lg";
  /** Texto que ele está falando: quando muda, a boca mexe. */
  talk?: string | undefined;
}) {
  const frame = useGuideAnimation(talk);
  const art = GUIDE_ART[face];
  const h = size === "lg" ? "h-28 sm:h-36" : "h-[88px] sm:h-28";
  const cls = `${h} w-auto max-w-[110px] object-contain sm:max-w-[140px]`;
  return (
    <div className="relative flex shrink-0 flex-col items-center">
      <div className="relative drop-shadow-[0_3px_0_rgba(0,0,0,0.25)]">
        <img src={art.base} alt="Fazioni" draggable={false} className={cls} />
        {/* As outras artes ficam carregadas por cima e só aparecem na vez delas (sem piscar branco). */}
        <img
          src={art.boca}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} absolute inset-0 ${frame === "boca" ? "opacity-100" : "opacity-0"}`}
        />
        <img
          src={art.pisca}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} absolute inset-0 ${frame === "pisca" ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      <span className="-mt-2 rounded-full border-2 border-[#1f4d0c] bg-[#3f8f1f] px-1.5 text-[10px] font-black uppercase leading-4 tracking-wide text-white shadow sm:text-xs">
        Fazioni
      </span>
    </div>
  );
}

/** Fazioni pulando de alegria (os 4 quadros em volta), para o aviso de nível novo. */
export function GuideParty({ className = "" }: { className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const t = window.setInterval(() => setN((i) => (i + 1) % GUIDE_PARTY.length), 170);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      {GUIDE_PARTY.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          className={`h-full w-auto object-contain ${i === 0 ? "" : "absolute inset-0"} ${i === n ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}

/**
 * Balão do Fazioni no topo da tela durante os primeiros passos: o rosto dele, a fala,
 * o botão do passo (quando o passo termina com botão) e "Pular".
 */
export function FazioniGuide({
  face,
  text,
  step,
  total,
  button,
  onNext,
  onSkip,
}: {
  face: GuideFace;
  text: string;
  step: number;
  total: number;
  button?: string | undefined;
  onNext: () => void;
  onSkip: () => void;
}) {
  return (
    <div
      data-testid="fazioni-guia"
      role="status"
      aria-live="polite"
      className="pointer-events-auto flex w-[min(23rem,calc(100vw-1rem))] items-end gap-1 sm:w-[28rem]"
    >
      <GuideFaceBadge face={face} talk={text} />
      <div className="relative mb-3 min-w-0 flex-1 rounded-2xl border-[3px] border-[#a85b0c] bg-[#fffbe8] px-3 py-2 text-[#3b2610] shadow-[0_3px_0_#6b3a05]">
        {/* ponta do balão apontando para o rosto */}
        <span
          aria-hidden="true"
          className="absolute -left-[11px] bottom-5 size-0 border-y-[8px] border-r-[10px] border-y-transparent border-r-[#a85b0c]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[6px] bottom-[22px] size-0 border-y-[6px] border-r-[7px] border-y-transparent border-r-[#fffbe8]"
        />
        <p className="text-[13px] font-bold leading-snug sm:text-sm">{text}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-[10px] font-extrabold text-[#8a6232] sm:text-xs">
            {step} de {total}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={onSkip}
            className="text-[11px] font-bold text-[#8a6232] underline underline-offset-2 sm:text-xs"
          >
            Pular
          </button>
          {button && (
            <button
              type="button"
              onClick={onNext}
              className="rounded-full border-2 border-[#1f4d0c] bg-gradient-to-b from-[#7fd34a] to-[#3f8f1f] px-3 py-0.5 text-xs font-black text-white shadow-[0_2px_0_#1f4d0c] active:translate-y-0.5 sm:text-sm"
            >
              {button}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
