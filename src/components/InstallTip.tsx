import { Share, X } from "lucide-react";
import { useEffect, useState } from "react";

const KEY = "dica-tela-inicial";

/** iPhone ou iPad no Safari, ainda fora do app da tela inicial. */
function shouldShow(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const ios =
    /iphone|ipad|ipod/i.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  const standalone =
    nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  // Outros navegadores do iPhone (Chrome, Instagram) têm "CriOS", "FxiOS" ou nada de "Safari".
  const safari =
    /safari/i.test(nav.userAgent) && !/crios|fxios|edgios|instagram|fban|fbav/i.test(nav.userAgent);
  return ios && safari && !standalone;
}

/**
 * Aviso discreto, uma vez só, ensinando a pôr o jogo na tela inicial do iPhone (o Safari não
 * tem botão de instalar; é pelo Compartilhar).
 */
export function InstallTip() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) || !shouldShow()) return;
      localStorage.setItem(KEY, "1");
      setShow(true);
    } catch {
      // Sem armazenamento: não mostra, para não aparecer toda vez.
    }
  }, []);
  if (!show) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[60] mx-auto flex max-w-sm items-start gap-2 rounded-2xl border-2 border-[#3a2412] bg-[#fdf3d8] p-3 font-body text-sm font-bold text-[#3b2610] shadow-xl"
    >
      <p className="flex-1 leading-snug">
        Para jogar como app, toque em{" "}
        <Share className="inline size-4 -translate-y-0.5" aria-label="Compartilhar" /> Compartilhar
        e depois em <span className="whitespace-nowrap">Adicionar à Tela de Início</span>.
      </p>
      <button
        type="button"
        onClick={() => setShow(false)}
        aria-label="Fechar dica"
        className="rounded-full p-1 hover:bg-black/10"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
