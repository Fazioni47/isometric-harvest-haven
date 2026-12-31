import { levelTier } from "@/game/levels";

const COLORS = {
  bronze: { cloth: "#c8743a", edge: "#6b3a17" },
  prata: { cloth: "#cfd8e3", edge: "#55606e" },
  ouro: { cloth: "#ffcf3d", edge: "#7a5200" },
} as const;

/**
 * Bandeirinha com o número do nível (levels.ts), desenhada no código para os níveis 4 a 10:
 * bronze do 4 ao 6, prata do 7 ao 9 e ouro no 10. É o detalhe dos níveis que ainda não têm arte
 * própria, sem baixar imagem.
 */
export function LevelFlag({
  level,
  left,
  top,
  size = 22,
}: {
  level: number;
  left?: number;
  top?: number;
  size?: number;
}) {
  const tier = levelTier(level);
  if (!tier) return null;
  const c = COLORS[tier];
  return (
    <svg
      viewBox="0 0 22 26"
      width={size}
      height={(size * 26) / 22}
      className="pointer-events-none absolute"
      style={{ left, top, zIndex: 440 }}
      aria-label={`Nível ${level}`}
    >
      <rect
        x="1.5"
        y="1"
        width="2.2"
        height="24"
        rx="1"
        fill="#6b4423"
        stroke="#3b2410"
        strokeWidth="0.8"
      />
      <path
        d="M3.7 2 H20.5 L17 7.5 L20.5 13 H3.7 Z"
        fill={c.cloth}
        stroke={c.edge}
        strokeWidth="1.2"
      />
      <text
        x="11"
        y="10.6"
        textAnchor="middle"
        fontSize={level >= 10 ? 7 : 8.5}
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
        fill={c.edge}
      >
        {level}
      </text>
    </svg>
  );
}
