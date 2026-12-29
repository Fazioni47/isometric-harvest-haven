// Tipos do construtor de supermercado (protótipo de 29/12/2026).
// Tudo aqui é lógica pura: a cena 3D e a interface só leem e despacham ações.

/** Zonas que a detecção de cômodos atribui às células. */
export type Zona = "externo" | "salao" | "camara_fria";

/** Uma célula da grade de 1 x 1. */
export interface Celula {
  piso: string;
  zona: Zona;
  /** Id do objeto que ocupa a célula, ou null. */
  ocupadaPorId: string | null;
}

export interface Grade {
  largura: number;
  altura: number;
  /** Células em ordem de linha: índice = y * largura + x. */
  celulas: Celula[];
}

/** Rotação em passos de 90°: 0 = frente para o sul (fundo encostado no norte). */
export type Rotacao = 0 | 1 | 2 | 3;

/** Item do catálogo (catalog.json). Tamanho em células com rotação 0. */
export interface ItemCatalogo {
  id: string;
  nome: string;
  largura: number;
  profundidade: number;
  /** Altura em metros, só para desenhar. */
  alturaM: number;
  cor: string;
  /** Exige parede encostada em toda a face de trás. */
  exigeParede: boolean;
}

/** Um objeto posto na grade. x, y é o canto de cima à esquerda da área ocupada. */
export interface Objeto {
  id: string;
  itemId: string;
  x: number;
  y: number;
  rot: Rotacao;
}

/**
 * Parede numa aresta entre células.
 * "h:x,y" é a aresta de cima da célula (x, y): a linha horizontal de (x, y) a (x+1, y).
 * "v:x,y" é a aresta da esquerda da célula (x, y): a linha vertical de (x, y) a (x, y+1).
 */
export type ArestaId = string;

export interface Cena {
  grade: Grade;
  paredes: ArestaId[];
  objetos: Objeto[];
  proximoId: number;
}
