import { memo } from "react";

/**
 * Fundo da pescaria de lado (01/01/2027): céu, margem do laguinho, água e fundo, desenhados em
 * SVG no código (sem crédito de arte) e no tamanho 360x400, o mesmo desenho da cena. Um desenho
 * só, parado: os peixes, o anzol e as bolhas andam por cima em CSS. Cada tema da loja troca as
 * cores e um detalhe da margem; à noite tudo escurece e aparecem a lua e as estrelas.
 */
export type PescaTema = "normal" | "tema_inverno" | "tema_junina" | "tema_praia";

/** Linha da água na cena (de 0 a 400). */
export const SURFACE = 120;

interface Look {
  sky: [string, string];
  bank: string;
  bankDark: string;
  water: [string, string];
  floor: string;
}

const LOOKS: Record<PescaTema, Look> = {
  normal: {
    sky: ["#8fd3f4", "#e3f5fc"],
    bank: "#7cc45a",
    bankDark: "#5a9e3f",
    water: ["#5cc3df", "#1d6a8a"],
    floor: "#8a6a45",
  },
  tema_inverno: {
    sky: ["#c4dceb", "#f3f8fb"],
    bank: "#f4f8fb",
    bankDark: "#cddde8",
    water: ["#7ccbe0", "#2a6f8c"],
    floor: "#7d7a72",
  },
  tema_junina: {
    sky: ["#f59a52", "#ffe0a3"],
    bank: "#86b94e",
    bankDark: "#5f8d34",
    water: ["#4fb3c9", "#1c5f7c"],
    floor: "#86633f",
  },
  tema_praia: {
    sky: ["#5cc4f2", "#d9f4ff"],
    bank: "#f0d28a",
    bankDark: "#d3b166",
    water: ["#3fd2c8", "#157f95"],
    floor: "#e6cc8a",
  },
};

const S = SURFACE;

function Arvore({
  x,
  s = 1,
  pinho = false,
  neve = false,
}: {
  x: number;
  s?: number;
  pinho?: boolean;
  neve?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${S - 14}) scale(${s})`}>
      <rect x="-3" y="-14" width="6" height="16" fill="#7a5030" />
      {pinho ? (
        <>
          <path d="M0 -58 L16 -14 L-16 -14 Z" fill="#2f7a4a" />
          {neve && <path d="M0 -58 L7 -39 L-7 -39 Z" fill="#fff" />}
        </>
      ) : (
        <>
          <circle cx="0" cy="-30" r="17" fill="#4f9a3c" />
          <circle cx="-10" cy="-22" r="11" fill="#5aa845" />
          <circle cx="10" cy="-23" r="11" fill="#468f35" />
        </>
      )}
    </g>
  );
}

function Taboa({ x, h = 34 }: { x: number; h?: number }) {
  return (
    <g>
      <path d={`M${x} ${S + 4} L${x + 2} ${S + 4 - h}`} stroke="#5d8a3a" strokeWidth="2.5" />
      <rect x={x - 1} y={S - h - 6} width="6" height="13" rx="3" fill="#7a4a28" />
      <path
        d={`M${x - 4} ${S + 4} Q${x - 10} ${S - 14} ${x - 12} ${S - 20}`}
        stroke="#6f9d46"
        strokeWidth="2"
        fill="none"
      />
    </g>
  );
}

function Margem({ tema, look }: { tema: PescaTema; look: Look }) {
  const neve = tema === "tema_inverno";
  return (
    <g>
      <path
        d={`M0 ${S - 20} Q60 ${S - 34} 120 ${S - 22} T240 ${S - 24} T360 ${S - 22} L360 ${S + 2} L0 ${S + 2} Z`}
        fill={look.bankDark}
      />
      {tema === "tema_praia" ? (
        <g transform={`translate(300 ${S - 20})`}>
          <path d="M0 0 Q4 -30 -4 -58" stroke="#8a5a2b" strokeWidth="6" fill="none" />
          <path
            d="M-4 -58 Q-30 -64 -42 -48 M-4 -58 Q-22 -80 -40 -76 M-4 -58 Q14 -80 32 -72 M-4 -58 Q24 -62 34 -44"
            stroke="#3f9a45"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <>
          <Arvore x={34} s={0.9} pinho={neve} neve={neve} />
          <Arvore x={76} s={0.7} pinho={neve} neve={neve} />
          <Arvore x={312} s={1} pinho={neve} neve={neve} />
        </>
      )}
      {/* Cerquinha de madeira na margem do fundo. */}
      <g stroke="#8b5a2b" strokeWidth="3">
        {[190, 212, 234, 256].map((x) => (
          <path key={x} d={`M${x} ${S - 12} L${x} ${S - 30}`} />
        ))}
        <path d={`M184 ${S - 25} L262 ${S - 25} M184 ${S - 17} L262 ${S - 17}`} strokeWidth="2.5" />
      </g>
      <path
        d={`M0 ${S - 6} Q90 ${S - 16} 180 ${S - 8} T360 ${S - 8} L360 ${S + 2} L0 ${S + 2} Z`}
        fill={look.bank}
      />
      {tema !== "tema_praia" && !neve && (
        <>
          <Taboa x={14} />
          <Taboa x={24} h={26} />
          <Taboa x={344} h={30} />
        </>
      )}
      {tema === "tema_junina" && (
        <g>
          <path d="M0 18 Q90 46 180 20 T360 22" stroke="#6b4a2a" strokeWidth="1.5" fill="none" />
          {Array.from({ length: 16 }, (_, i) => {
            const x = 8 + i * 22;
            const y = 20 + Math.sin((i / 15) * Math.PI * 2) * 11 + (i % 8 < 4 ? 8 : 2);
            const c = ["#e53935", "#fbc02d", "#1e88e5", "#43a047", "#8e24aa"][i % 5];
            return <path key={i} d={`M${x - 7} ${y} L${x + 7} ${y} L${x} ${y + 14} Z`} fill={c} />;
          })}
        </g>
      )}
    </g>
  );
}

export const PescariaFundo = memo(function PescariaFundo({
  tema,
  night,
}: {
  tema: PescaTema;
  night: boolean;
}) {
  const look = LOOKS[tema];
  return (
    <svg viewBox="0 0 360 400" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="pf-ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.sky[0]} />
          <stop offset="1" stopColor={look.sky[1]} />
        </linearGradient>
        <linearGradient id="pf-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.water[0]} />
          <stop offset="1" stopColor={look.water[1]} />
        </linearGradient>
      </defs>
      <rect width="360" height={S} fill="url(#pf-ceu)" />
      {night ? (
        <g fill="#fffbe6">
          <circle cx="300" cy="34" r="14" />
          <circle cx="306" cy="30" r="12" fill={look.sky[0]} opacity="0.9" />
          {[
            [40, 20],
            [90, 44],
            [150, 16],
            [210, 38],
            [250, 14],
            [340, 60],
          ].map(([x, y]) => (
            <circle key={`${x}`} cx={x} cy={y} r="1.6" />
          ))}
        </g>
      ) : (
        <g>
          {tema !== "tema_junina" && <circle cx="300" cy="36" r="16" fill="#ffe27a" />}
          <g fill="#fff" opacity="0.85">
            <ellipse cx="80" cy="40" rx="30" ry="9" />
            <ellipse cx="100" cy="34" rx="18" ry="9" />
            <ellipse cx="210" cy="58" rx="24" ry="7" />
          </g>
        </g>
      )}
      <Margem tema={tema} look={look} />

      <rect y={S} width="360" height={400 - S} fill="url(#pf-agua)" />
      {/* Raios de luz entrando na água. */}
      <g fill="#fff" opacity={night ? 0.04 : 0.1}>
        <path d={`M40 ${S} L80 ${S} L150 400 L100 400 Z`} />
        <path d={`M170 ${S} L195 ${S} L250 400 L215 400 Z`} />
        <path d={`M280 ${S} L310 ${S} L350 400 L320 400 Z`} />
      </g>
      {/* Fundo do lago com pedras e plantinhas. */}
      <path d="M0 384 Q60 370 120 380 T240 378 T360 382 L360 400 L0 400 Z" fill={look.floor} />
      <g fill="#6b6f72" opacity="0.8">
        <ellipse cx="70" cy="384" rx="14" ry="7" />
        <ellipse cx="250" cy="386" rx="18" ry="8" />
        <ellipse cx="268" cy="382" rx="9" ry="5" />
      </g>
      <g
        stroke={tema === "tema_praia" ? "#e0736a" : "#3f8f4a"}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M30 388 Q24 370 32 354 T28 326" />
        <path d="M40 390 Q46 372 38 358" />
        <path d="M320 390 Q314 366 324 348 T320 318" />
        <path d="M150 392 Q156 378 150 366" />
      </g>
      {/* Linha da água e, no inverno, pedaços de gelo boiando. */}
      <path
        d={`M0 ${S} Q45 ${S - 3} 90 ${S} T180 ${S} T270 ${S} T360 ${S}`}
        stroke="#eaf8ff"
        strokeWidth="3"
        fill="none"
        opacity="0.8"
      />
      {tema === "tema_inverno" ? (
        <g fill="#f7fbfd" stroke="#bcd3e0">
          <rect x="14" y={S - 4} width="46" height="9" rx="4" />
          <rect x="250" y={S - 4} width="38" height="8" rx="4" />
        </g>
      ) : (
        <g>
          <ellipse cx="300" cy={S + 1} rx="16" ry="4" fill="#4f9a3c" />
          <circle cx="306" cy={S - 3} r="3" fill="#f48fb1" />
        </g>
      )}
      {night && <rect width="360" height="400" fill="#0b1d3a" opacity="0.42" />}
    </svg>
  );
});
