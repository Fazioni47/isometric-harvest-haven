import { Download, History, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { REASON_LABEL, type BackupReason } from "@/lib/saveBackups";
import { platform, type Platform } from "@/game/platform";
import { avisoStatus, turnOffAvisos, turnOnAvisos, type AvisoStatus } from "@/lib/avisos";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  muted: boolean;
  onToggleSound: () => void;
  /** Música calma e som de fundo da fazenda (sem estes dois, a opção não aparece). */
  musicOn?: boolean | undefined;
  onToggleMusic?: (() => void) | undefined;
  /** Mapa novo (animado) ligado; sem estes dois, a opção não aparece. */
  animatedMap?: boolean;
  onToggleAnimatedMap?: () => void;
  onReset: () => void;
  onBackup: () => void;
  onRestore: (file: File) => void;
  /** Cópias automáticas guardadas neste aparelho, a mais nova primeiro. */
  backups?: { at: number; reason: BackupReason; level: number | null }[];
  onRestoreBackup?: (index: number) => void;
  /** Troca de idioma (só na versão para portais de jogos). */
  language?: Platform["language"];
}

const AVISO_TEXT: Record<AvisoStatus, string> = {
  ligado: "Você recebe um aviso no celular quando a próxima colheita ficar pronta, com o jogo fechado.",
  desligado: "Receba um aviso no celular quando a próxima colheita ficar pronta.",
  bloqueado: "Os avisos estão bloqueados. Libere em Ajustes, Notificações, Sítio, e volte aqui.",
  "tela-inicial":
    "No iPhone o aviso só funciona com o Sítio na Tela de Início: toque em Compartilhar, depois em Adicionar à Tela de Início, abra o Sítio pelo ícone e ligue aqui.",
  "sem-suporte": "Este navegador não recebe avisos.",
};

/** Liga e desliga o aviso de colheita pronta (só no site). */
function AvisoRow({ open }: { open: boolean }) {
  const [status, setStatus] = useState<AvisoStatus>("desligado");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setStatus(avisoStatus());
  }, [open]);
  const can = status === "ligado" || status === "desligado";
  const toggle = async () => {
    setBusy(true);
    try {
      if (status === "ligado") {
        await turnOffAvisos();
        setStatus("desligado");
      } else setStatus(await turnOnAvisos());
    } catch {
      setStatus(avisoStatus());
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
      <span>
        Avisar quando a colheita ficar pronta
        <span className="block text-xs font-bold text-muted-foreground">{AVISO_TEXT[status]}</span>
      </span>
      <Switch
        checked={status === "ligado"}
        disabled={!can || busy}
        onCheckedChange={() => void toggle()}
        aria-label="Avisar quando a colheita ficar pronta"
      />
    </label>
  );
}

export function SettingsDialog({
  open,
  onOpenChange,
  muted,
  onToggleSound,
  musicOn,
  onToggleMusic,
  animatedMap,
  onToggleAnimatedMap,
  onReset,
  onBackup,
  onRestore,
  backups = [],
  onRestoreBackup,
  language = null,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!open) setConfirming(false);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-extrabold">Configurações</DialogTitle>
          <DialogDescription className="font-bold">
            O progresso é salvo automaticamente neste navegador.
          </DialogDescription>
        </DialogHeader>

        {onToggleMusic && (
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
            <span>
              Música
              <span className="block text-xs font-bold text-muted-foreground">
                Música calma e o som de fundo da fazenda.
              </span>
            </span>
            <Switch checked={!!musicOn} onCheckedChange={onToggleMusic} aria-label="Música" />
          </label>
        )}

        {platform().id === "web" && <AvisoRow open={open} />}

        <label className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
          Efeitos sonoros
          <Switch checked={!muted} onCheckedChange={onToggleSound} aria-label="Efeitos sonoros" />
        </label>

        {language && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
            Idioma
            <div className="flex gap-1.5">
              {language.options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  lang={o.value}
                  onClick={() => language.set(o.value)}
                  className={`rounded-xl border-2 px-3 py-1 text-sm font-extrabold ${language.value === o.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {onToggleAnimatedMap && (
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
            <span>
              Mapa animado
              <span className="block text-xs font-bold text-muted-foreground">
                Desligue para voltar ao mapa antigo. Seu progresso não muda.
              </span>
            </span>
            <Switch
              checked={!!animatedMap}
              onCheckedChange={onToggleAnimatedMap}
              aria-label="Mapa animado"
            />
          </label>
        )}

        <div className="rounded-2xl bg-secondary p-3 text-sm font-bold text-muted-foreground">
          <p className="mb-1 font-display text-base font-extrabold text-foreground">Como jogar</p>
          <ul className="list-disc space-y-0.5 pl-4">
            <li>Enxada: are a grama para criar canteiros.</li>
            <li>Seta: clique no canteiro para plantar e na planta pronta para colher.</li>
            <li>Pá: remove canteiros e vende objetos pela metade do preço.</li>
            <li>Mover: clique no objeto, depois no destino; clique nele de novo para girar.</li>
            <li>Arraste para mover o mapa; use a rodinha ou a pinça para o zoom.</li>
            <li>Atalhos: 1 a 5 trocam a ferramenta, R gira, Esc cancela.</li>
          </ul>
        </div>

        <div className="rounded-2xl bg-secondary p-3 text-sm font-bold text-muted-foreground">
          <p className="mb-1 font-display text-base font-extrabold text-foreground">
            Cópia de segurança
          </p>
          <p className="mb-2">
            Guarde um arquivo com a sua fazenda para não perder o progresso ou para levá-la a outro
            aparelho. Restaurar substitui a fazenda atual.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onBackup}
              className="glossy inline-flex items-center gap-1.5 rounded-xl border-2 border-ink/40 bg-primary px-3 py-1.5 font-display font-extrabold text-primary-foreground"
            >
              <Download className="size-4" /> Guardar cópia
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-border bg-card px-3 py-1.5 font-display font-extrabold text-foreground"
            >
              <Upload className="size-4" /> Restaurar cópia
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              aria-label="Arquivo da cópia de segurança"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) onRestore(file);
              }}
            />
          </div>
        </div>

        {backups.length > 0 && onRestoreBackup && (
          <div className="rounded-2xl bg-secondary p-3 text-sm font-bold text-muted-foreground">
            <p className="mb-1 flex items-center gap-1.5 font-display text-base font-extrabold text-foreground">
              <History className="size-4" /> Cópias automáticas
            </p>
            <p className="mb-2">
              O jogo guarda sozinho uma cópia por dia e antes de qualquer troca do progresso.
            </p>
            <ul className="space-y-1.5">
              {backups.map((b, i) => (
                <li key={b.at} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 leading-tight">
                    {new Date(b.at).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {b.level !== null ? ` · Nível ${b.level}` : ""}
                    <br />
                    <span className="text-xs font-semibold">{REASON_LABEL[b.reason]}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRestoreBackup(i)}
                    disabled={b.level === null}
                    className="rounded-lg border-2 border-border bg-card px-2.5 py-1 font-display text-xs font-extrabold text-foreground disabled:opacity-40"
                  >
                    Restaurar
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1 text-sm">
          {confirming ? (
            <>
              <span className="mr-auto font-bold">Apagar toda a fazenda?</span>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-lg border-2 border-border px-3 py-1 font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onReset}
                className="rounded-lg bg-destructive px-3 py-1 font-bold text-destructive-foreground"
              >
                Sim, apagar tudo
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="font-bold text-muted-foreground underline underline-offset-2 hover:text-destructive"
            >
              Resetar Fazenda
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
