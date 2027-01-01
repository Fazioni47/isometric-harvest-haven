import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Login and cloud saves use the project's Lovable Cloud database (table public.game_saves,
// one row per player and game, readable only by its owner), through Lovable's generated
// client. When the build has no database settings the games keep working with saves on
// the device only.
export const cloudConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

/** The browser client, or null on the server or when the database is not configured. */
export function cloud(): SupabaseClient | null {
  if (!cloudConfigured || typeof window === "undefined") return null;
  return supabase as unknown as SupabaseClient;
}

export type SessionState = { ready: boolean; session: Session | null };

/** Current login, updated when the player signs in or out (also in another tab). */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ ready: !cloudConfigured, session: null });
  useEffect(() => {
    const sb = cloud();
    if (!sb) {
      setState({ ready: true, session: null });
      return;
    }
    let alive = true;
    sb.auth.getSession().then(({ data }) => {
      if (alive) setState({ ready: true, session: data.session });
    });
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      if (alive) setState({ ready: true, session });
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}

/** Plain-language Portuguese text for the errors players actually meet. */
export function authErrorMessage(error: { message?: string } | null | undefined): string {
  const m = (error?.message ?? "").toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha não conferem.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Esse e-mail já tem conta. Toque em Entrar.";
  if (m.includes("not confirmed"))
    return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
  if (m.includes("password") && (m.includes("6") || m.includes("short") || m.includes("weak")))
    return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("email") && m.includes("invalid")) return "Esse e-mail não parece certo.";
  if (m.includes("should be different") || m.includes("same password"))
    return "Use uma senha diferente da antiga.";
  if (m.includes("expired") || m.includes("session missing") || m.includes("session_not_found"))
    return "Esse link expirou. Peça outro em Esqueci minha senha.";
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes"))
    return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (m.includes("fetch") || m.includes("network")) return "Sem conexão agora. Tente de novo.";
  return "Não deu certo agora. Tente de novo.";
}
