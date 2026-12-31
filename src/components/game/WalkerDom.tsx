import { useEffect, useRef } from "react";
import { walkerPlacement, type Walker } from "@/game/fazioniFarm";

/** Bonequinho no mapa desenhado em DOM: anda sozinho, sem redesenhar o React a cada passo. */
export function WalkerDom({ walker }: { walker: Walker }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = walkerPlacement(walker, Date.now());
      const box = boxRef.current;
      const img = imgRef.current;
      if (box && img) {
        // Mover com transform não refaz o layout da página a cada quadro (left/top refaziam).
        box.style.transform = `translate(${p.x - p.width / 2}px, ${p.y - p.height}px)`;
        const z = String(p.depth);
        if (box.style.zIndex !== z) box.style.zIndex = z;
        if (!img.src.endsWith(p.url)) img.src = p.url;
        const flip = p.pose.flip ? "scaleX(-1)" : "";
        if (img.style.transform !== flip) img.style.transform = flip;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [walker]);
  const first = walkerPlacement(walker, 0);
  return (
    <div
      ref={boxRef}
      className="pointer-events-none absolute left-0 top-0"
      style={{ width: first.width, height: first.height }}
    >
      <img
        ref={imgRef}
        src={walker.frames[0]}
        alt=""
        draggable={false}
        className="block size-full max-w-none select-none"
      />
    </div>
  );
}
