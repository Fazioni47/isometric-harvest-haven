import { cloud } from "@/lib/cloud";

// The master (admin) account is listed in the table public.admin_users, keyed by the
// account id. The database functions is_admin() and admin_players() check that list on
// the server, so a player who is not in it gets nothing back, whatever the browser sends.

/** One row from admin_players(): a player and, when there is one, one of their saves. */
export type PlayerRow = {
  user_id: string;
  email: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  game: string | null;
  level: number | null;
  money: number | null;
  fama: number | null;
  day: number | null;
  saved_at: string | null;
};

export type GameProgress = {
  level: number | null;
  money: number | null;
  fama: number | null;
  day: number | null;
  savedAt: string | null;
};

export type Player = {
  id: string;
  email: string;
  createdAt: string | null;
  lastSeen: string | null;
  fazioni: GameProgress | null;
  sitio: GameProgress | null;
};

type RpcResult = { data: unknown; error: { message?: string; code?: string } | null };

async function rpc(fn: string): Promise<RpcResult | null> {
  const sb = cloud();
  if (!sb) return null;
  // The new functions are not in the generated database types yet, so call them by name.
  const call = sb.rpc.bind(sb) as unknown as (name: string) => PromiseLike<RpcResult>;
  return call(fn);
}

/** True only when the database says the signed-in account is the master account. */
export async function isAdmin(): Promise<boolean> {
  const res = await rpc("is_admin");
  return res?.error == null && res?.data === true;
}

export type PlayersResult =
  { ok: true; players: Player[] } | { ok: false; reason: "forbidden" | "error" };

export async function fetchPlayers(): Promise<PlayersResult> {
  const res = await rpc("admin_players");
  if (!res) return { ok: false, reason: "error" };
  if (res.error) {
    const forbidden = res.error.code === "42501" || /forbidden/i.test(res.error.message ?? "");
    return { ok: false, reason: forbidden ? "forbidden" : "error" };
  }
  return {
    ok: true,
    players: groupPlayers(Array.isArray(res.data) ? (res.data as PlayerRow[]) : []),
  };
}

const toNum = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const latest = (...dates: (string | null | undefined)[]): string | null => {
  let best: string | null = null;
  for (const d of dates) if (d && (!best || Date.parse(d) > Date.parse(best))) best = d;
  return best;
};

/** One entry per account, with each game's progress, most recently seen first. */
export function groupPlayers(rows: PlayerRow[]): Player[] {
  const byId = new Map<string, Player>();
  for (const r of rows) {
    let p = byId.get(r.user_id);
    if (!p) {
      p = {
        id: r.user_id,
        email: r.email ?? "(sem e-mail)",
        createdAt: r.created_at,
        lastSeen: r.last_sign_in_at,
        fazioni: null,
        sitio: null,
      };
      byId.set(r.user_id, p);
    }
    p.lastSeen = latest(p.lastSeen, r.last_sign_in_at, r.saved_at);
    if (r.game === "fazioni" || r.game === "sitio") {
      p[r.game] = {
        level: toNum(r.level),
        money: toNum(r.money),
        fama: toNum(r.fama),
        day: toNum(r.day),
        savedAt: r.saved_at,
      };
    }
  }
  return [...byId.values()].sort(
    (a, b) => (b.lastSeen ? Date.parse(b.lastSeen) : 0) - (a.lastSeen ? Date.parse(a.lastSeen) : 0),
  );
}
