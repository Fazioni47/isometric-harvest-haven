// Histórico de estados para desfazer: cada mudança guarda a cena anterior inteira.
// A cena é pequena (20 x 20), então copiar é barato e simples de acertar.
export interface Historico<T> {
  passado: T[];
  atual: T;
}

export const LIMITE_HISTORICO = 100;

export function iniciar<T>(atual: T): Historico<T> {
  return { passado: [], atual };
}

export function registrar<T>(h: Historico<T>, nova: T): Historico<T> {
  if (nova === h.atual) return h;
  const passado = [...h.passado, h.atual];
  if (passado.length > LIMITE_HISTORICO) passado.shift();
  return { passado, atual: nova };
}

export function desfazer<T>(h: Historico<T>): Historico<T> {
  if (!h.passado.length) return h;
  const passado = h.passado.slice(0, -1);
  return { passado, atual: h.passado[h.passado.length - 1]! };
}

export const podeDesfazer = <T>(h: Historico<T>) => h.passado.length > 0;
