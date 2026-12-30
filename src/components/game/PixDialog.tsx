import { Check, Copy, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SPECIAL_BY_ID, formatBRL } from "@/game/specials";
import type { PixState } from "./useSpecials";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

interface Props {
  pix: PixState;
  onClose: () => void;
  /** Depois de pago: já liga o visual comprado. */
  onUse: (itemId: string) => void;
}

function useCountdown(until: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, new Date(until).getTime() - now);
  const m = Math.floor(left / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Tela do Pix: QR Code, código copia e cola e o aviso quando o pagamento cai. */
export function PixDialog({ pix, onClose, onUse }: Props) {
  const [copied, setCopied] = useState(false);
  const item = pix.step === "idle" ? null : SPECIAL_BY_ID[pix.itemId];
  const countdown = useCountdown(pix.step === "waiting" ? pix.expiresAt : null);
  useEffect(() => setCopied(false), [pix.step]);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={pix.step !== "idle"} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className={`w-[calc(100vw-1.5rem)] max-w-sm rounded-3xl border-[5px] border-[#4e2f12] bg-[#fdf3d8] p-4 text-center text-[#3b2610] ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogTitle className="font-display text-xl font-black">
          {item ? item.name : "Pagamento"}
        </DialogTitle>
        <DialogDescription className="text-sm font-semibold text-[#6b5233]">
          {pix.step === "waiting"
            ? `Pague ${formatBRL(pix.priceCents)} pelo Pix. O item chega assim que o pagamento cair.`
            : pix.step === "paid"
              ? "Pagamento confirmado. O item já é seu!"
              : pix.step === "expired"
                ? "Esse Pix venceu ou foi cancelado. Nada foi cobrado."
                : pix.step === "error"
                  ? pix.message
                  : "Gerando o Pix..."}
        </DialogDescription>

        {pix.step === "loading" && <Loader2 className="mx-auto size-10 animate-spin" />}

        {pix.step === "waiting" && (
          <div className="flex flex-col items-center gap-2">
            {pix.qr && (
              <img
                src={`data:image/png;base64,${pix.qr}`}
                alt="QR Code do Pix"
                className="size-52 rounded-xl border-2 border-[#e2c88f] bg-white p-1"
              />
            )}
            <label className="w-full text-left text-xs font-extrabold" htmlFor="pix-code">
              Pix copia e cola
            </label>
            <input
              id="pix-code"
              readOnly
              value={pix.code}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full truncate rounded-lg border-2 border-[#e2c88f] bg-white px-2 py-1 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => copy(pix.code)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#2f6d14] bg-gradient-to-b from-[#7fd34f] to-[#3e9a22] px-4 py-1 font-display text-sm font-black text-white shadow-[0_2px_0_#1f4d0c]"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copiado" : "Copiar código"}
            </button>
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#6b5233]">
              <Loader2 className="size-3 animate-spin" />
              Esperando o pagamento{countdown ? ` (vale por ${countdown})` : ""}
            </p>
          </div>
        )}

        {pix.step === "paid" && item && (
          <button
            type="button"
            onClick={() => {
              onUse(item.id);
              onClose();
            }}
            className="mx-auto rounded-lg border-2 border-[#2f6d14] bg-gradient-to-b from-[#7fd34f] to-[#3e9a22] px-4 py-1 font-display font-black text-white shadow-[0_2px_0_#1f4d0c]"
          >
            Usar agora
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
