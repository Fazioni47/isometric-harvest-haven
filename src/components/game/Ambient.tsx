import { useEffect, useRef, useState } from "react";
import { Sprite } from "./Sprite";

const FIRST_BALLOON_MS = 40_000;
const BALLOON_EVERY_MS = 110_000;

interface Props {
  onBalloon: (x: number, y: number) => void;
}

/** Vida em volta da fazenda: nuvens, borboletas e o balão que traz moedas. */
export function Ambient({ onBalloon }: Props) {
  const [flight, setFlight] = useState(0);
  const timer = useRef(0);

  useEffect(() => {
    timer.current = window.setTimeout(() => setFlight(1), FIRST_BALLOON_MS);
    return () => window.clearTimeout(timer.current);
  }, []);

  const endFlight = () => {
    const next = Math.abs(flight) + 1;
    setFlight(-next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlight(next), BALLOON_EVERY_MS);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`farm-cloud farm-cloud-${i}`} />
        ))}
        {[0, 1, 2].map((i) => (
          <div key={i} className={`farm-butterfly farm-butterfly-${i}`}>
            <span />
            <span />
          </div>
        ))}
      </div>
      {flight > 0 && (
        <button
          key={flight}
          type="button"
          aria-label="Balão com moedas: toque para pegar"
          className="farm-balloon pointer-events-auto"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) endFlight();
          }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onBalloon(r.left + r.width / 2, r.top + r.height / 2);
            endFlight();
          }}
        >
          <span className="farm-balloon-sway">
            <Sprite assetKey="balao" />
          </span>
        </button>
      )}
    </div>
  );
}
