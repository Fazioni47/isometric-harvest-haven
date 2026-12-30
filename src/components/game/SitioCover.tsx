import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AccountPanel } from "@/components/account/AccountPanel";
import { cloudConfigured, useSession } from "@/lib/cloud";
import { useSitioFont } from "@/lib/sitioFont";

/**
 * Capa do Sítio Pé de Vento (30/12/2026, pedido do Guilherme): celeiro vermelho com a cerca e os
 * bichos na frente, e o login e o cadastro na própria capa. Ao entrar (com a conta ou sem), as
 * portas do celeiro abrem, a câmera entra pela porta até a luz de dentro tomar a tela, e só então
 * `onEnter` leva para a fazenda, que começa com a mesma luz se apagando (`DoorArrival`).
 * Tudo é desenhado aqui (SVG e CSS); os bichos são as artes do próprio jogo. Não pede localização.
 */
export const DOOR_MS = 1500;

export function SitioCover({ onEnter }: { onEnter: () => void }) {
  useSitioFont();
  const { ready, session } = useSession();
  const [entering, setEntering] = useState(false);
  const [origin, setOrigin] = useState<string>();
  const stage = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const enter = useCallback(() => {
    if (started.current) return;
    started.current = true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      onEnter();
      return;
    }
    const s = stage.current?.getBoundingClientRect();
    const d = door.current?.getBoundingClientRect();
    if (s && d) setOrigin(`${d.left + d.width / 2 - s.left}px ${d.top + d.height * 0.6 - s.top}px`);
    setEntering(true);
  }, [onEnter]);

  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(onEnter, DOOR_MS);
    return () => window.clearTimeout(timer);
  }, [entering, onEnter]);

  const loggedOut = cloudConfigured && ready && !session;

  return (
    <main className={`capa ${entering ? "capa-entrando" : ""}`}>
      <Sky />
      <div
        ref={stage}
        className="capa-palco"
        style={origin ? { transformOrigin: origin } : undefined}
      >
        <header className="capa-logo">
          <Pinwheel />
          <h1>
            <span className="capa-logo-sitio">Sítio</span>
            <span className="capa-logo-nome">Pé de Vento</span>
          </h1>
          <p>Plante, colha e cuide da sua fazenda.</p>
        </header>

        <div className="capa-cena" aria-hidden="true">
          <svg className="capa-morro" viewBox="0 0 600 200" preserveAspectRatio="none">
            <path
              d="M0 80 C120 20 230 10 300 12 C380 14 480 30 600 76 L600 200 L0 200 Z"
              fill="#79c147"
            />
            <path
              d="M0 80 C120 20 230 10 300 12 C380 14 480 30 600 76 L600 92 C480 48 380 32 300 30 C220 30 120 38 0 96 Z"
              fill="#9bd65f"
            />
          </svg>
          <img
            className="capa-bicho capa-feno"
            src="/sitio-arte/feno.webp"
            alt=""
            draggable={false}
          />
          <div className="capa-celeiro">
            <Barn />
            <div ref={door} className="capa-porta">
              <div className="capa-luz" />
              <div className="capa-folha capa-folha-e">
                <DoorLeaf />
              </div>
              <div className="capa-folha capa-folha-d">
                <DoorLeaf />
              </div>
            </div>
          </div>
          <img
            className="capa-bicho capa-vaca"
            src="/sitio-arte/vaca.webp"
            alt=""
            draggable={false}
          />
          <img
            className="capa-bicho capa-cavalo"
            src="/sitio-arte/cavalo.webp"
            alt=""
            draggable={false}
          />
          <Fence />
          <img
            className="capa-bicho capa-ovelha"
            src="/sitio-arte/ovelha.webp"
            alt=""
            draggable={false}
          />
          <img
            className="capa-bicho capa-galinha"
            src="/sitio-arte/galinha.webp"
            alt=""
            draggable={false}
          />
          <img
            className="capa-bicho capa-porco"
            src="/sitio-arte/porco.webp"
            alt=""
            draggable={false}
          />
        </div>

        <div className="capa-acoes">
          {loggedOut ? (
            <>
              <AccountPanel site="sitio" look="capa" onSignedIn={enter} />
              <button type="button" className="capa-sem-conta" onClick={enter} disabled={entering}>
                Jogar sem conta
              </button>
            </>
          ) : (
            <>
              <button type="button" className="capa-jogar" onClick={enter} disabled={entering}>
                Entrar na fazenda <ArrowRight size={22} strokeWidth={3} />
              </button>
              {cloudConfigured && ready && <AccountPanel site="sitio" look="capa" />}
            </>
          )}
        </div>
      </div>
      <div className="capa-brilho" aria-hidden="true" />
    </main>
  );
}

/** A luz de dentro do celeiro, que some devagar quando a fazenda aparece. */
export function DoorArrival() {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return <div className="capa-chegada" aria-hidden="true" onAnimationEnd={() => setGone(true)} />;
}

function Sky() {
  return (
    <div className="capa-ceu" aria-hidden="true">
      <div className="capa-sol" />
      <Cloud className="capa-nuvem capa-nuvem-1" />
      <Cloud className="capa-nuvem capa-nuvem-2" />
      <Cloud className="capa-nuvem capa-nuvem-3" />
      <svg className="capa-colinas" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path
          d="M0 150 C180 70 340 90 520 140 C700 190 860 60 1200 110 L1200 300 L0 300 Z"
          fill="#b5df7c"
        />
        <path
          d="M0 220 C220 150 420 170 640 205 C860 240 1000 160 1200 190 L1200 300 L0 300 Z"
          fill="#8fcb58"
        />
        <path
          d="M0 260 C300 225 600 245 900 255 C1020 259 1120 250 1200 240 L1200 300 L0 300 Z"
          fill="#74b944"
        />
      </svg>
    </div>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 200 90">
      <path
        d="M30 78 C8 78 4 52 26 48 C24 26 52 16 68 32 C78 8 120 6 128 34 C146 20 176 30 170 54 C194 56 192 78 170 78 Z"
        fill="#fff"
        stroke="#d6eefc"
        strokeWidth="3"
      />
    </svg>
  );
}

function Pinwheel() {
  return (
    <svg className="capa-catavento" viewBox="0 0 120 150" aria-hidden="true">
      <rect
        x="56"
        y="58"
        width="8"
        height="90"
        rx="4"
        fill="#8b5a2b"
        stroke="#5b3a1d"
        strokeWidth="2"
      />
      <g className="capa-catavento-gira">
        <path
          d="M60 60 L60 6 C84 6 92 30 60 60 Z"
          fill="#f2c230"
          stroke="#9a6a10"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M60 60 L114 60 C114 84 90 92 60 60 Z"
          fill="#3f8de0"
          stroke="#1d4f8a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M60 60 L60 114 C36 114 28 90 60 60 Z"
          fill="#4cbb47"
          stroke="#256b22"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M60 60 L6 60 C6 36 30 28 60 60 Z"
          fill="#e8483a"
          stroke="#8c1f16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="60" r="8" fill="#c98a45" stroke="#5b3a1d" strokeWidth="3" />
      </g>
    </svg>
  );
}

/** Celeiro de frente (viewBox 400 x 380). O vão da porta (x 143-257, y 219-348) é coberto pelas folhas em HTML. */
function Barn() {
  const planks = [];
  for (let x = 72; x < 340; x += 18) planks.push(<line key={x} x1={x} y1="30" x2={x} y2="360" />);
  return (
    <svg className="capa-celeiro-svg" viewBox="0 0 400 380">
      <defs>
        <linearGradient id="capa-parede" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8301f" />
          <stop offset=".45" stopColor="#d9442f" />
          <stop offset="1" stopColor="#a92a1d" />
        </linearGradient>
        <clipPath id="capa-fachada">
          <path d="M58 356 L58 158 L100 86 L200 40 L300 86 L342 158 L342 356 Z" />
        </clipPath>
        <radialGradient id="capa-lampiao" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3b0" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffd25a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="356" rx="186" ry="16" fill="#2f5a17" opacity=".28" />
      {/* lanterninha do telhado */}
      <rect
        x="181"
        y="14"
        width="38"
        height="34"
        rx="3"
        fill="#c4372a"
        stroke="#7d1c12"
        strokeWidth="3"
      />
      <rect
        x="191"
        y="22"
        width="18"
        height="18"
        rx="2"
        fill="#3a1d12"
        stroke="#fff"
        strokeWidth="3"
      />
      <path
        d="M174 18 L200 2 L226 18 Z"
        fill="#4b3a35"
        stroke="#33251f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M58 356 L58 158 L100 86 L200 40 L300 86 L342 158 L342 356 Z"
        fill="url(#capa-parede)"
      />
      <g clipPath="url(#capa-fachada)" stroke="#8f2117" strokeWidth="2.5" opacity=".38">
        {planks}
      </g>
      {/* telhado e acabamento branco */}
      <path
        d="M42 172 L92 80 L200 28 L308 80 L358 172"
        fill="none"
        stroke="#3e302b"
        strokeWidth="28"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M42 172 L92 80 L200 28 L308 80 L358 172"
        fill="none"
        stroke="#6d5850"
        strokeWidth="12"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M66 162 L106 94 L200 50 L294 94 L334 162"
        fill="none"
        stroke="#fff"
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M60 352 L60 166 M340 352 L340 166"
        stroke="#fff"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* janela do feno */}
      <rect x="186" y="72" width="28" height="10" rx="2" fill="#5a3a2a" />
      <rect
        x="168"
        y="92"
        width="64"
        height="58"
        rx="4"
        fill="#3a1d12"
        stroke="#fff"
        strokeWidth="7"
      />
      <path
        d="M172 146 L176 128 L184 136 L190 120 L198 134 L206 118 L214 132 L222 122 L228 146 Z"
        fill="#f2c14e"
        stroke="#b5832a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* janelas dos lados */}
      {[84, 276].map((x) => (
        <g key={x}>
          <rect
            x={x}
            y="220"
            width="40"
            height="40"
            rx="3"
            fill="#2d4462"
            stroke="#fff"
            strokeWidth="6"
          />
          <path d={`M${x + 20} 220 V260 M${x} 240 H${x + 40}`} stroke="#fff" strokeWidth="4" />
          <path
            d={`M${x + 6} 228 L${x + 14} 228`}
            stroke="#9fc3ea"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
      {/* moldura da porta */}
      <rect x="143" y="219" width="114" height="129" fill="#2a160d" />
      <rect x="138" y="214" width="124" height="142" fill="none" stroke="#fff" strokeWidth="10" />
      <rect x="128" y="203" width="144" height="13" rx="3" fill="#fff" />
      {/* lampião */}
      <circle cx="200" cy="186" r="24" fill="url(#capa-lampiao)" className="capa-lampiao" />
      <path d="M200 166 V174" stroke="#33251f" strokeWidth="3" />
      <rect
        x="192"
        y="174"
        width="16"
        height="20"
        rx="4"
        fill="#ffd864"
        stroke="#33251f"
        strokeWidth="3"
      />
      {/* alicerce e graminha */}
      <rect
        x="52"
        y="346"
        width="296"
        height="14"
        rx="4"
        fill="#8e9088"
        stroke="#64665f"
        strokeWidth="2"
      />
      <path
        d="M80 346 V360 M130 346 V360 M270 346 V360 M320 346 V360"
        stroke="#64665f"
        strokeWidth="2"
      />
      <path
        d="M50 362 l6 -14 l4 12 l5 -10 l3 12 M330 362 l5 -12 l4 10 l5 -14 l4 16"
        fill="none"
        stroke="#3f8a24"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DoorLeaf() {
  return (
    <svg viewBox="0 0 57 129" preserveAspectRatio="none">
      <rect x="0" y="0" width="57" height="129" fill="#c9362a" />
      <path d="M14 0 V129 M28 0 V129 M42 0 V129" stroke="#9c2419" strokeWidth="2" opacity=".55" />
      <rect x="3" y="3" width="51" height="123" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M3 64 H54" stroke="#fff" strokeWidth="5" />
      <path
        d="M5 6 L52 61 M52 6 L5 61 M5 67 L52 123 M52 67 L5 123"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Fence() {
  // Um vão (porteira aberta) bem na frente da porta do celeiro, com o caminho de terra.
  const posts = [10, 84, 158, 226, 356, 424, 498, 572];
  return (
    <svg className="capa-cerca" viewBox="0 0 600 120">
      <path d="M0 98 C150 88 450 88 600 98 L600 120 L0 120 Z" fill="#6cb43e" />
      <path
        d="M262 92 L338 92 L372 120 L228 120 Z"
        fill="#d8ad74"
        stroke="#b98a52"
        strokeWidth="2"
      />
      {[44, 74].map((y) => (
        <g key={y}>
          <rect
            x="-6"
            y={y}
            width="248"
            height="13"
            rx="5"
            fill="#c08850"
            stroke="#6b4423"
            strokeWidth="3"
          />
          <rect
            x="358"
            y={y}
            width="248"
            height="13"
            rx="5"
            fill="#c08850"
            stroke="#6b4423"
            strokeWidth="3"
          />
        </g>
      ))}
      {posts.map((x) => (
        <g key={x}>
          <path
            d={`M${x} 104 V30 Q${x + 9} 18 ${x + 18} 30 V104 Z`}
            fill="#a66a35"
            stroke="#6b4423"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d={`M${x + 5} 38 V96`} stroke="#c98d55" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <path
        d="M20 112 l5 -14 l4 11 l5 -9 M160 114 l4 -12 l5 10 l4 -13 M430 114 l4 -12 l5 10 l4 -12 M560 112 l5 -13 l4 11"
        fill="none"
        stroke="#3f8a24"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
