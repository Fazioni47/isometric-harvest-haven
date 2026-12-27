import type { AssetShape } from "@/config/assetsConfig";

/** Desenhos vetoriais em estilo cartoon (contorno escuro e brilho), com a base no rodapé. */

const LINE = { stroke: "var(--ink)", strokeWidth: 2.5, strokeLinejoin: "round" as const };

function Shadow({ cx = 50, cy = 90, rx = 30 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.3} fill="var(--ink)" opacity="0.2" />;
}

function Carrot({ ripe }: { ripe: boolean }) {
  const spots = ripe ? [26, 74, 50] : [30, 70, 50];
  return (
    <>
      <Shadow cy={84} rx={36} />
      {spots.map((x, i) => {
        const y = i === 2 ? 84 : 72;
        return (
          <g key={x}>
            {[-28, 28, 0].map((a) => (
              <ellipse
                key={a}
                cx={x}
                cy={y - 44}
                rx="6"
                ry={ripe ? 17 : 15}
                fill={a === 0 ? "var(--leaf-light)" : "var(--leaf)"}
                transform={`rotate(${a} ${x} ${y - 28})`}
                {...LINE}
              />
            ))}
            {ripe && (
              <>
                <path
                  d={`M${x - 14} ${y - 20} Q${x} ${y - 38} ${x + 14} ${y - 20} L${x + 7} ${y + 5} Q${x} ${y + 10} ${x - 7} ${y + 5}Z`}
                  fill="var(--carrot)"
                  {...LINE}
                />
                <path
                  d={`M${x - 8} ${y - 19} q3 -5 8 -5 M${x + 2} ${y - 8} h6`}
                  fill="none"
                  stroke="var(--trim)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        );
      })}
    </>
  );
}

function Sunflower({ ripe }: { ripe: boolean }) {
  return (
    <>
      <Shadow cy={92} rx={22} />
      <path d="M50 92 Q47 66 50 40" fill="none" stroke="var(--ink)" strokeWidth="9" />
      <path d="M50 92 Q47 66 50 40" fill="none" stroke="var(--leaf)" strokeWidth="5" />
      <path d="M49 74 Q26 74 22 56 Q44 54 49 74Z" fill="var(--leaf-light)" {...LINE} />
      <path d="M50 80 Q74 80 78 62 Q56 60 50 80Z" fill="var(--leaf)" {...LINE} />
      {ripe ? (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse
              key={i}
              cx="50"
              cy="11"
              rx="7"
              ry="13"
              fill="var(--gold)"
              transform={`rotate(${i * 30} 50 32)`}
              {...LINE}
              strokeWidth="2"
            />
          ))}
          <circle cx="50" cy="32" r="14" fill="var(--soil)" {...LINE} />
          <circle cx="45" cy="30" r="2" fill="var(--ink)" />
          <circle cx="55" cy="30" r="2" fill="var(--ink)" />
          <path d="M44 36 q6 6 12 0" fill="none" stroke="var(--ink)" strokeWidth="2" />
        </>
      ) : (
        <path d="M38 44 Q36 24 50 18 Q64 24 62 44 Q50 52 38 44Z" fill="var(--leaf)" {...LINE} />
      )}
    </>
  );
}

function Watermelon({ ripe }: { ripe: boolean }) {
  return (
    <>
      <Shadow cy={84} rx={40} />
      <path d="M12 82 Q30 60 50 78 T90 74" fill="none" stroke="var(--leaf)" strokeWidth="5" />
      <path d="M8 76 Q10 54 32 56 Q34 76 8 76Z" fill="var(--leaf-light)" {...LINE} />
      <path d="M92 72 Q92 50 70 52 Q66 72 92 72Z" fill="var(--leaf)" {...LINE} />
      {ripe ? (
        <>
          <ellipse cx="50" cy="66" rx="32" ry="24" fill="var(--melon)" {...LINE} />
          {[-18, 0, 18].map((x) => (
            <path
              key={x}
              d={`M${50 + x * 0.6} 43 Q${50 + x * 1.7} 66 ${50 + x * 0.6} 89`}
              fill="none"
              stroke="var(--melon-dark)"
              strokeWidth="6"
            />
          ))}
          <ellipse cx="50" cy="66" rx="32" ry="24" fill="none" {...LINE} />
          <ellipse cx="38" cy="54" rx="9" ry="4" fill="var(--trim)" opacity="0.55" />
        </>
      ) : (
        <>
          <circle cx="42" cy="72" r="9" fill="var(--melon)" {...LINE} />
          <circle cx="60" cy="76" r="7" fill="var(--melon)" {...LINE} />
        </>
      )}
    </>
  );
}

function Cow() {
  return (
    <>
      <Shadow cx={52} cy={88} rx={36} />
      {[28, 42, 62, 76].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="62" width="10" height="26" rx="3" fill="var(--trim)" {...LINE} />
          <rect x={x - 5} y="81" width="10" height="7" rx="2" fill="var(--ink)" />
        </g>
      ))}
      <path d="M84 44 q12 8 6 26" fill="none" {...LINE} strokeWidth="3" />
      <ellipse cx="54" cy="68" rx="9" ry="7" fill="var(--pink)" {...LINE} />
      <rect x="20" y="34" width="66" height="36" rx="17" fill="var(--trim)" {...LINE} />
      <path d="M52 35 q14 -2 16 9 q-4 12 -16 8 q-8 -8 0 -17Z" fill="var(--roof-dark)" />
      <path d="M74 54 q10 -4 10 6 q-4 8 -11 6Z" fill="var(--roof-dark)" />
      <g className="animate-nod">
        <path d="M12 26 q-10 -2 -10 6 q6 6 12 2Z" fill="var(--roof-dark)" {...LINE} />
        <path d="M40 26 q10 -2 10 6 q-6 6 -12 2Z" fill="var(--trim)" {...LINE} />
        <path
          d="M17 20 q-4 -8 1 -11 M35 20 q4 -8 -1 -11"
          fill="none"
          stroke="var(--gold-deep)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="11" y="17" width="30" height="36" rx="13" fill="var(--trim)" {...LINE} />
        <path d="M29 18 q12 0 11 14 q-9 4 -12 -3Z" fill="var(--roof-dark)" />
        <ellipse cx="26" cy="47" rx="16" ry="10" fill="var(--pink)" {...LINE} />
        <circle cx="21" cy="46" r="2" fill="var(--ink)" />
        <circle cx="31" cy="46" r="2" fill="var(--ink)" />
        <circle cx="20" cy="31" r="3" fill="var(--ink)" />
        <circle cx="33" cy="31" r="3" fill="var(--ink)" stroke="var(--trim)" />
      </g>
    </>
  );
}

function Scarecrow() {
  return (
    <>
      <Shadow cy={116} rx={20} />
      <rect x="46" y="60" width="8" height="57" fill="var(--wood-dark)" {...LINE} />
      <rect x="8" y="54" width="84" height="7" rx="3" fill="var(--wood)" {...LINE} />
      <path d="M12 50 h76 v16 h-18 l4 34 h-48 l4 -34 h-18Z" fill="var(--barn)" {...LINE} />
      <path d="M50 50 v50 M32 74 h36 M30 88 h40" stroke="var(--gold)" strokeWidth="3" />
      <path
        d="M12 52 l-9 4 l8 3 l-7 6 l10 1 M88 52 l9 4 l-8 3 l7 6 l-10 1"
        fill="var(--gold)"
        {...LINE}
        strokeWidth="2"
      />
      <path
        d="M28 100 l4 9 l5 -8 l6 9 l7 -9 l6 9 l6 -9 l5 8 l5 -9Z"
        fill="var(--gold)"
        {...LINE}
        strokeWidth="2"
      />
      <circle cx="50" cy="36" r="16" fill="var(--accent)" {...LINE} />
      <circle cx="44" cy="35" r="2.5" fill="var(--ink)" />
      <circle cx="56" cy="35" r="2.5" fill="var(--ink)" />
      <path d="M42 42 q8 7 16 0" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
      <path
        d="M22 26 q28 9 56 0 q-4 -6 -14 -7 l-9 -17 q-8 -2 -12 3 l-7 14 q-11 1 -14 7Z"
        fill="var(--wood)"
        {...LINE}
      />
      <path d="M36 19 q14 5 28 0" fill="none" stroke="var(--barn)" strokeWidth="4" />
    </>
  );
}

function Windmill() {
  return (
    <svg viewBox="0 0 192 230" className="block w-full overflow-visible" aria-hidden="true">
      <ellipse cx="96" cy="190" rx="78" ry="34" fill="var(--ink)" opacity="0.2" />
      <path
        d="M50 188 L66 88 H126 L142 188 Q96 218 50 188Z"
        fill="var(--trim)"
        {...LINE}
        strokeWidth="4"
      />
      <path d="M104 88 H126 L142 188 Q124 201 108 202Z" fill="var(--wood)" opacity="0.45" />
      <path
        d="M54 164 Q96 188 138 164 L142 188 Q96 218 50 188Z"
        fill="var(--wood)"
        {...LINE}
        strokeWidth="3"
      />
      <path
        d="M80 203 V170 Q96 154 112 170 V203 Q96 207 80 203Z"
        fill="var(--barn-dark)"
        {...LINE}
        strokeWidth="3"
      />
      <rect
        x="84"
        y="118"
        width="24"
        height="22"
        rx="11"
        fill="var(--sky-top)"
        {...LINE}
        strokeWidth="3"
      />
      <path
        d="M56 92 Q60 48 96 38 Q132 48 136 92 Q96 106 56 92Z"
        fill="var(--barn)"
        {...LINE}
        strokeWidth="4"
      />
      <path
        d="M70 80 Q74 58 92 50"
        fill="none"
        stroke="var(--trim)"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.6"
      />
      <g className="animate-blades" style={{ transformOrigin: "96px 80px" }}>
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a + 20} 96 80)`}>
            <rect
              x="93"
              y="8"
              width="6"
              height="72"
              fill="var(--wood-dark)"
              {...LINE}
              strokeWidth="2"
            />
            <rect x="99" y="10" width="19" height="50" rx="2" fill="var(--card)" {...LINE} />
            <path d="M99 26 h19 M99 43 h19 M108 10 v50" stroke="var(--wood)" strokeWidth="2.5" />
          </g>
        ))}
        <circle cx="96" cy="80" r="8" fill="var(--gold)" {...LINE} strokeWidth="3" />
      </g>
    </svg>
  );
}

function Balloon() {
  return (
    <svg viewBox="0 0 100 140" className="block w-full overflow-visible" aria-hidden="true">
      <path d="M34 88 L40 112 M66 88 L60 112" stroke="var(--wood-dark)" strokeWidth="3" />
      <path
        d="M50 4 C10 4 2 46 18 68 Q28 84 36 92 H64 Q72 84 82 68 C98 46 90 4 50 4Z"
        fill="var(--barn)"
        {...LINE}
        strokeWidth="3.5"
      />
      <path d="M50 4 C28 20 28 66 42 92 H58 C72 66 72 20 50 4Z" fill="var(--gold)" {...LINE} />
      <path
        d="M22 26 Q28 14 38 11"
        fill="none"
        stroke="var(--trim)"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.8"
      />
      <rect
        x="35"
        y="110"
        width="30"
        height="22"
        rx="5"
        fill="var(--wood)"
        {...LINE}
        strokeWidth="3"
      />
      <path d="M36 119 h28" stroke="var(--wood-dark)" strokeWidth="3" />
      <circle cx="50" cy="106" r="7" fill="var(--gold)" {...LINE} />
    </svg>
  );
}

/** Devolve null para formas que não são desenhadas aqui. */
export function FarmArt({ shape }: { shape: AssetShape }) {
  if (shape === "moinho") return <Windmill />;
  if (shape === "balao") return <Balloon />;
  const tall = shape === "espantalho";
  return (
    <svg
      viewBox={tall ? "0 0 100 122" : "0 0 100 96"}
      className="block w-full overflow-visible"
      aria-hidden="true"
    >
      {shape.startsWith("cenoura") && <Carrot ripe={shape === "cenoura_4"} />}
      {shape.startsWith("girassol") && <Sunflower ripe={shape === "girassol_4"} />}
      {shape.startsWith("melancia") && <Watermelon ripe={shape === "melancia_4"} />}
      {shape === "vaca" && <Cow />}
      {tall && <Scarecrow />}
    </svg>
  );
}
