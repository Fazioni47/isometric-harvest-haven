import { useEffect, useRef } from "react";
import { CoinIcon, XpIcon } from "./icons";

export interface Fx {
  id: number;
  kind: "coin" | "xp" | "text";
  x: number;
  y: number;
  tx: number;
  ty: number;
  delay: number;
  text: string;
  tone: "coin" | "xp";
  /** Texto de destaque, maior que o normal. */
  big?: boolean;
  targetId: string;
}

function Floater({ fx, onDone }: { fx: Fx; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let anim: Animation;
    if (fx.kind === "text") {
      anim = el.animate(
        [
          { transform: "translate(-50%, 0) scale(0.6)", opacity: 0 },
          { transform: "translate(-50%, -34px) scale(1.15)", opacity: 1, offset: 0.2 },
          { transform: "translate(-50%, -60px) scale(1)", opacity: 1, offset: 0.7 },
          { transform: "translate(-50%, -90px) scale(1)", opacity: 0 },
        ],
        { duration: 1300, delay: fx.delay, fill: "both", easing: "ease-out" },
      );
    } else {
      const dx = fx.tx - fx.x;
      const dy = fx.ty - fx.y;
      anim = el.animate(
        [
          { transform: "translate(-50%, -50%) scale(0.3)", opacity: 0 },
          { transform: "translate(-50%, calc(-50% - 44px)) scale(1.25)", opacity: 1, offset: 0.22 },
          { transform: "translate(-50%, calc(-50% - 34px)) scale(1.1)", opacity: 1, offset: 0.38 },
          {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6)`,
            opacity: 0.95,
          },
        ],
        {
          duration: reduced ? 350 : 950,
          delay: fx.delay,
          fill: "both",
          easing: "cubic-bezier(0.5, 0, 0.3, 1)",
        },
      );
    }
    anim.onfinish = () => {
      if (fx.kind !== "text") {
        document
          .getElementById(fx.targetId)
          ?.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }],
            { duration: 220 },
          );
      }
      onDone(fx.id);
    };
    return () => anim.cancel();
  }, [fx, onDone]);

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed z-50 opacity-0"
      style={{ left: fx.x, top: fx.y }}
    >
      {fx.kind === "coin" && <CoinIcon className="size-7" />}
      {fx.kind === "xp" && <XpIcon className="size-7" />}
      {fx.kind === "text" && (
        <span
          className={`text-stroke whitespace-nowrap font-display font-extrabold ${fx.big ? "text-4xl" : "text-2xl"} ${
            fx.tone === "coin" ? "text-gold" : "text-xp"
          }`}
        >
          {fx.text}
        </span>
      )}
    </div>
  );
}

export function Floaters({ items, onDone }: { items: Fx[]; onDone: (id: number) => void }) {
  return (
    <div aria-hidden="true">
      {items.map((fx) => (
        <Floater key={fx.id} fx={fx} onDone={onDone} />
      ))}
    </div>
  );
}
