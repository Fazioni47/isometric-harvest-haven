// "Esqueci minha senha" (pedido do Guilherme, 01/01/2027). O e-mail de recuperação traz o
// jogador de volta ao site com os dados da entrada no fim do endereço (#access_token=...&
// type=recovery). Lemos isso assim que o site carrega, antes de qualquer outra parte mexer no
// endereço ou no login, e tiramos do endereço para a chave não ficar à vista nem no histórico.

export type RecoveryLink =
  { kind: "ok"; access: string; refresh: string } | { kind: "erro"; expired: boolean } | null;

/** Lê o fim do endereço de um link de recuperação de senha. */
export function parseRecoveryHash(hash: string): RecoveryLink {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const error = p.get("error_code") ?? p.get("error");
  if (error) {
    const text = `${error} ${p.get("error_description") ?? ""}`.toLowerCase();
    // Só interessa aqui um erro de link de e-mail (expirado ou já usado).
    if (!/otp|expired|invalid|access_denied/.test(text)) return null;
    return { kind: "erro", expired: /expired|otp/.test(text) };
  }
  if (p.get("type") !== "recovery") return null;
  const access = p.get("access_token");
  const refresh = p.get("refresh_token");
  if (!access || !refresh) return null;
  return { kind: "ok", access, refresh };
}

function readAtLoad(): RecoveryLink {
  if (typeof window === "undefined") return null;
  const found = parseRecoveryHash(window.location.hash);
  if (found) {
    try {
      const { pathname, search } = window.location;
      window.history.replaceState(window.history.state, "", pathname + search);
    } catch {
      // sem histórico: o endereço fica como está
    }
  }
  return found;
}

/** O link com que esta página foi aberta (lido uma vez, no carregamento). */
export const recoveryAtLoad: RecoveryLink = readAtLoad();
