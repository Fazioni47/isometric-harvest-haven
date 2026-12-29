import { dentro, indice } from "./grid";
import { arestaEntre, arestaH, arestaV } from "./walls";
import type { ArestaId, Cena, ItemCatalogo, Rotacao } from "./types";

/** Tamanho ocupado na grade depois de girar. */
export function tamanhoGirado(item: ItemCatalogo, rot: Rotacao): [number, number] {
  return rot % 2 === 0 ? [item.largura, item.profundidade] : [item.profundidade, item.largura];
}

/** Células ocupadas por um item com canto (x, y) e rotação rot. */
export function areaOcupada(
  item: ItemCatalogo,
  x: number,
  y: number,
  rot: Rotacao,
): [number, number][] {
  const [w, d] = tamanhoGirado(item, rot);
  const out: [number, number][] = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]);
  return out;
}

/**
 * Arestas da face de trás. Rotação 0: trás para o norte (frente para o sul);
 * 1: trás para o leste; 2: trás para o sul; 3: trás para o oeste.
 */
export function arestasDeTras(item: ItemCatalogo, x: number, y: number, rot: Rotacao): ArestaId[] {
  const [w, d] = tamanhoGirado(item, rot);
  const out: ArestaId[] = [];
  if (rot === 0) for (let i = 0; i < w; i++) out.push(arestaH(x + i, y));
  if (rot === 2) for (let i = 0; i < w; i++) out.push(arestaH(x + i, y + d));
  if (rot === 1) for (let j = 0; j < d; j++) out.push(arestaV(x + w, y + j));
  if (rot === 3) for (let j = 0; j < d; j++) out.push(arestaV(x, y + j));
  return out;
}

/** Arestas internas da área (entre duas células do próprio item). Parede aí corta o móvel. */
export function arestasInternas(
  item: ItemCatalogo,
  x: number,
  y: number,
  rot: Rotacao,
): ArestaId[] {
  const [w, d] = tamanhoGirado(item, rot);
  const out: ArestaId[] = [];
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) {
      if (i + 1 < w) out.push(arestaEntre(x + i, y + j, x + i + 1, y + j));
      if (j + 1 < d) out.push(arestaEntre(x + i, y + j, x + i, y + j + 1));
    }
  return out;
}

export type Motivo = "fora" | "ocupado" | "parede_no_meio" | "precisa_parede";

export const TEXTO_MOTIVO: Record<Motivo, string> = {
  fora: "Fica fora do terreno.",
  ocupado: "Já tem outro objeto aí.",
  parede_no_meio: "Uma parede corta esse lugar.",
  precisa_parede: "Esse item precisa de parede encostada atrás.",
};

/** Pode colocar? `ignorarId` deixa um objeto que está sendo movido ou girado de fora da colisão. */
export function verificarLugar(
  cena: Cena,
  item: ItemCatalogo,
  x: number,
  y: number,
  rot: Rotacao,
  ignorarId: string | null = null,
): { ok: true } | { ok: false; motivo: Motivo } {
  const g = cena.grade;
  const paredes = new Set(cena.paredes);
  for (const [cx, cy] of areaOcupada(item, x, y, rot)) {
    if (!dentro(g, cx, cy)) return { ok: false, motivo: "fora" };
    const dono = g.celulas[indice(g, cx, cy)]!.ocupadaPorId;
    if (dono && dono !== ignorarId) return { ok: false, motivo: "ocupado" };
  }
  if (arestasInternas(item, x, y, rot).some((a) => paredes.has(a)))
    return { ok: false, motivo: "parede_no_meio" };
  if (item.exigeParede && !arestasDeTras(item, x, y, rot).every((a) => paredes.has(a)))
    return { ok: false, motivo: "precisa_parede" };
  return { ok: true };
}

/**
 * Melhor rotação para um item que exige parede: a primeira, a partir da atual,
 * em que ele cabe encostado. Se nenhuma cabe, devolve a atual.
 */
export function rotacaoQueEncosta(
  cena: Cena,
  item: ItemCatalogo,
  x: number,
  y: number,
  rot: Rotacao,
): Rotacao {
  if (!item.exigeParede) return rot;
  for (let k = 0; k < 4; k++) {
    const r = ((rot + k) % 4) as Rotacao;
    if (verificarLugar(cena, item, x, y, r).ok) return r;
  }
  return rot;
}
