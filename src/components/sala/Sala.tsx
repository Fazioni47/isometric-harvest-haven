import { useEffect, useRef, type RefObject } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { cloud, useSession } from "@/lib/cloud";
import {
  channelName,
  cleanName,
  nameFromEmail,
  newCode,
  normalizeCode,
  pickColor,
} from "@/lib/sala";

// Conexão ao vivo das salas do "Fazioni: Mercado e Assadão" (29/12/2026). Não desenha nada: a
// janela da sala fica dentro do jogo (public/multi/sala-jogo.js), e esta parte só leva as
// mensagens entre o jogo e o canal do Supabase Realtime (broadcast + presence, sem tabela).
// O dono (quem criou) é marcado na presença; quando ele sai, a sala acaba para os outros.

const EVENTS = ["ola", "tudo", "tick", "muda", "lay", "mao", "acao"] as const;
const WAIT_HOST_MS = 7000;

type Meta = { id: string; nome: string; cor: string; host: boolean; desde: number };
type FromGame =
  | { fz: "sala"; t: "pronto" }
  | { fz: "sala"; t: "criar"; nome: string }
  | { fz: "sala"; t: "entrar"; code: string; nome: string }
  | { fz: "sala"; t: "sair" }
  | { fz: "sala"; t: "entrou" }
  | { fz: "sala"; t: "enviar"; ev: string; d: Record<string, unknown> };

const myId = () => Math.random().toString(36).slice(2, 10);

export function Sala({
  frame,
  convite,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  convite: string | null;
}) {
  const { session } = useSession();
  const email = useRef<string | null>(null);
  email.current = session?.user.email ?? null;
  const st = useRef<{
    ch: RealtimeChannel | null;
    code: string | null;
    papel: "host" | "guest" | null;
    eu: Meta | null;
    lista: Meta[];
    hostVisto: boolean;
    timer: ReturnType<typeof setTimeout> | null;
    convite: string | null;
  }>({
    ch: null,
    code: null,
    papel: null,
    eu: null,
    lista: [],
    hostVisto: false,
    timer: null,
    convite,
  });

  useEffect(() => {
    const s = st.current;
    const toGame = (m: Record<string, unknown>) => {
      try {
        frame.current?.contentWindow?.postMessage({ fz: "sala", ...m }, location.origin);
      } catch {
        // o jogo ainda não abriu
      }
    };
    const setUrl = (code: string | null) => {
      const u = new URL(location.href);
      if (code) u.searchParams.set("sala", code);
      else u.searchParams.delete("sala");
      history.replaceState(history.state, "", u.toString());
    };

    const sair = (msg?: string) => {
      const era = s.papel;
      if (s.timer) clearTimeout(s.timer);
      s.timer = null;
      const ch = s.ch;
      s.ch = null;
      if (ch) {
        ch.untrack().catch(() => {});
        cloud()?.removeChannel(ch);
      }
      s.papel = null;
      s.code = null;
      s.lista = [];
      s.hostVisto = false;
      setUrl(null);
      toGame({ t: "jogadores", lista: [] });
      toGame({ t: "papel", papel: null, eraPapel: era });
      if (msg) toGame({ t: "erro", msg });
    };

    const ligar = (code: string, papel: "host" | "guest", nome: string) => {
      const sb = cloud();
      if (!sb) {
        toGame({ t: "erro", msg: "Sem conexão com o servidor do jogo agora." });
        return;
      }
      if (s.ch) sair();
      const id = myId();
      s.code = code;
      s.papel = papel;
      s.hostVisto = papel === "host";
      const ch = sb.channel(channelName(code), {
        config: { broadcast: { self: false, ack: false }, presence: { key: id } },
      });
      s.ch = ch;
      for (const ev of EVENTS)
        ch.on("broadcast", { event: ev }, ({ payload }) => toGame({ t: "rede", ev, d: payload }));
      ch.on("presence", { event: "sync" }, () => {
        const state = ch.presenceState<Meta>();
        const lista = Object.values(state)
          .map((v) => v[0])
          .filter((m): m is NonNullable<typeof m> => Boolean(m))
          .map((m) => ({ id: m.id, nome: m.nome, cor: m.cor, host: m.host, desde: m.desde }))
          .sort((a, b) => Number(b.host) - Number(a.host) || a.desde - b.desde);
        s.lista = lista;
        toGame({ t: "jogadores", lista });
        if (s.papel === "guest") {
          const temHost = lista.some((m) => m.host);
          if (temHost) s.hostVisto = true;
          else if (s.hostVisto) sair("O dono da sala saiu. Você voltou para o seu jogo.");
        }
      });
      let tracked = false;
      ch.subscribe((status) => {
        if (status === "SUBSCRIBED" && !tracked) {
          tracked = true;
          // espera a lista de quem já está para escolher uma cor livre
          setTimeout(() => {
            if (s.ch !== ch) return;
            const used = s.lista.map((m) => m.cor);
            const eu: Meta = {
              id,
              nome,
              cor: pickColor(used),
              host: papel === "host",
              desde: Date.now(),
            };
            s.eu = eu;
            ch.track(eu).catch(() => {});
            setUrl(code);
            toGame({ t: "papel", papel, eu, code });
            if (papel === "guest") {
              ch.send({ type: "broadcast", event: "ola", payload: { de: id } });
              s.timer = setTimeout(() => {
                if (s.ch === ch && !s.hostVisto)
                  sair(`Não achei a sala ${code}. Confira o código com quem chamou.`);
              }, WAIT_HOST_MS);
            }
          }, 700);
        } else if (
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT") &&
          s.ch === ch &&
          !tracked
        ) {
          sair("Não deu para conectar na sala agora. Tente de novo.");
        }
      });
    };

    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data as FromGame;
      if (!m || m.fz !== "sala") return;
      if (m.t === "pronto") {
        if (s.papel && s.eu && s.code) {
          // o jogo recarregou dentro da sala
          toGame({ t: "papel", papel: s.papel, eu: s.eu, code: s.code });
          toGame({ t: "jogadores", lista: s.lista });
          if (s.papel === "guest")
            s.ch?.send({ type: "broadcast", event: "ola", payload: { de: s.eu.id } });
        } else if (s.convite) {
          toGame({ t: "convite", code: s.convite });
          s.convite = null;
        }
      } else if (m.t === "criar")
        ligar(newCode(), "host", cleanName(m.nome) || nameFromEmail(email.current) || "Jogador");
      else if (m.t === "entrar") {
        const code = normalizeCode(m.code);
        if (!code) toGame({ t: "erro", msg: "Esse código não existe. São 4 letras, como K7PM." });
        else ligar(code, "guest", cleanName(m.nome) || nameFromEmail(email.current) || "Jogador");
      } else if (m.t === "sair") sair();
      else if (m.t === "entrou") {
        if (s.timer) clearTimeout(s.timer);
        s.timer = null;
        s.hostVisto = true;
      } else if (m.t === "enviar" && s.ch && s.eu) {
        s.ch.send({ type: "broadcast", event: m.ev, payload: { ...m.d, de: s.eu.id } });
      }
    };
    addEventListener("message", onMsg);
    const bye = () => {
      if (s.ch) s.ch.untrack().catch(() => {});
    };
    addEventListener("pagehide", bye);
    return () => {
      removeEventListener("message", onMsg);
      removeEventListener("pagehide", bye);
      if (s.ch) cloud()?.removeChannel(s.ch);
      s.ch = null;
    };
  }, [frame]);

  return null;
}
