import type { Celula, Grade } from "./types";

export const TAMANHO_PADRAO = 20;

export function criarGrade(
  largura = TAMANHO_PADRAO,
  altura = TAMANHO_PADRAO,
  piso = "ceramica",
): Grade {
  const celulas: Celula[] = [];
  for (let i = 0; i < largura * altura; i++)
    celulas.push({ piso, zona: "externo", ocupadaPorId: null });
  return { largura, altura, celulas };
}

export const dentro = (g: Grade, x: number, y: number) =>
  x >= 0 && y >= 0 && x < g.largura && y < g.altura;

export const indice = (g: Grade, x: number, y: number) => y * g.largura + x;

export function celula(g: Grade, x: number, y: number): Celula | null {
  return dentro(g, x, y) ? g.celulas[indice(g, x, y)]! : null;
}

/** Cópia da grade com outra lista de células (a grade nunca é alterada no lugar). */
export function comCelulas(g: Grade, celulas: Celula[]): Grade {
  return { ...g, celulas };
}
