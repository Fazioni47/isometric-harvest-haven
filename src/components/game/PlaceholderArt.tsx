import type { AssetShape } from "@/config/assetsConfig";
import { FarmArt } from "./FarmArt";

/** Desenhos vetoriais provisórios, usados enquanto não houver sprite PNG. */

interface HouseProps {
  wallH: number;
  roofH: number;
  wall: string;
  wallDark: string;
  roof: string;
  roofDark: string;
  barnDoor: boolean;
}

const pts = (list: [number, number][]) => list.map(([x, y]) => `${x},${y}`).join(" ");

function IsoHouse({ wallH: H, roofH: RH, wall, wallDark, roof, roofDark, barnDoor }: HouseProps) {
  // Base: losango 2x2 (192x96) levemente recuado, apoiado no fundo do desenho.
  const L: [number, number] = [10, 157];
  const B: [number, number] = [96, 200];
  const R: [number, number] = [182, 157];
  const T: [number, number] = [96, 114];
  const up = (p: [number, number], h: number): [number, number] => [p[0], p[1] - h];
  const Lt = up(L, H);
  const Ft = up(B, H);
  const Rt = up(R, H);
  const Bt = up(T, H);
  const ridge1: [number, number] = [(Lt[0] + Ft[0]) / 2, (Lt[1] + Ft[1]) / 2 - RH];
  const ridge2: [number, number] = [(Bt[0] + Rt[0]) / 2, (Bt[1] + Rt[1]) / 2 - RH];
  // Ponto na parede esquerda (frente) e na direita.
  const left = (t: number, h: number): [number, number] => [L[0] + 86 * t, L[1] + 43 * t - h];
  const right = (t: number, h: number): [number, number] => [B[0] + 86 * t, B[1] - 43 * t - h];
  const doorH = barnDoor ? H * 0.74 : H * 0.6;
  const d0 = barnDoor ? 0.28 : 0.38;
  const d1 = barnDoor ? 0.72 : 0.62;
  const door = [left(d0, 0), left(d1, 0), left(d1, doorH), left(d0, doorH)];
  return (
    <svg viewBox="0 0 192 204" className="block w-full overflow-visible" aria-hidden="true">
      <ellipse cx="96" cy="160" rx="92" ry="44" fill="var(--ink)" opacity="0.18" />
      <polygon points={pts([Lt, Bt, ridge2, ridge1])} fill={roofDark} />
      <polygon points={pts([L, B, Ft, Lt])} fill={wall} stroke="var(--ink)" strokeOpacity="0.35" />
      <polygon
        points={pts([Lt, Ft, ridge1])}
        fill={wall}
        stroke="var(--ink)"
        strokeOpacity="0.35"
      />
      <polygon
        points={pts([B, R, Rt, Ft])}
        fill={wallDark}
        stroke="var(--ink)"
        strokeOpacity="0.35"
      />
      <polygon
        points={pts([Ft, Rt, ridge2, ridge1])}
        fill={roof}
        stroke="var(--ink)"
        strokeOpacity="0.4"
        strokeLinejoin="round"
      />
      <polygon
        points={pts(door)}
        fill={barnDoor ? wallDark : "var(--ink)"}
        stroke="var(--trim)"
        strokeWidth={barnDoor ? 3 : 2}
        strokeLinejoin="round"
      />
      {barnDoor && (
        <g stroke="var(--trim)" strokeWidth="2.5">
          <line x1={door[0]?.[0]} y1={door[0]?.[1]} x2={door[2]?.[0]} y2={door[2]?.[1]} />
          <line x1={door[1]?.[0]} y1={door[1]?.[1]} x2={door[3]?.[0]} y2={door[3]?.[1]} />
        </g>
      )}
      <polygon
        points={pts([
          right(0.36, H * 0.38),
          right(0.64, H * 0.38),
          right(0.64, H * 0.72),
          right(0.36, H * 0.72),
        ])}
        fill="var(--trim)"
        stroke="var(--ink)"
        strokeOpacity="0.4"
      />
    </svg>
  );
}

function Fence() {
  // Corre do meio da borda inferior-esquerda ao meio da borda superior-direita do losango.
  const posts = [0.12, 0.5, 0.88].map((t) => ({ x: 24 + 48 * t, y: 72 - 24 * t }));
  return (
    <svg viewBox="0 0 96 84" className="block w-full overflow-visible" aria-hidden="true">
      <line
        x1="24"
        y1="73"
        x2="72"
        y2="49"
        stroke="var(--ink)"
        strokeOpacity="0.2"
        strokeWidth="7"
      />
      {[14, 26].map((h) => (
        <line
          key={h}
          x1="24"
          y1={72 - h}
          x2="72"
          y2={48 - h}
          stroke="var(--wood)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      ))}
      {posts.map((p) => (
        <rect
          key={p.x}
          x={p.x - 3.5}
          y={p.y - 34}
          width="7"
          height="35"
          rx="2.5"
          fill="var(--wood-dark)"
          stroke="var(--ink)"
          strokeOpacity="0.35"
        />
      ))}
    </svg>
  );
}

export function PlaceholderArt({ shape }: { shape: AssetShape }) {
  if (shape === "cerca") return <Fence />;
  if (shape === "celeiro") {
    return (
      <IsoHouse
        wallH={66}
        roofH={46}
        wall="var(--barn)"
        wallDark="var(--barn-dark)"
        roof="var(--roof)"
        roofDark="var(--roof-dark)"
        barnDoor
      />
    );
  }
  if (shape !== "galinheiro") return <FarmArt shape={shape} />;
  return (
    <div className="relative">
      <IsoHouse
        wallH={40}
        roofH={30}
        wall="var(--wood)"
        wallDark="var(--wood-dark)"
        roof="var(--barn)"
        roofDark="var(--barn-dark)"
        barnDoor={false}
      />
      <span className="absolute bottom-[2%] right-[14%] text-[34px] leading-none">🐔</span>
    </div>
  );
}
