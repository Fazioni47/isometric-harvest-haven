import { memo, useEffect, useMemo, useRef, useState } from "react";
import { WORLD_H, WORLD_W } from "@/game/iso";
import { floorShapes } from "@/game/floors";
import { paintFloor, type FloorImage } from "@/game/floorPaint";
import type { FarmObject } from "@/game/logic";

/**
 * Caminhos e pisos pintados direto no chão, emendados entre vizinhos. Fica por baixo de todos os
 * objetos, logo acima do gramado.
 *
 * 30/12/2026: a textura, a beirada e os cantos viraram imagens pequenas, uma por quadrado
 * (floorPaint.ts). A versão em SVG usava máscara e recorte do tamanho do mundo, e o Safari do
 * iPhone caía ao abrir a Fazenda do Fazioni, que tem caminhos de ponta a ponta.
 */
export const FloorLayer = memo(function FloorLayer({ objects }: { objects: FarmObject[] }) {
  const shapes = useMemo(() => floorShapes(objects), [objects]);
  const [images, setImages] = useState<FloorImage[]>([]);
  const shown = useRef<FloorImage[]>([]);
  shown.current = images;

  useEffect(() => {
    let stopped = false;
    if (!shapes.tiles.length) {
      setImages([]);
      return undefined;
    }
    paintFloor(
      shapes,
      objects,
      (next) => setImages(next),
      () => stopped,
      shown.current,
    ).catch(() => {});
    return () => {
      stopped = true;
    };
  }, [shapes, objects]);

  if (!shapes.tiles.length) return null;
  const extras = shapes.pads.length + shapes.reeds.length + shapes.tufts.length > 0;
  return (
    <>
      <div className="pointer-events-none absolute left-0 top-0" aria-hidden="true" data-chao="">
        {images.map((im) => (
          <img
            key={im.key}
            src={im.url}
            alt=""
            draggable={false}
            decoding="async"
            className="absolute block max-w-none select-none"
            style={{
              left: im.box.x0,
              top: im.box.y0,
              width: im.box.x1 - im.box.x0,
              height: im.box.y1 - im.box.y0,
            }}
          />
        ))}
      </div>
      {extras && (
        <svg
          width={WORLD_W}
          height={WORLD_H}
          className="pointer-events-none absolute left-0 top-0"
          aria-hidden="true"
        >
          {/* Vitórias-régias */}
          {shapes.pads.map((p, i) => (
            <g
              key={`pad${i}`}
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(1 0.55)`}
            >
              <path
                d={`M0,0 L${p.r},0 A${p.r},${p.r} 0 1 1 ${(p.r * Math.cos(0.6)).toFixed(2)},${(-p.r * Math.sin(0.6)).toFixed(2)} Z`}
                transform={`rotate(${p.turn})`}
                fill="#5fa83a"
                stroke="#2f6a1e"
                strokeWidth="1.2"
              />
              {p.flower && (
                <circle
                  cx={-p.r * 0.2}
                  cy={-p.r * 0.3}
                  r={2.6}
                  fill="#f6a5c8"
                  stroke="#c45d8c"
                  strokeWidth="0.8"
                />
              )}
            </g>
          ))}
          {/* Taboas na margem */}
          {shapes.reeds.map((r, i) => (
            <g
              key={`taboa${i}`}
              transform={`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) scale(${r.s.toFixed(2)})`}
            >
              <path
                d="M-4,0 Q-7,-10 -10,-14 M4,0 Q7,-9 11,-12 M0,0 Q1,-9 3,-15"
                fill="none"
                stroke="#4f8a24"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path d="M-2,0 L-3,-20 M2,0 L3,-24" fill="none" stroke="#5d7a2a" strokeWidth="1.3" />
              <rect
                x="-5"
                y="-27"
                width="4"
                height="9"
                rx="2"
                fill="#7b4a22"
                stroke="#3f2410"
                strokeWidth="0.8"
              />
              <rect
                x="1"
                y="-31"
                width="4"
                height="9"
                rx="2"
                fill="#86512a"
                stroke="#3f2410"
                strokeWidth="0.8"
              />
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
      )}
    </>
  );
});
