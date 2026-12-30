import type { CropId } from "./data";
import type { FarmObject, GameState } from "./logic";

/**
 * Efeitos do mapa em Phaser (/sitio-beta): compara o estado de antes com o de agora e diz o que
 * acabou de acontecer, para o desenho soltar partículas e animar a entrada das peças. Não mexe
 * em regra nenhuma do jogo.
 */
export type WorldFx =
  | { type: "arar"; id: string; col: number; row: number }
  | { type: "plantar"; id: string; col: number; row: number; crop: CropId }
  | { type: "regar"; id: string; col: number; row: number }
  | { type: "colher"; id: string; col: number; row: number; crop: CropId }
  | { type: "chegar"; id: string; col: number; row: number }
  | { type: "recolher"; id: string; col: number; row: number };

/** Mais que isso de uma vez quase sempre é troca de fazenda (vizinho), não jogada. */
export const MAX_FX = 24;

export function worldFx(prev: GameState | null, next: GameState): WorldFx[] {
  if (!prev || prev === next) return [];
  const before = new Map<string, FarmObject>(prev.objects.map((o) => [o.id, o]));
  // Fazenda trocada (visita ao vizinho, recomeço): nada de efeito.
  const kept = next.objects.filter((o) => before.has(o.id)).length;
  if (prev.objects.length > 4 && kept < prev.objects.length / 2) return [];
  const out: WorldFx[] = [];
  for (const o of next.objects) {
    const p = before.get(o.id);
    const at = { id: o.id, col: o.col, row: o.row };
    if (!p) {
      out.push(o.kind === "plot" ? { type: "arar", ...at } : { type: "chegar", ...at });
      continue;
    }
    if (o.kind === "plot") {
      if (p.crop && (!o.crop || o.plantedAt !== p.plantedAt))
        out.push({ type: "colher", ...at, crop: p.crop });
      if (o.crop && (o.crop !== p.crop || o.plantedAt !== p.plantedAt))
        out.push({ type: "plantar", ...at, crop: o.crop });
      else if (o.crop && o.watered && !p.watered) out.push({ type: "regar", ...at });
      continue;
    }
    if (o.col !== p.col || o.row !== p.row) out.push({ type: "chegar", ...at });
    else if (o.lastCollect !== p.lastCollect && o.lastCollect !== null)
      out.push({ type: "recolher", ...at });
  }
  return out.length > MAX_FX ? [] : out;
}

/** Cor das folhinhas e brilhos de cada colheita. */
export const CROP_FX_COLOR: Record<CropId, number> = {
  espinafre: 0x4caf50,
  trigo: 0xf2c94c,
  morango: 0xe5484d,
  milho: 0xf7d154,
  cenoura: 0xf2994a,
  tomate: 0xeb5757,
  abobora: 0xf2994a,
  girassol: 0xf7d154,
  melancia: 0x6fcf73,
  alface: 0x7bc96f,
  trevo_da_sorte: 0x3fa34d,
  margarida: 0xfff3b0,
  berinjela: 0x6b3fa0,
  pimenta: 0xd7263d,
  batata: 0xc8a165,
  cebola: 0xd9a066,
  rosa_vermelha: 0xe0245e,
  repolho: 0x8fd18a,
  tulipa: 0xff6f91,
  abacaxi: 0xf6c445,
  lirio: 0xf7f0fa,
  uva: 0x7b4fa6,
  orquidea: 0xd28be0,
};
