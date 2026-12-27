import { Download, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  muted: boolean;
  onToggleSound: () => void;
  onReset: () => void;
  onBackup: () => void;
  onRestore: (file: File) => void;
}

export function SettingsDialog({ open, onOpenChange, muted, onToggleSound, onReset, onBackup, onRestore }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!open) setConfirming(false);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-extrabold">Configurações</DialogTitle>
          <DialogDescription className="font-bold">
            O progresso é salvo automaticamente neste navegador.
          </DialogDescription>
        </DialogHeader>

        <label className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 font-bold">
          Efeitos sonoros
          <Switch checked={!muted} onCheckedChange={onToggleSound} aria-label="Efeitos sonoros" />
        </label>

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
