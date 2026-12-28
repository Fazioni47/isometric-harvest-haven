import { cloud } from "@/lib/cloud";
import { addBackup } from "./saveBackups";

export type GameId = "sitio" | "fazioni";

/** Where each game keeps its save on the device. */
export const SAVE_KEYS: Record<GameId, string> = {
  sitio: "sitio-pe-de-vento:save",
  fazioni: "fazioni-mercado-assadao-v1",
};

export type SyncPlan = "none" | "same" | "pull" | "push" | "conflict";

/**
 * Decide what to do with a game's save when a logged-in player opens it.
 * `base` is the save as it was at the last sync on this device for this player.
 */
export function planSync(
  local: string | null,
  base: string | null,
  remote: string | null,
): SyncPlan {
  if (remote === null) return local === null ? "none" : "push";
  if (local === null) return "pull";
  if (local === remote) return "same";
  if (local === base) return "pull";
  if (remote === base) return "push";
  return "conflict";
}

/** Cópia de segurança do save do aparelho antes de ele ser trocado pelo da conta. */
function backupBeforeReplace(game: GameId, local: string) {
  addBackup(game, local, "antes-da-conta", Date.now());
}

const baseKey = (userId: string, game: GameId) => `cloud-sync:${userId}:${game}`;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // device storage full or blocked: the cloud copy still holds the save
  }
}

export const readLocal = (game: GameId) => read(SAVE_KEYS[game]);

export async function fetchRemote(game: GameId): Promise<string | null> {
  const sb = cloud();
  if (!sb) return null;
  const { data, error } = await sb.from("game_saves").select("data").eq("game", game).maybeSingle();
  if (error) throw error;
  return (data?.data as string | undefined) ?? null;
}

export async function pushRemote(userId: string, game: GameId, save: string): Promise<void> {
  const sb = cloud();
  if (!sb) return;
  const { error } = await sb
    .from("game_saves")
    .upsert({ user_id: userId, game, data: save, updated_at: new Date().toISOString() });
  if (error) throw error;
  write(baseKey(userId, game), save);
}

/** Put the account's save on this device (it becomes what the game loads). */
export function applyRemote(userId: string, game: GameId, save: string): void {
  const local = read(SAVE_KEYS[game]);
  if (local !== null && local !== save) backupBeforeReplace(game, local);
  write(SAVE_KEYS[game], save);
  write(baseKey(userId, game), save);
}

export const readBase = (userId: string, game: GameId) => read(baseKey(userId, game));

/** Push the device's save when it changed since the last sync. */
export async function syncUp(userId: string, game: GameId): Promise<void> {
  const local = readLocal(game);
  if (local === null || local === readBase(userId, game)) return;
  await pushRemote(userId, game, local);
}

/** On sign-out: save what is left to the account, then clear the games from this device. */
export async function flushAndClear(userId: string): Promise<void> {
  for (const game of Object.keys(SAVE_KEYS) as GameId[]) {
    try {
      await syncUp(userId, game);
    } catch {
      // Not saved to the account (no connection): keep it on the device so nothing is lost.
      continue;
    }
    write(SAVE_KEYS[game], null);
    write(baseKey(userId, game), null);
  }
}
