/**
 * Área segura da tela (notch, relógio e barra de baixo do iPhone) e a conta de quanto mover
 * um balão para ele caber nela. O app instalado no iPhone desenha por baixo da barra do relógio
 * (status bar translúcida), então o que fica colado no topo some atrás do relógio.
 */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
let probe: HTMLDivElement | null = null;

/** Lê env(safe-area-inset-*) por um elemento escondido; fora do navegador, zero. */
export function safeInsets(): Insets {
  if (typeof document === "undefined" || !document.body) return NONE;
  if (!probe || !probe.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
      "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    document.body.appendChild(probe);
  }
  const s = getComputedStyle(probe);
  return {
    top: parseFloat(s.paddingTop) || 0,
    right: parseFloat(s.paddingRight) || 0,
    bottom: parseFloat(s.paddingBottom) || 0,
    left: parseFloat(s.paddingLeft) || 0,
  };
}

/**
 * Quanto mover uma caixa para ela ficar dentro da tela, fora da área do notch e da barra de
 * baixo, com `margin` de folga e pelo menos `minTop` abaixo da área segura de cima. Se não
 * couber inteira, fica presa pelo lado de cima e pela esquerda (onde começa o texto).
 */
export function fitShift(
  box: Box,
  view: { w: number; h: number },
  inset: Insets,
  margin = 8,
  minTop = 0,
): { dx: number; dy: number } {
  const minX = inset.left + margin;
  const maxX = view.w - inset.right - margin;
  const minY = inset.top + Math.max(margin, minTop);
  const maxY = view.h - inset.bottom - margin;
  const shift = (lo: number, hi: number, min: number, max: number) => {
    if (lo < min || hi - lo > max - min) return min - lo;
    if (hi > max) return max - hi;
    return 0;
  };
  return {
    dx: shift(box.left, box.right, minX, maxX),
    dy: shift(box.top, box.bottom, minY, maxY),
  };
}
