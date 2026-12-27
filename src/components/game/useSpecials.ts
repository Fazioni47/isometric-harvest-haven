import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/cloud";
import { checkPix, getSpecials, startPix } from "@/lib/specials.functions";

export type PixState =
  | { step: "idle" }
  | { step: "loading"; itemId: string }
  | {
      step: "waiting";
      itemId: string;
      purchaseId: string;
      code: string;
      qr: string | null;
      expiresAt: string | null;
      priceCents: number;
    }
  | { step: "paid"; itemId: string }
  | { step: "expired"; itemId: string }
  | { step: "error"; itemId: string; message: string };

const REASONS: Record<string, string> = {
  em_breve: "O pagamento por Pix ainda não foi ligado. Volte em breve.",
  ja_tem: "Esse item já é seu.",
  item: "Esse item não existe mais na loja.",
  erro: "Não deu para gerar o Pix agora. Tente de novo em instantes.",
};

/** Quanto em quanto tempo o jogo pergunta ao servidor se o Pix já caiu. */
const POLL_MS = 4_000;

/**
 * Itens especiais da conta: o que já foi pago vem sempre do servidor. Sem login ou sem banco,
 * a lista fica vazia e a loja mostra que é preciso entrar na conta.
 */
export function useSpecials() {
  const { session } = useSession();
  const signedIn = Boolean(session);
  const [owned, setOwned] = useState<string[]>([]);
  const [payEnabled, setPayEnabled] = useState(false);
  const [pix, setPix] = useState<PixState>({ step: "idle" });
  const pixRef = useRef(pix);
  pixRef.current = pix;

  const refresh = useCallback(async () => {
    if (!signedIn) {
      setOwned([]);
      setPayEnabled(false);
      return;
    }
    try {
      const res = await getSpecials();
      setOwned(res.owned);
      setPayEnabled(res.payEnabled);
    } catch {
      setPayEnabled(false);
    }
  }, [signedIn]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const buy = useCallback(async (itemId: string) => {
    setPix({ step: "loading", itemId });
    try {
      const res = await startPix({ data: { itemId } });
      if (!res.ok) {
        setPix({ step: "error", itemId, message: REASONS[res.reason] ?? REASONS["erro"]! });
        return;
      }
      setPix({
        step: "waiting",
        itemId,
        purchaseId: res.purchaseId,
        code: res.code,
        qr: res.qr,
        expiresAt: res.expiresAt,
        priceCents: res.priceCents,
      });
    } catch {
      setPix({ step: "error", itemId, message: REASONS["erro"]! });
    }
  }, []);

  // Enquanto o QR Code está na tela, pergunta ao servidor se o pagamento foi confirmado.
  const waitingId = pix.step === "waiting" ? pix.purchaseId : null;
  useEffect(() => {
    if (!waitingId) return;
    let alive = true;
    const tick = async () => {
      try {
        const { status } = await checkPix({ data: { purchaseId: waitingId } });
        const cur = pixRef.current;
        if (!alive || cur.step !== "waiting" || cur.purchaseId !== waitingId) return;
        if (status === "paid") {
          setPix({ step: "paid", itemId: cur.itemId });
          void refresh();
        } else if (status === "expired" || status === "failed") {
          setPix({ step: "expired", itemId: cur.itemId });
        }
      } catch {
        // Sem conexão: tenta de novo na próxima volta.
      }
    };
    const timer = window.setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [waitingId, refresh]);

  const close = useCallback(() => setPix({ step: "idle" }), []);

  return { signedIn, owned, payEnabled, pix, buy, close, refresh };
}
