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
        box.style.left = `${p.x - p.width / 2}px`;
        box.style.top = `${p.y - p.height}px`;
        box.style.zIndex = String(p.depth);
        if (!img.src.endsWith(p.url)) img.src = p.url;
        img.style.transform = p.pose.flip ? "scaleX(-1)" : "";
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
      className="pointer-events-none absolute"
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
