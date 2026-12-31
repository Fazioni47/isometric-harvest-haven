import { parseGuide } from "./guide";
import { parseCrossBook, parseCrossSlot } from "./cross";
import { parseLooks } from "./specials";
import { COUNT_KEYS, GOODS, HOPPER_SIZE, emptyExtras, type Extras, type GoodId } from "./fx";
import { addBackup, backupCurrent } from "@/lib/saveBackups";
import {
  CROPS,
  SHELTERS,
  GRID_SIZE,
  LEGACY_SIZE,
  START_SIZE,
  LEGACY_KIND,
  FUEL_MAX,
  XP_CURVE,
  convertLegacyXp,
  fuelMax,
  HELPS_MAX,
  NEIGHBOR_FARM,
  NEIGHBORS,
  STRUCTURES,
  VISIBLE_ORDERS,
  FISH_ORDER,
  RESET_ERA,
  levelForXp,
  type CropId,
  type FishId,
  type StructureId,
} from "./data";
import {
  SAVE_VERSION,
  createInitialState,
  emptyStats,
  fillOrders,
  newGame,
  sizeOf,
  fitGrownObjects,
  type FarmObject,
  type GameState,
  type ObjKind,
  type Order,
  type OrderItem,
} from "./logic";

const KEY = "sitio-pe-de-vento:save";

const num = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

function parseWitherFrom(raw: unknown, planted: number): FarmObject["witherFrom"] | undefined {
  const w = raw as Record<string, unknown> | null | undefined;
  if (!w || w["planted"] !== planted || typeof w["at"] !== "number" || !Number.isFinite(w["at"]))
    return undefined;
  return { at: w["at"], planted };
}

function parseProtect(raw: unknown): GameState["protect"] {
  const p = raw as Record<string, unknown> | null | undefined;
  if (!p || typeof p["from"] !== "number" || typeof p["until"] !== "number") return undefined;
  if (!Number.isFinite(p["from"]) || !Number.isFinite(p["until"]) || p["until"] < p["from"])
    return undefined;
  return { from: p["from"], until: p["until"] };
}

function parseObject(raw: unknown): FarmObject | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const rawKind = o["kind"];
  if (typeof rawKind !== "string" || !(rawKind === "plot" || rawKind in STRUCTURES)) return null;
  // Itens do visual antigo viram o equivalente com arte nova (nada some do sítio).
  const kind = LEGACY_KIND[rawKind as StructureId] ?? rawKind;
  const shelter = kind === "plot" ? undefined : SHELTERS[kind as StructureId];
  const housed = Array.isArray(o["housed"])
    ? o["housed"]
        .filter(
          (k): k is StructureId =>
            typeof k === "string" && !!shelter?.accepts.includes(k as StructureId),
        )
        .slice(0, shelter?.slots ?? 0)
    : [];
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
    watered: !!validCrop && o["watered"] === true,
    ...(shelter && housed.length ? { housed } : {}),
    ...(typeof o["up"] === "number" && o["up"] > 0 ? { up: Math.min(9, Math.floor(o["up"])) } : {}),
    ...(typeof o["obra"] === "number" && Number.isFinite(o["obra"]) ? { obra: o["obra"] } : {}),
    ...(validCrop && typeof plantedAt === "number" && parseWitherFrom(o["witherFrom"], plantedAt)
      ? { witherFrom: parseWitherFrom(o["witherFrom"], plantedAt)! }
      : {}),
    ...(kind === "estufa" && parseCrossSlot(o["cross"])
      ? { cross: parseCrossSlot(o["cross"])! }
      : {}),
  };
}

const count = (v: unknown, fallback = 0) => Math.max(0, Math.floor(num(v, fallback)));

function parseOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o["items"])) return null;
  const items = o["items"].flatMap((r: unknown): OrderItem[] => {
    const i = (r ?? {}) as Record<string, unknown>;
    const crop = i["crop"];
    if (typeof crop !== "string" || !(crop in CROPS)) return [];
    const need = Math.max(1, count(i["need"], 1));
    return [{ crop: crop as CropId, need, have: Math.min(need, count(i["have"])) }];
  });
  if (items.length === 0) return null;
  const goods = Array.isArray(o["goods"])
    ? o["goods"].flatMap((r: unknown) => {
        const g = (r ?? {}) as Record<string, unknown>;
        const good = g["good"];
        if (typeof good !== "string" || !(good in GOODS)) return [];
        return [{ good: good as GoodId, need: Math.max(1, count(g["need"], 1)) }];
      })
    : [];
  return {
    id: count(o["id"]),
    neighbor: count(o["neighbor"]) % NEIGHBORS.length,
    items,
    ...(goods.length ? { goods } : {}),
    coins: count(o["coins"]),
    xp: count(o["xp"]),
    cash: count(o["cash"]),
  };
}

/**
 * Tamanho do terreno. Fazendas de antes das expansões tinham 12x12 e continuam assim; nunca fica
 * menor do que o necessário para caber tudo o que já está construído.
 */
function parseSize(raw: unknown, objects: FarmObject[]): number {
  let size = typeof raw === "number" && Number.isFinite(raw) ? Math.floor(raw) : LEGACY_SIZE;
  for (const o of objects) {
    const { w, h } = sizeOf(o.kind);
    size = Math.max(size, o.col + w, o.row + h);
  }
  return Math.min(GRID_SIZE, Math.max(START_SIZE, size));
}

/** Visitas ao Zé e aos amigos. Fazendas de antes do vizinho chegam com as 5 ajudas prontas. */
function parseNeighbor(raw: unknown): GameState["neighbor"] {
  const n = (raw ?? {}) as Record<string, unknown>;
  const ids = new Set(NEIGHBOR_FARM.map((p) => p.id));
  return {
    helps: Math.min(HELPS_MAX, count(n["helps"], HELPS_MAX)),
    helpsAt: num(n["helpsAt"], Date.now()),
    helpedIds: Array.isArray(n["helpedIds"])
      ? n["helpedIds"].filter(
          // Ajuda num amigo vem como "amigo:item" (friendHelpKey).
          (id): id is string => typeof id === "string" && (ids.has(id) || id.includes(":")),
        )
      : [],
  };
}

/** Despensa, moinho, silo, corvos e freguês das funções novas dos itens. */
function parseExtras(raw: unknown, objects: FarmObject[]): Extras {
  const e = (raw ?? {}) as Record<string, unknown>;
  const base = emptyExtras(num(e["crowAt"], Date.now()));
  const pantry = (e["pantry"] ?? {}) as Record<string, unknown>;
  for (const g of Object.keys(base.pantry) as GoodId[]) base.pantry[g] = count(pantry[g]);
  const silo = (e["silo"] ?? {}) as Record<string, unknown>;
  base.silo = { trigo: count(silo["trigo"]), milho: count(silo["milho"]) };
  base.hopper = Math.min(HOPPER_SIZE, count(e["hopper"]));
  const plots = new Set(objects.filter((o) => o.kind === "plot").map((o) => o.id));
  base.crows = Array.isArray(e["crows"])
    ? e["crows"].filter((id): id is string => typeof id === "string" && plots.has(id))
    : [];
  const c = e["customer"] as Record<string, unknown> | null | undefined;
  if (c && typeof c["crop"] === "string" && c["crop"] in CROPS) {
    const need = Math.max(1, count(c["need"], 3));
    base.customer = { crop: c["crop"] as CropId, need, have: Math.min(need, count(c["have"])) };
  }
  base.medals = count(e["medals"]);
  const counts = (e["counts"] ?? {}) as Record<string, unknown>;
  for (const k of COUNT_KEYS) if (counts[k] !== undefined) base.counts[k] = count(counts[k]);
  const trophies = (e["trophies"] ?? {}) as Record<string, unknown>;
  for (const [id, tier] of Object.entries(trophies))
    if (typeof tier === "number") base.trophies[id] = Math.min(3, count(tier));
  return base;
}

/** Lê um progresso salvo (ou uma cópia guardada). Devolve null se o texto não for uma fazenda válida. */
export function parseSave(text: string): GameState | null {
  const base = createInitialState();
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    if (!raw || typeof raw !== "object" || raw["version"] !== SAVE_VERSION) return null;
    const parsed = Array.isArray(raw["objects"])
      ? raw["objects"].map(parseObject).filter((o): o is FarmObject => o !== null)
      : [];
    // Uma vez só: as cercas rústicas soltas saem do terreno (a borda já tem cerca) e o preço
    // delas volta inteiro em moedas.
    const cleared = raw["fencesCleared"] === true;
    const loose = cleared ? [] : parsed.filter((o) => o.kind === "cerca");
    const kept = cleared ? parsed : parsed.filter((o) => o.kind !== "cerca");
    // Celeiro e Casa agora ocupam 3x3: cabem no terreno salvo sem aumentá-lo, e o que estava
    // embaixo deles muda para o lugar livre mais perto.
    const savedSize =
      typeof raw["size"] === "number" && Number.isFinite(raw["size"])
        ? Math.min(GRID_SIZE, Math.max(START_SIZE, Math.floor(raw["size"])))
        : LEGACY_SIZE;
    const objects = fitGrownObjects(kept, savedSize);
    // Baú: só itens da loja (canteiro não se guarda), sem repetir id de algo que está no terreno.
    const onMap = new Set(objects.map((o) => o.id));
    const stored = Array.isArray(raw["stored"])
      ? raw["stored"]
          .map(parseObject)
          .filter((o): o is FarmObject => o !== null && o.kind !== "plot" && !onMap.has(o.id))
      : [];
    const fenceRefund = loose.length * STRUCTURES.cerca.cost;
    const stats = emptyStats();
    const rawStats = (raw["stats"] ?? {}) as Record<string, unknown>;
    stats.plowed = num(rawStats["plowed"], 0);
    stats.collected = num(rawStats["collected"], 0);
    stats.golden = count(rawStats["golden"]);
    stats.bestCombo = count(rawStats["bestCombo"]);
    stats.orders = count(rawStats["orders"]);
    stats.watered = count(rawStats["watered"]);
    stats.helped = count(rawStats["helped"]);
    const harvested = (rawStats["harvested"] ?? {}) as Record<string, unknown>;
    const bought = (rawStats["bought"] ?? {}) as Record<string, unknown>;
    for (const k of Object.keys(stats.harvested) as (keyof typeof stats.harvested)[]) {
      stats.harvested[k] = num(harvested[k], 0);
    }
    for (const k of Object.keys(stats.bought) as (keyof typeof stats.bought)[]) {
      stats.bought[k] = num(bought[k], 0);
    }
    const rawXp = Math.max(0, num(raw["xp"], 0));
    // XP contado na curva antiga é convertido para a nova sem mudar o nível de ninguém.
    const xp = raw["xpCurve"] === XP_CURVE ? rawXp : convertLegacyXp(rawXp);
    const claimed = Array.isArray(raw["claimed"])
      ? raw["claimed"].filter((c): c is string => typeof c === "string")
      : [];
    // Fazendas salvas antes dos pedidos chegam sem estes campos e recebem um mural novo.
    const orders = Array.isArray(raw["orders"])
      ? raw["orders"]
          .map(parseOrder)
          .filter((o): o is Order => o !== null)
          .slice(0, VISIBLE_ORDERS + 1)
      : [];
    const dailyLast = raw["dailyLast"];
    return fillOrders({
      version: SAVE_VERSION,
      coins: Math.max(0, num(raw["coins"], base.coins)) + fenceRefund,
      cash: Math.max(0, num(raw["cash"], base.cash)),
      xp,
      level: levelForXp(xp),
      objects,
      nextId: Math.max(num(raw["nextId"], 1), objects.length + stored.length + 1),
      stats,
      claimed,
      muted: raw["muted"] === true,
      tutorialDone: raw["tutorialDone"] === true,
      guide: parseGuide(raw["guide"]),
      combo: count(raw["combo"]),
      comboAt: count(raw["comboAt"]),
      orders,
      nextOrder: Math.max(count(raw["nextOrder"], 1), 1, ...orders.map((o) => o.id + 1)),
      dailyLast:
        typeof dailyLast === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dailyLast) ? dailyLast : null,
      dailyCount: count(raw["dailyCount"]),
      // Fazendas de antes das plantas murcharem começam a contar só a partir de agora.
      witherSince: typeof raw["witherSince"] === "number" ? raw["witherSince"] : Date.now(),
      // Fazendas de antes das máquinas começam com o tanque cheio.
      fuel: Math.min(fuelMax(levelForXp(xp)), count(raw["fuel"], FUEL_MAX)),
      fuelAt: num(raw["fuelAt"], Date.now()),
      neighbor: parseNeighbor(raw["neighbor"]),
      size: parseSize(raw["size"], objects),
      xpCurve: XP_CURVE,
      fencesCleared: true,
      looks: parseLooks(raw["looks"]),
      ...(raw["extras"] ? { extras: parseExtras(raw["extras"], objects) } : {}),
      ...(raw["cross"] ? { cross: parseCrossBook(raw["cross"]) } : {}),
      ...(stored.length ? { stored } : {}),
      ...(parseProtect(raw["protect"]) ? { protect: parseProtect(raw["protect"])! } : {}),
      ...(parseFishBook(raw["fishBook"]) ? { fishBook: parseFishBook(raw["fishBook"])! } : {}),
      ...(typeof raw["era"] === "number" && raw["era"] > 0 ? { era: Math.floor(raw["era"]) } : {}),
    });
  } catch {
    return null;
  }
}

/** Álbum da pescaria: só peixes conhecidos, com contagem inteira positiva. */
function parseFishBook(v: unknown): Partial<Record<FishId, number>> | null {
  if (!v || typeof v !== "object") return null;
  const out: Partial<Record<FishId, number>> = {};
  for (const id of FISH_ORDER) {
    const n = (v as Record<string, unknown>)[id];
    if (typeof n === "number" && n >= 1) out[id] = Math.floor(n);
  }
  return Object.keys(out).length ? out : null;
}

export function loadGame(): GameState {
  try {
    const text = window.localStorage.getItem(KEY);
    const loaded = text ? parseSave(text) : null;
    // Um save que não deu para ler nunca é apagado: vira uma cópia de segurança antes de a
    // fazenda nova ocupar o lugar dele.
    if (text && !loaded) addBackup("sitio", text, "nao-abriu", Date.now());
    // Zerar todos os sítios (RESET_ERA, desligado com 0): a fazenda de antes vira cópia de segurança.
    if (text && loaded && RESET_ERA > 0 && loaded.era !== RESET_ERA) {
      addBackup("sitio", text, "recomecar", Date.now());
      return newGame(Date.now());
    }
    return loaded ?? newGame(Date.now());
  } catch {
    return newGame(Date.now());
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
  backupCurrent("sitio", "recomecar", Date.now());
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignorado
  }
}
