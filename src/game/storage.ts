import { CROPS, STRUCTURES, levelForXp, type CropId } from "./data";
import {
  SAVE_VERSION,
  createInitialState,
  emptyStats,
  type FarmObject,
  type GameState,
  type ObjKind,
} from "./logic";

const KEY = "sitio-pe-de-vento:save";

const num = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

function parseObject(raw: unknown): FarmObject | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const kind = o["kind"];
  if (typeof kind !== "string" || !(kind === "plot" || kind in STRUCTURES)) return null;
  const id = o["id"];
  if (typeof id !== "string") return null;
  const crop = o["crop"];
  const validCrop = typeof crop === "string" && crop in CROPS ? (crop as CropId) : null;
  const plantedAt = o["plantedAt"];
  const lastCollect = o["lastCollect"];
  return {
    id,
    kind: kind as ObjKind,
    col: num(o["col"], 0),
    row: num(o["row"], 0),
    flip: o["flip"] === true,
    crop: validCrop,
    plantedAt: validCrop && typeof plantedAt === "number" ? plantedAt : null,
    lastCollect: typeof lastCollect === "number" ? lastCollect : null,
  };
}

/** Lê um progresso salvo (ou uma cópia guardada). Devolve null se o texto não for uma fazenda válida. */
export function parseSave(text: string): GameState | null {
  const base = createInitialState();
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    if (!raw || typeof raw !== "object" || raw["version"] !== SAVE_VERSION) return null;
    const objects = Array.isArray(raw["objects"])
      ? raw["objects"].map(parseObject).filter((o): o is FarmObject => o !== null)
      : [];
    const stats = emptyStats();
    const rawStats = (raw["stats"] ?? {}) as Record<string, unknown>;
    stats.plowed = num(rawStats["plowed"], 0);
    stats.collected = num(rawStats["collected"], 0);
    const harvested = (rawStats["harvested"] ?? {}) as Record<string, unknown>;
    const bought = (rawStats["bought"] ?? {}) as Record<string, unknown>;
    for (const k of Object.keys(stats.harvested) as (keyof typeof stats.harvested)[]) {
      stats.harvested[k] = num(harvested[k], 0);
    }
    for (const k of Object.keys(stats.bought) as (keyof typeof stats.bought)[]) {
      stats.bought[k] = num(bought[k], 0);
    }
    const xp = Math.max(0, num(raw["xp"], 0));
    const claimed = Array.isArray(raw["claimed"])
      ? raw["claimed"].filter((c): c is string => typeof c === "string")
      : [];
    return {
      version: SAVE_VERSION,
      coins: Math.max(0, num(raw["coins"], base.coins)),
      cash: Math.max(0, num(raw["cash"], base.cash)),
      xp,
      level: levelForXp(xp),
      objects,
      nextId: Math.max(num(raw["nextId"], 1), objects.length + 1),
      stats,
      claimed,
      muted: raw["muted"] === true,
      tutorialDone: raw["tutorialDone"] === true,
    };
  } catch {
    return null;
  }
}

export function loadGame(): GameState {
  try {
    const text = window.localStorage.getItem(KEY);
    return (text ? parseSave(text) : null) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

/** Devolve false quando o navegador não deixa salvar (sem espaço ou armazenamento bloqueado). */
export function saveGame(state: GameState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const serializeSave = (state: GameState): string => JSON.stringify(state);

/** Entrega a cópia do progresso como arquivo (no celular, pela folha de compartilhar). */
export async function deliverBackup(state: GameState): Promise<void> {
  const name = `sitio-pe-de-vento-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([serializeSave(state)], { type: "application/json" });
  const file = new File([blob], name, { type: blob.type });
  if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function clearGame(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignorado
  }
}
