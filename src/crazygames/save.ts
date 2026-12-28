import type { CrazySdk } from "./sdk";

/** O que vai para a conta do CrazyGames: a fazenda, o tipo de mapa e o idioma. */
export const SYNCED_KEYS = ["sitio-pe-de-vento:save", "sitio-mapa", "sitio-idioma"];

type Data = CrazySdk["data"];

/**
 * Traz para o aparelho o que está salvo na conta (o SDK já guarda no aparelho quando o jogador
 * não entrou na conta) e, dali em diante, cada gravação do jogo vai também para o SDK.
 */
export function syncSave(data: Data, storage: Storage = window.localStorage): void {
  for (const key of SYNCED_KEYS) {
    let value: string | null = null;
    try {
      value = data.getItem(key);
    } catch {
      value = null;
    }
    if (value !== null) storage.setItem(key, value);
    else {
      // Primeira vez no portal com uma fazenda já salva no aparelho: manda para a conta.
      const local = storage.getItem(key);
      if (local !== null) safe(() => data.setItem(key, local));
    }
  }
  const proto = Object.getPrototypeOf(storage) as Storage;
  const set = proto.setItem;
  const remove = proto.removeItem;
  proto.setItem = function (this: Storage, key: string, value: string) {
    set.call(this, key, value);
    if (this === storage && SYNCED_KEYS.includes(key)) safe(() => data.setItem(key, value));
  };
  proto.removeItem = function (this: Storage, key: string) {
    remove.call(this, key);
    if (this === storage && SYNCED_KEYS.includes(key)) safe(() => data.removeItem(key));
  };
}

function safe(fn: () => void) {
  try {
    fn();
  } catch {
    /* o SDK pode recusar (limite de 1 MB); o aparelho continua com a cópia */
  }
}
