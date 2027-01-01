// Aviso no celular quando a próxima colheita fica pronta (pedido do Guilherme, 31/12/2026).
// Ao sair do jogo, o aparelho diz ao banco a hora e o texto do aviso; ao voltar, cancela. O banco
// manda na hora certa pelo servidor do site (ver docs/avisos.md). No iPhone só funciona com o
// Sítio na Tela de Início (iOS 16.4 ou mais novo), que é a regra da Apple para sites.
import { CROPS, STRUCTURES } from "@/game/data";
import { produceOf } from "@/game/fx";
import { cycleMs, type GameState } from "@/game/logic";

/** Chave pública VAPID (a privada fica no cofre do banco). */
export const VAPID_PUBLIC =
  "BHcCBYoaRBQkTgzlQCCc970rQnJ1GludXOpJDE1GWRQxSXwXbWKHG0liKecK4OlhKjM7GAqEMwnUVMCpQzM3UMg";

const ENDPOINT_KEY = "sitio-avisos";

export interface NextAviso {
  at: number;
  title: string;
  body: string;
}

/** A próxima coisa a ficar pronta depois de agora (plantação, animal ou construção). */
export function nextAviso(state: GameState, now: number): NextAviso | null {
  const ready: { at: number; name: string; plot: boolean }[] = [];
  for (const o of state.objects) {
    if (o.kind === "plot") {
      if (!o.crop || o.plantedAt === null) continue;
      const at = o.plantedAt + CROPS[o.crop].growMs;
      if (at > now) ready.push({ at, name: CROPS[o.crop].name, plot: true });
    } else if (produceOf(o.kind) && o.lastCollect !== null) {
      const at = o.lastCollect + cycleMs(o);
      if (at > now) ready.push({ at, name: STRUCTURES[o.kind].name, plot: false });
    }
  }
  if (ready.length === 0) return null;
  ready.sort((a, b) => a.at - b.at);
  const first = ready[0]!;
  // O que fica pronto no mesmo minuto entra no mesmo aviso.
  const more = new Set(ready.filter((r) => r.at - first.at < 60_000).map((r) => r.name)).size - 1;
  const verb = first.plot ? "Hora de colher" : "Hora de recolher";
  return {
    at: first.at,
    title: "Sítio Pé de Vento",
    body: more > 0 ? `${verb}: ${first.name} e mais ${more}!` : `${verb}: ${first.name}!`,
  };
}

export type AvisoStatus = "ligado" | "desligado" | "bloqueado" | "tela-inicial" | "sem-suporte";

const cloud = () => {
  const url = import.meta.env.VITE_SUPABASE_URL ?? "";
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
  return url && key ? { url: url.replace(/\/+$/, ""), key } : null;
};

const isIos = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isHomeScreen = () =>
  matchMedia("(display-mode: standalone)").matches ||
  matchMedia("(display-mode: fullscreen)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const savedEndpoint = () => {
  try {
    return localStorage.getItem(ENDPOINT_KEY);
  } catch {
    return null;
  }
};

export function avisoStatus(): AvisoStatus {
  if (typeof window === "undefined" || !cloud()) return "sem-suporte";
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!can) return isIos() && !isHomeScreen() ? "tela-inicial" : "sem-suporte";
  if (Notification.permission === "denied") return "bloqueado";
  return Notification.permission === "granted" && savedEndpoint() ? "ligado" : "desligado";
}

/** Chama uma função do banco. keepalive deixa o pedido terminar mesmo com o app saindo. */
async function rpc(name: string, args: Record<string, unknown>): Promise<boolean> {
  const c = cloud();
  if (!c) return false;
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      keepalive: true,
      headers: { apikey: c.key, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const b64u = (buf: ArrayBuffer | null) =>
  buf
    ? btoa(String.fromCharCode(...new Uint8Array(buf)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "")
    : "";

const keyBytes = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));

/** Liga os avisos (precisa vir de um toque, que é quando o iPhone deixa pedir permissão). */
export async function turnOnAvisos(): Promise<AvisoStatus> {
  const status = avisoStatus();
  if (status === "tela-inicial" || status === "sem-suporte" || status === "bloqueado") return status;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "bloqueado" : "desligado";
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(VAPID_PUBLIC),
    }));
  const ok = await rpc("sitio_aviso_assinar", {
    p_endpoint: sub.endpoint,
    p_p256dh: b64u(sub.getKey("p256dh")),
    p_auth: b64u(sub.getKey("auth")),
  });
  if (!ok) return "desligado";
  localStorage.setItem(ENDPOINT_KEY, sub.endpoint);
  return "ligado";
}

export async function turnOffAvisos(): Promise<void> {
  const endpoint = savedEndpoint();
  localStorage.removeItem(ENDPOINT_KEY);
  if (endpoint) await rpc("sitio_aviso_desligar", { p_endpoint: endpoint });
  const reg = await navigator.serviceWorker?.getRegistration("/");
  await (await reg?.pushManager.getSubscription())?.unsubscribe();
}

/** Ao sair do jogo marca o próximo aviso; ao voltar (null) cancela o que estava marcado. */
export function scheduleAviso(next: NextAviso | null): void {
  const endpoint = savedEndpoint();
  if (!endpoint) return;
  void rpc("sitio_aviso_horario", {
    p_endpoint: endpoint,
    p_at: next ? new Date(next.at).toISOString() : null,
    p_title: next?.title ?? "",
    p_body: next?.body ?? "",
  });
}

// Convite ao abrir o jogo (pedido do Guilherme, 01/01/2027): o navegador só deixa pedir a
// permissão depois de um toque, então o jogo mostra um convite com o botão que liga na hora.
// "Agora não" guarda a data: o convite volta depois de 3 dias e para de vez no 3º "Agora não"
// (continua em Configurações).
const INVITE_KEY = "sitio-avisos-convite";
export const INVITE_AGAIN_MS = 3 * 24 * 60 * 60 * 1000;
export const INVITE_MAX_NO = 3;

export interface InviteMemory {
  at: number;
  no: number;
}

export function shouldInvite(status: AvisoStatus, memory: InviteMemory | null, now: number) {
  if (status !== "desligado" && status !== "tela-inicial") return false;
  return !memory || (memory.no < INVITE_MAX_NO && now - memory.at >= INVITE_AGAIN_MS);
}

export function inviteMemory(): InviteMemory | null {
  try {
    const m = JSON.parse(localStorage.getItem(INVITE_KEY) ?? "null") as InviteMemory | null;
    return m && typeof m.at === "number" && typeof m.no === "number" ? m : null;
  } catch {
    return null;
  }
}

export function inviteLater(now: number): void {
  try {
    const no = (inviteMemory()?.no ?? 0) + 1;
    localStorage.setItem(INVITE_KEY, JSON.stringify({ at: now, no }));
  } catch {
    // sem localStorage o convite só volta na próxima vez que abrir
  }
}
