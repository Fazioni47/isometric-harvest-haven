import { X } from "lucide-react";
import { DialogClose } from "@/components/ui/dialog";

/**
 * Botão de fechar das janelas do Sítio: redondo, vermelho, do mesmo tamanho em todas.
 * As janelas que o usam escondem o X pequeno e cinza do componente padrão
 * (classe HIDE_DEFAULT_CLOSE no DialogContent).
 */
export const HIDE_DEFAULT_CLOSE = "[&>button:last-child]:hidden";

export function GameClose({
  label = "Fechar",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <DialogClose
      aria-label={label}
      className={`flex size-10 shrink-0 items-center justify-center rounded-full border-[3px] border-[#7a1f10] bg-gradient-to-b from-[#ff8a66] via-[#e8573a] to-[#b8381f] text-white shadow-[0_3px_0_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.45)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${className}`}
    >
      <X className="size-5" strokeWidth={3.5} />
    </DialogClose>
  );
}
