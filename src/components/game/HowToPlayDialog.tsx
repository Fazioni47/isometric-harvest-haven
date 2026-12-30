import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { HOW_TO_PLAY } from "@/game/guide";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";
import { GuideFaceBadge } from "./FazioniGuide";

/**
 * "Como jogar": o Fazioni explica cada parte do jogo. Os assuntos ficam em abas e a fala
 * dele aparece num balão; embaixo, o botão para ver os primeiros passos de novo.
 */
export function HowToPlayDialog({
  open,
  onOpenChange,
  onRestartTutorial,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onRestartTutorial: () => void;
}) {
  const [picked, setPicked] = useState(HOW_TO_PLAY[0]!.id);
  const topic = HOW_TO_PLAY.find((t) => t.id === picked) ?? HOW_TO_PLAY[0]!;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="como-jogar"
        className={`max-h-[92dvh] w-[calc(100vw-1rem)] max-w-xl overflow-y-auto rounded-3xl border-[5px] border-[#a85b0c] bg-gradient-to-b from-[#fff6d8] to-[#f6dfa0] p-3 pt-4 shadow-2xl sm:p-5 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogTitle className="pr-12 font-display text-2xl font-black text-[#5a3410]">
          Como jogar
        </DialogTitle>
        <DialogDescription className="-mt-1 text-xs font-bold text-[#8a6232]">
          O Fazioni explica. Escolha um assunto.
        </DialogDescription>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Assuntos">
          {HOW_TO_PLAY.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={t.id === topic.id}
              onClick={() => setPicked(t.id)}
              className={`flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-xs font-extrabold shadow-[0_2px_0_rgba(0,0,0,0.25)] sm:text-sm ${t.id === topic.id ? "border-[#1f4d0c] bg-gradient-to-b from-[#7fd34a] to-[#3f8f1f] text-white" : "border-[#c9954a] bg-[#fffbe8] text-[#5a3410]"}`}
            >
              <span aria-hidden="true">{t.icon}</span>
              {t.title}
            </button>
          ))}
        </div>

        <div className="mt-1 flex items-end gap-2" role="tabpanel" aria-label={topic.title}>
          <GuideFaceBadge face={topic.face} size="lg" talk={topic.lines[0]} />
          <div className="relative mb-4 min-w-0 flex-1 rounded-2xl border-[3px] border-[#a85b0c] bg-white px-3 py-2 text-[#3b2610] shadow-[0_3px_0_#6b3a05]">
            <span
              aria-hidden="true"
              className="absolute -left-[11px] bottom-6 size-0 border-y-[8px] border-r-[10px] border-y-transparent border-r-[#a85b0c]"
            />
            <span
              aria-hidden="true"
              className="absolute -left-[6px] bottom-[27px] size-0 border-y-[6px] border-r-[7px] border-y-transparent border-r-white"
            />
            <h3 className="font-display text-lg font-black leading-tight text-[#2f5a12]">
              {topic.icon} {topic.title}
            </h3>
            <ul className="mt-1 space-y-1.5">
              {topic.lines.map((l) => (
                <li key={l} className="text-[13px] font-bold leading-snug sm:text-sm">
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onRestartTutorial();
            onOpenChange(false);
          }}
          className="mx-auto mt-1 rounded-full border-2 border-[#a85b0c] bg-gradient-to-b from-[#ffd76a] to-[#f09a1c] px-4 py-1.5 text-sm font-black text-[#5a3410] shadow-[0_3px_0_#6b3a05] active:translate-y-0.5"
        >
          Ver os primeiros passos de novo
        </button>
      </DialogContent>
    </Dialog>
  );
}
