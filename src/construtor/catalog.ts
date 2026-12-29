import dados from "./catalog.json";
import type { ItemCatalogo } from "./types";

export const CATALOGO: ItemCatalogo[] = dados.itens;

export function itemDoCatalogo(id: string): ItemCatalogo {
  const item = CATALOGO.find((i) => i.id === id);
  if (!item) throw new Error(`Item fora do catálogo: ${id}`);
  return item;
}
