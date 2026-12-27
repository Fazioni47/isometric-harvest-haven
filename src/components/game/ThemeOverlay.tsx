import { memo } from "react";

interface Props {
  kind: "neve" | "bandeirinhas" | "sol";
}

/** Número estável (0 a 1), para a neve e as bandeirinhas não mudarem a cada desenho. */
function rand(n: number): number {
  const x = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
}

const FLAG_COLORS = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#457b9d", "#d62e8a"];

/**
 * Enfeite por cima da fazenda nos temas especiais. Fica parado na tela (não anda com o mapa) e
 * não pega toques.
 */
export const ThemeOverlay = memo(function ThemeOverlay({ kind }: Props) {
  if (kind === "neve") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-[15] overflow-hidden"
        aria-hidden="true"
      >
        {Array.from({ length: 40 }, (_, i) => {
          const size = 3 + rand(i) * 5;
          return (
            <span
              key={i}
              className="snowflake absolute rounded-full bg-white"
              style={{
                left: `${rand(i + 100) * 100}%`,
                width: size,
                height: size,
                opacity: 0.6 + rand(i + 200) * 0.4,
                animationDuration: `${7 + rand(i + 300) * 8}s`,
                animationDelay: `${-rand(i + 400) * 15}s`,
              }}
            />
          );
        })}
      </div>
    );
  }
  if (kind === "bandeirinhas") {
    // Dois cordões de bandeirinhas atravessando o alto da tela.
    const rows = [
      { y: 70, sag: 26, n: 18, k: 0 },
      { y: 112, sag: 22, n: 14, k: 50 },
    ];
    return (
      <svg
        className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-44 w-full"
        viewBox="0 0 1000 170"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {rows.map((r) => (
          <g key={r.k}>
            <path
              d={`M0 ${r.y} Q500 ${r.y + r.sag * 2} 1000 ${r.y}`}
              stroke="#5a3a1a"
              strokeWidth="2"
              fill="none"
            />
            {Array.from({ length: r.n }, (_, i) => {
              const t = (i + 0.5) / r.n;
              const x = t * 1000;
              const y = r.y + 4 * r.sag * t * (1 - t);
              return (
                <polygon
                  key={i}
                  className="flag-sway"
                  points={`${x - 14},${y} ${x + 14},${y} ${x + 14},${y + 30} ${x},${y + 21} ${x - 14},${y + 30}`}
                  fill={FLAG_COLORS[(i + r.k) % FLAG_COLORS.length]}
                  stroke="rgba(0,0,0,0.2)"
                  style={{
                    transformOrigin: `${x}px ${y}px`,
                    animationDelay: `${-rand(i + r.k) * 3}s`,
                  }}
                />
              );
            })}
          </g>
        ))}
      </svg>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden" aria-hidden="true">
      <div className="sun-glow absolute -right-24 -top-24 size-80 rounded-full bg-[radial-gradient(circle,rgba(255,236,150,0.9)_0%,rgba(255,200,80,0.35)_40%,transparent_70%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,220,140,0.12),transparent_45%)]" />
    </div>
  );
});
