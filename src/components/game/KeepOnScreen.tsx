import { useLayoutEffect, useRef, type ReactNode } from "react";
import { fitShift, safeInsets } from "@/game/safeArea";

/**
 * Embrulho que empurra o conteúdo para dentro da tela quando ele passaria da beirada, do notch
 * ou da barra de baixo (balões sobre o mapa, balão do combustível). Mede a cada render, antes de
 * pintar, e mexe só no transform deste embrulho, então a animação de dentro continua igual.
 */
export function KeepOnScreen({
  children,
  className,
  minTop = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Folga mínima abaixo da área segura de cima (para não ficar por baixo do HUD). */
  minTop?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    const { dx, dy } = fitShift(
      el.getBoundingClientRect(),
      { w: window.innerWidth, h: window.innerHeight },
      safeInsets(),
      8,
      minTop,
    );
    if (dx || dy) el.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
  });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
