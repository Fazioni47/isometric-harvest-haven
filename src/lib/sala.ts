// Salas para jogar o "Fazioni: Mercado e Assadão" com outras pessoas ao mesmo tempo (29/12/2026,
// pedido do Guilherme). Regras puras, testadas em src/test/sala.test.ts; a conexão ao vivo fica em
// src/components/sala/Sala.tsx e a ponte dentro do jogo em public/multi/sala-jogo.js (que repete
// diff e patch em JavaScript puro, porque o jogo é um HTML sozinho).

/** Letras que não se confundem (sem I, O, 0, 1) para o código falado ou digitado. */
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LEN = 4;

export function newCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < CODE_LEN; i++) s += LETRAS.charAt(Math.floor(rand() * LETRAS.length));
  return s;
}

/** Aceita o que a pessoa digitou ("abcd", " ab-cd ", o link inteiro) e devolve o código ou null. */
export function normalizeCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let s = String(raw).trim();
  const m = s.match(/[?&]sala=([^&#\s]+)/i);
  if (m?.[1]) s = decodeURIComponent(m[1]);
  s = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.length !== CODE_LEN) return null;
  for (const ch of s) if (!LETRAS.includes(ch)) return null;
  return s;
}

export const channelName = (code: string) => `fz-sala-${code}`;

/** Cores dos jogadores, na ordem em que entram. */
export const CORES = [
  "#f28a1a",
  "#2f7de1",
  "#1d9a4a",
  "#d63384",
  "#8e44ad",
  "#c0392b",
  "#16a2b8",
  "#7a5230",
];

export function pickColor(used: string[]): string {
  return CORES.find((c) => !used.includes(c)) ?? CORES[used.length % CORES.length] ?? "#f28a1a";
}

/** Nome curto a partir do e-mail da conta ("guilherme.fazioni@x" -> "Guilherme"). */
export function nameFromEmail(email: string | null | undefined): string {
  if (!email) return "";
  const first = (email.split("@")[0] ?? "").split(/[._\-+0-9]/).find(Boolean) ?? "";
  return first ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : "";
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 16);
}

// ---------- diff e patch de estado JSON
// Uma mudança é { p: caminho, v: valor novo } ou { p: caminho, x: 1 } para apagar a chave.
// Listas de tamanhos diferentes vão inteiras (é mais simples e o jogo usa listas curtas).
export type Path = (string | number)[];
export type Op = { p: Path; v?: unknown; x?: 1 };

type J = unknown;
const isObj = (v: J): v is Record<string, J> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function diff(
  a: J,
  b: J,
  path: Path = [],
  out: Op[] = [],
  skip?: (p: Path) => boolean,
): Op[] {
  if (skip && path.length && skip(path)) return out;
  if (a === b) return out;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    for (let i = 0; i < a.length; i++) diff(a[i], b[i], [...path, i], out, skip);
    return out;
  }
  if (isObj(a) && isObj(b)) {
    for (const k of Object.keys(a)) {
      if (b[k] === undefined && a[k] !== undefined) {
        if (!(skip && skip([...path, k]))) out.push({ p: [...path, k], x: 1 });
      } else diff(a[k], b[k], [...path, k], out, skip);
    }
    for (const k of Object.keys(b))
      if (a[k] === undefined && b[k] !== undefined) diff(undefined, b[k], [...path, k], out, skip);
    return out;
  }
  if (typeof a === "number" && typeof b === "number" && Number.isNaN(a) && Number.isNaN(b))
    return out;
  out.push({ p: path, v: b === undefined ? null : clone(b) });
  return out;
}

export function clone<T>(v: T): T {
  return v === undefined ? v : JSON.parse(JSON.stringify(v));
}

/** Aplica as mudanças em `root` (mudando o próprio objeto) e devolve a raiz nova (muda se o caminho for []). */
export function patch(root: J, ops: Op[]): J {
  for (const op of ops) {
    if (!op.p.length) {
      root = clone(op.v);
      continue;
    }
    let o = root as Record<string | number, J>;
    let ok = true;
    for (let i = 0; i < op.p.length - 1; i++) {
      const k = op.p[i] as string | number;
      if (o[k] === undefined || o[k] === null || typeof o[k] !== "object") {
        if (op.x) {
          ok = false;
          break;
        }
        o[k] = typeof op.p[i + 1] === "number" ? [] : {};
      }
      o = o[k] as Record<string | number, J>;
    }
    if (!ok) continue;
    const last = op.p[op.p.length - 1] as string | number;
    if (op.x) delete o[last];
    else o[last] = clone(op.v);
  }
  return root;
}
