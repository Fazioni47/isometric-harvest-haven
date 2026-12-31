import type { ReactNode } from "react";
import type { ShopTab } from "./ShopDialog";

/** Contorno escuro de todos os ícones das abas, no tom da madeira da loja. */
const LINE = "#3b2610";

/** Desenhos pequenos das abas da loja, todos no mesmo traço (viewBox 20x20). */
const ART: Record<ShopTab, ReactNode> = {
  sementes: (
    <>
      <path d="M3 17c1.5-2.6 4-3.8 7-3.8s5.5 1.2 7 3.8z" fill="#9a6232" />
      <path d="M10 14V8.5" stroke={LINE} strokeWidth={3.2} />
      <path d="M10 14V8.5" stroke="#5aa832" strokeWidth={1.4} />
      <path d="M10 9.5C6.5 10 4 8 3.5 4.3c3.6-.4 6 1.6 6.5 5.2z" fill="#8fd457" />
      <path d="M10 8.5c.4-3.2 2.9-5.2 6.5-4.8-.4 3.4-2.9 5-6.5 4.8z" fill="#5aa832" />
    </>
  ),
  arvores: (
    <>
      <rect x="8.4" y="11" width="3.2" height="7" rx="1" fill="#9a6232" />
      <path
        d="M10 2.5c2.6 0 4.5 1.8 4.6 4 1.6.6 2.6 2 2.4 3.7-.2 2-2 3.3-4 3.2H7c-2 .1-3.8-1.2-4-3.2-.2-1.7.8-3.1 2.4-3.7.1-2.2 2-4 4.6-4z"
        fill="#5aa832"
      />
      <circle cx="7.6" cy="7.2" r="1.4" fill="#8fd457" stroke="none" />
    </>
  ),
  animais: (
    <>
      <path d="M4.3 7.2 3.6 2.8l4 1.9zM15.7 7.2l.7-4.4-4 1.9z" fill="#ef8fa8" />
      <circle cx="10" cy="11" r="6.8" fill="#f7b3c2" />
      <ellipse cx="10" cy="13" rx="3.2" ry="2.3" fill="#ef8fa8" />
      <g fill={LINE} stroke="none">
        <circle cx="7" cy="9.3" r="1" />
        <circle cx="13" cy="9.3" r="1" />
        <ellipse cx="8.9" cy="13" rx=".6" ry=".9" />
        <ellipse cx="11.1" cy="13" rx=".6" ry=".9" />
      </g>
    </>
  ),
  construcoes: (
    <>
      <path d="M3 9.2 10 3.5l7 5.7v8.3H3z" fill="#d9453a" />
      <rect x="6.8" y="11.3" width="6.4" height="6.2" fill="#fff3dc" />
      <path d="m6.8 11.3 6.4 6.2m0-6.2-6.4 6.2" strokeWidth={1} />
      <rect x="8.7" y="6.6" width="2.6" height="2.4" fill="#fff3dc" />
    </>
  ),
  decoracoes: (
    <>
      <path d="M10 11V7.5" stroke="#5aa832" strokeWidth={1.6} />
      <path d="M6 12.6h8l-1.2 5.4H7.2z" fill="#c9672e" />
      <rect x="5" y="10.8" width="10" height="2.2" rx=".7" fill="#e88a4a" />
      <g fill="#ff8fb1">
        <circle cx="10" cy="3.4" r="1.9" />
        <circle cx="12.3" cy="5.6" r="1.9" />
        <circle cx="10" cy="7.8" r="1.9" />
        <circle cx="7.7" cy="5.6" r="1.9" />
      </g>
      <circle cx="10" cy="5.6" r="1.4" fill="#ffd23f" />
    </>
  ),
  veiculos: (
    <>
      <rect x="14.4" y="5" width="1.5" height="4.5" fill="#8c8c8c" />
      <path d="M2.8 13.6V9.5h4.6V4.8h5.2l1.5 4.7h3.1v4.1z" fill="#d9453a" />
      <path d="M9 6.3h2.6l1 3.2H9z" fill="#bfe6ff" strokeWidth={1} />
      <circle cx="6.8" cy="14.2" r="3.6" fill={LINE} />
      <circle cx="6.8" cy="14.2" r="1.3" fill="#ffd23f" stroke="none" />
      <circle cx="15" cy="15.4" r="2.3" fill={LINE} />
      <circle cx="15" cy="15.4" r=".8" fill="#ffd23f" stroke="none" />
    </>
  ),
  expansoes: (
    <>
      <path d="M2 11v2l8 4.5 8-4.5v-2l-8 4.5z" fill="#9a6232" />
      <path d="m10 6.5 8 4.5-8 4.5L2 11z" fill="#7cc242" />
      <circle cx="15" cy="5" r="3.5" fill="#ffd23f" />
      <path d="M15 3.3v3.4M13.3 5h3.4" strokeWidth={1.5} />
    </>
  ),
  ajudas: (
    <>
      <path d="M10 2.3 16.5 5v4.8c0 4-2.8 6.6-6.5 8-3.7-1.4-6.5-4-6.5-8V5z" fill="#46a83a" />
      <path d="M10 3.6v12.8c-2.9-1.3-5.2-3.5-5.2-6.6V5.8z" fill="#6cc24a" stroke="none" />
      <path d="m6.9 10 2.2 2.3 4.2-4.5" stroke="#fff" strokeWidth={2.2} />
    </>
  ),
  especiais: (
    <>
      <path
        d="M9.5 3.5 11.4 8.3l5.2.4-4 3.3 1.3 5.1-4.4-2.8-4.4 2.8 1.3-5.1-4-3.3 5.2-.4z"
        fill="#ffd23f"
      />
      <path
        d="m16 1.8.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"
        fill="#fff6b0"
        strokeWidth={1}
      />
    </>
  ),
};

/** Ícone da aba da loja, no mesmo tamanho para todas. */
export function ShopTabIcon({ tab }: { tab: ShopTab }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-[15px] shrink-0 sm:size-5"
      fill="none"
      stroke={LINE}
      strokeWidth={1.4}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {ART[tab]}
    </svg>
  );
}
