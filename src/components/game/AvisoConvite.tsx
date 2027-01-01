import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  avisoStatus,
  inviteLater,
  inviteMemory,
  shouldInvite,
  turnOnAvisos,
  type AvisoStatus,
} from "@/lib/avisos";
import { GUIDE_ART } from "./fazioniGuideArt";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

const BTN =
  "glossy w-full rounded-2xl border-2 border-ink/40 bg-primary px-6 py-2 font-display text-xl font-extrabold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground";

/**
 * Convite para ligar o aviso de colheita, uma vez ao abrir o jogo (depois do tutorial e do
 * presente do dia). O botão liga na hora; no iPhone fora da Tela de Início explica como pôr lá.
 */
export function AvisoConvite({ ready }: { ready: boolean }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AvisoStatus>("desligado");
  const [busy, setBusy] = useState(false);
  const asked = useRef(false);

  useEffect(() => {
    if (!ready || asked.current) return;
    // Espera a porta do celeiro abrir e a fazenda aparecer.
    const t = window.setTimeout(() => {
      asked.current = true;
      const s = avisoStatus();
      if (!shouldInvite(s, inviteMemory(), Date.now())) return;
      setStatus(s);
      setOpen(true);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [ready]);

  const later = () => {
    inviteLater(Date.now());
    setOpen(false);
  };

  const turnOn = async () => {
    setBusy(true);
    try {
      const result = await turnOnAvisos();
      if (result === "ligado") {
        toast.success("Pronto! Eu te aviso quando a colheita ficar pronta.", { id: "aviso" });
        setOpen(false);
      } else if (result === "bloqueado") {
        toast("Os avisos ficaram bloqueados. Dá para liberar nos ajustes do celular.", {
          id: "aviso",
        });
        setOpen(false);
      } else later();
    } catch {
      later();
    } finally {
      setBusy(false);
    }
  };

  const home = status === "tela-inicial";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && later()}>
      <DialogContent
        className={`max-w-sm rounded-3xl border-4 border-wood-dark bg-card ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <img
          src={GUIDE_ART.acenando.base}
          alt=""
          className="mx-auto -mb-2 h-28 w-auto object-contain"
          draggable={false}
        />
        <DialogHeader>
          <DialogTitle className="text-center font-display text-2xl font-extrabold">
            Quer um aviso da colheita?
          </DialogTitle>
          <DialogDescription className="text-center font-bold">
            Eu te aviso no celular quando a plantação ficar pronta, mesmo com o jogo fechado.
            Assim nada murcha!
          </DialogDescription>
        </DialogHeader>
        {home ? (
          <>
            <ol className="space-y-1 rounded-2xl bg-secondary p-3 text-sm font-bold">
              <li>No iPhone o aviso só funciona com o Sítio na Tela de Início:</li>
              <li>1. Toque em Compartilhar (se não aparecer, toque em ··· antes).</li>
              <li>2. Toque em Adicionar à Tela de Início.</li>
              <li>3. Abra o Sítio pelo ícone novo e ligue o aviso.</li>
              <li className="text-muted-foreground">
                Jogando com sua conta, a fazenda vai junto.
              </li>
            </ol>
            <button type="button" className={BTN} onClick={later}>
              Entendi
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className={BTN}
              disabled={busy}
              onClick={() => void turnOn()}
            >
              🔔 Ativar aviso
            </button>
            <button
              type="button"
              className="w-full rounded-2xl p-2 font-bold text-muted-foreground"
              onClick={later}
            >
              Agora não
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
