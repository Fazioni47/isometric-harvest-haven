// Cópias de segurança automáticas dos saves, guardadas no próprio aparelho. Uma cópia é feita
// sempre que algo vai substituir o save (trazer o da conta, escolher num conflito, recomeçar a
// fazenda, um save que não deu para ler) e uma vez por dia. Ficam as 6 mais novas por jogo.
import { SAVE_KEYS, type GameId } from "./cloudSave";

export const MAX_BACKUPS = 6;

export type BackupReason =
  "diaria" | "antes-da-conta" | "conflito" | "recomecar" | "nao-abriu" | "antes-de-restaurar";

export interface Backup {
  /** Quando a cópia foi feita (ms). */
  at: number;
  reason: BackupReason;
  data: string;
}

const listKey = (game: GameId) => `copias:${game}`;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function listBackups(game: GameId): Backup[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = JSON.parse(s.getItem(listKey(game)) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (b): b is Backup =>
        !!b &&
        typeof b === "object" &&
        typeof (b as Backup).at === "number" &&
        typeof (b as Backup).data === "string" &&
        typeof (b as Backup).reason === "string",
    );
  } catch {
    return [];
  }
}

/**
 * Guarda uma cópia (a mais nova primeiro). Não repete um save igual ao da última cópia. Se o
 * aparelho estiver sem espaço, vai tirando as mais velhas até caber.
 */
export function addBackup(game: GameId, data: string | null, reason: BackupReason, now: number) {
  const s = storage();
  if (!s || !data) return false;
  const list = listBackups(game);
  if (list[0]?.data === data) return true;
  let next = [{ at: now, reason, data }, ...list].slice(0, MAX_BACKUPS);
  while (next.length > 0) {
    try {
      s.setItem(listKey(game), JSON.stringify(next));
      return true;
    } catch {
      next = next.slice(0, -1);
    }
  }
  return false;
}

/** Uma cópia por dia, feita ao abrir o jogo. */
export function dailyBackup(game: GameId, now: number) {
  const s = storage();
  if (!s) return;
  const data = s.getItem(SAVE_KEYS[game]);
  const last = listBackups(game).find((b) => b.reason === "diaria");
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);
  if (last && day(last.at) === day(now)) return;
  addBackup(game, data, "diaria", now);
}

/** Copia o save atual do aparelho antes de ele ser substituído. */
export function backupCurrent(game: GameId, reason: BackupReason, now: number) {
  const s = storage();
  if (!s) return;
  addBackup(game, s.getItem(SAVE_KEYS[game]), reason, now);
}

export const REASON_LABEL: Record<BackupReason, string> = {
  diaria: "Cópia do dia",
  "antes-da-conta": "Antes de trazer o da conta",
  conflito: "Antes de escolher o progresso",
  recomecar: "Antes de recomeçar",
  "nao-abriu": "Save que não abriu",
  "antes-de-restaurar": "Antes de restaurar",
};
