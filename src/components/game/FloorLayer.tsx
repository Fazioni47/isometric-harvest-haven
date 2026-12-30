import { memo, useId, useMemo } from "react";
import { ORIGIN_X, ORIGIN_Y, WORLD_H, WORLD_W, diamondPoints } from "@/game/iso";
import {
  FLOOR_STYLE,
  FLOOR_TEX_PX,
  FLOOR_TEX_TILES,
  floorShapes,
  type FloorKind,
} from "@/game/floors";
import type { FarmObject } from "@/game/logic";

const pts = (p: { x: number; y: number }[]) =>
  p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");

/** Textura no chão isométrico: 1 quadrado do mundo = FLOOR_TEX_PX / FLOOR_TEX_TILES pontos. */
const k = FLOOR_TEX_TILES / FLOOR_TEX_PX;
const TEX_MATRIX = `matrix(${48 * k} ${24 * k} ${-48 * k} ${24 * k} ${ORIGIN_X} ${ORIGIN_Y})`;

/**
 * Caminhos e pisos pintados direto no chão, emendados entre vizinhos. Fica por baixo de todos os
 * objetos, logo acima do gramado.
 */
export const FloorLayer = memo(function FloorLayer({ objects }: { objects: FarmObject[] }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const shapes = useMemo(() => floorShapes(objects), [objects]);
  if (!shapes.tiles.length) return null;
  const kinds = [...new Set(shapes.tiles.map((t) => t.kind))] as FloorKind[];
  return (
    <svg
      width={WORLD_W}
      height={WORLD_H}
      className="pointer-events-none absolute left-0 top-0"
      aria-hidden="true"
      data-chao=""
    >
      <defs>
        {kinds.map((kind) => (
          <pattern
            key={kind}
            id={`${id}-tex-${kind}`}
            patternUnits="userSpaceOnUse"
            width={FLOOR_TEX_PX}
            height={FLOOR_TEX_PX}
            patternTransform={TEX_MATRIX}
          >
            <image
              href={FLOOR_STYLE[kind].texture}
              width={FLOOR_TEX_PX}
              height={FLOOR_TEX_PX}
              preserveAspectRatio="none"
            />
          </pattern>
        ))}
        {kinds.map((kind) => (
          <mask
            key={kind}
            id={`${id}-mask-${kind}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={WORLD_W}
            height={WORLD_H}
          >
            <rect x="0" y="0" width={WORLD_W} height={WORLD_H} fill="white" />
            {shapes.bites
              .filter((b) => b.kind === kind)
              .map((b, i) => (
                <polygon key={i} points={pts(b.pts)} fill="black" />
              ))}
            {shapes.corners
              .filter((c) => c.kind === kind)
              .map((c, i) => (
                <circle key={`c${i}`} cx={c.x} cy={c.y} r={c.r} fill="black" />
              ))}
          </mask>
        ))}
      </defs>
      {kinds.map((kind) => (
        <clipPath key={`clip-${kind}`} id={`${id}-clip-${kind}`}>
          {shapes.tiles
            .filter((t) => t.kind === kind)
            .map((t) => (
              <polygon key={`${t.col},${t.row}`} points={diamondPoints(t.col, t.row, 1, 1, -0.6)} />
            ))}
        </clipPath>
      ))}
      {kinds.map((kind) => {
        const st = FLOOR_STYLE[kind];
        const tex = `url(#${id}-tex-${kind})`;
        const edge = {
          fill: "none",
          stroke: st.edge,
          strokeOpacity: st.edgeAlpha,
          strokeWidth: st.edgeWidth * 2,
          strokeLinecap: "round" as const,
          strokeLinejoin: "round" as const,
        };
        return (
          <g key={kind} mask={`url(#${id}-mask-${kind})`}>
            <g clipPath={`url(#${id}-clip-${kind})`}>
              {shapes.tiles
                .filter((t) => t.kind === kind)
                .map((t) => (
                  <polygon
                    key={`${t.col},${t.row}`}
                    points={diamondPoints(t.col, t.row, 1, 1, -0.6)}
                    fill={tex}
                    stroke={tex}
                    strokeWidth="1.2"
                  />
                ))}
              {/* Sombra da grama na beirada (na lagoa, o barro da margem) */}
              {shapes.lines
                .filter((l) => l.kind === kind)
                .map((l, i) => (
                  <polyline key={i} points={pts(l.pts)} {...edge} />
                ))}
              {shapes.corners
                .filter((c) => c.kind === kind)
                .map((c, i) => (
                  <circle key={`c${i}`} cx={c.x} cy={c.y} r={c.r} {...edge} />
                ))}
            </g>
          </g>
        );
      })}
      {/* Vitórias-régias */}
      {shapes.pads.map((p, i) => (
        <g key={`pad${i}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(1 0.55)`}>
          <path
            d={`M0,0 L${p.r},0 A${p.r},${p.r} 0 1 1 ${(p.r * Math.cos(0.6)).toFixed(2)},${(-p.r * Math.sin(0.6)).toFixed(2)} Z`}
            transform={`rotate(${p.turn})`}
            fill="#5fa83a"
            stroke="#2f6a1e"
            strokeWidth="1.2"
          />
          {p.flower && <circle cx={-p.r * 0.2} cy={-p.r * 0.3} r={2.6} fill="#f6a5c8" stroke="#c45d8c" strokeWidth="0.8" />}
        </g>
      ))}
      {/* Taboas na margem */}
      {shapes.reeds.map((r, i) => (
        <g key={`taboa${i}`} transform={`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) scale(${r.s.toFixed(2)})`}>
          <path d="M-4,0 Q-7,-10 -10,-14 M4,0 Q7,-9 11,-12 M0,0 Q1,-9 3,-15" fill="none" stroke="#4f8a24" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-2,0 L-3,-20 M2,0 L3,-24" fill="none" stroke="#5d7a2a" strokeWidth="1.3" />
          <rect x="-5" y="-27" width="4" height="9" rx="2" fill="#7b4a22" stroke="#3f2410" strokeWidth="0.8" />
          <rect x="1" y="-31" width="4" height="9" rx="2" fill="#86512a" stroke="#3f2410" strokeWidth="0.8" />
        </g>
      ))}
      {/* Capim que avança sobre a beirada */}
      {shapes.tufts.map((t, i) => {
        // Folhinhas inclinadas para dentro do caminho.
        const ux = t.dx * 4;
        const uy = t.dy * 4;
        const px = -t.dy;
        const py = t.dx;
        const d = `M${(t.x - px * 3).toFixed(1)},${(t.y - py * 3).toFixed(1)} l${(ux + px * 1.2).toFixed(1)},${(uy - 5 + py * 1.2).toFixed(1)} M${t.x.toFixed(1)},${t.y.toFixed(1)} l${(ux * 1.2).toFixed(1)},${(uy * 1.2 - 7).toFixed(1)} M${(t.x + px * 3).toFixed(1)},${(t.y + py * 3).toFixed(1)} l${(ux - px * 1.2).toFixed(1)},${(uy - 5 - py * 1.2).toFixed(1)}`;
        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={t.s > 0.35 ? "#6e9f30" : "#8fc246"}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
});
