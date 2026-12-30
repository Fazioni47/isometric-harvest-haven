import type { GuideFace } from "@/game/guide";
import { GUIDE_FACES } from "./fazioniGuideArt";

/** Rosto do Fazioni num círculo, com a plaquinha do nome. */
export function GuideFaceBadge({
  face,
  size = "md",
}: {
  face: GuideFace;
  size?: "sm" | "md" | "lg";
}) {
  const box =
    size === "lg"
      ? "size-20 sm:size-24"
      : size === "sm"
        ? "size-9 sm:size-10"
        : "size-14 sm:size-16";
  return (
    <div className="relative flex shrink-0 flex-col items-center">
      <div
        className={`${box} overflow-hidden rounded-full border-[3px] border-[#a85b0c] bg-gradient-to-b from-[#fff4cf] to-[#ffd76a] shadow-[0_3px_0_#6b3a05]`}
      >
        <img
          src={GUIDE_FACES[face]}
          alt=""
          draggable={false}
          className="size-full translate-y-[6%] scale-110 object-contain object-top"
        />
      </div>
      {size !== "sm" && (
        <span className="-mt-2 rounded-full border-2 border-[#1f4d0c] bg-[#3f8f1f] px-1.5 text-[10px] font-black uppercase leading-4 tracking-wide text-white shadow sm:text-xs">
          Fazioni
        </span>
      )}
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
      className="pointer-events-auto flex w-[min(22rem,calc(100vw-1rem))] items-start gap-1.5 sm:w-[26rem]"
    >
      <GuideFaceBadge face={face} />
      <div className="relative min-w-0 flex-1 rounded-2xl border-[3px] border-[#a85b0c] bg-[#fffbe8] px-3 py-2 text-[#3b2610] shadow-[0_3px_0_#6b3a05]">
        {/* ponta do balão apontando para o rosto */}
        <span
          aria-hidden="true"
          className="absolute -left-[11px] top-5 size-0 border-y-[8px] border-r-[10px] border-y-transparent border-r-[#a85b0c]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[6px] top-[22px] size-0 border-y-[6px] border-r-[7px] border-y-transparent border-r-[#fffbe8]"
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
