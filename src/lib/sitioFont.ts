import { useEffect } from "react";

/**
 * O Sítio usa uma família só, a Baloo 2, em títulos, textos, números, balões e avisos.
 * A classe vai no <html> porque as janelas (loja, configurações) e os avisos são abertos
 * fora da árvore do jogo; ao sair do Sítio ela é tirada, e o resto do site segue igual.
 */
export const SITIO_FONT_CLASS = "sitio-font";

export function useSitioFont(on = true) {
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    root.classList.add(SITIO_FONT_CLASS);
    return () => root.classList.remove(SITIO_FONT_CLASS);
  }, [on]);
}
