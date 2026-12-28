// Versão para o CrazyGames: sem login do site e sem banco. O portal não permite login externo.
import type { Session, SupabaseClient } from "@supabase/supabase-js";

export const cloudConfigured = false;
export function cloud(): SupabaseClient | null {
  return null;
}
export type SessionState = { ready: boolean; session: Session | null };
export function useSession(): SessionState {
  return { ready: true, session: null };
}
export function authErrorMessage(): string {
  return "";
}
