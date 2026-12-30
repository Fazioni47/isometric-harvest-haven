import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/lib/cloud";
import {
  applyRemote,
  fetchRemote,
  planSync,
  pushRemote,
  readBase,
  readLocal,
  syncUp,
  type GameId,
} from "@/lib/cloudSave";
import { addBackup, dailyBackup } from "@/lib/saveBackups";
import { useSitioFont } from "@/lib/sitioFont";

const SYNC_EVERY_MS = 10_000;

type Phase = { kind: "loading" } | { kind: "conflict"; remote: string } | { kind: "ready" };

/**
 * Before a game starts, bring the logged-in player's save from their account onto this
 * device, then keep copying the device save back to the account while they play.
 * Without a login (or without a database) the game just runs with its device save.
 */
export function CloudGate({ game, children }: { game: GameId; children: ReactNode }) {
  const { ready, session } = useSession();
  useSitioFont(game === "sitio");
  const userId = session?.user.id ?? null;
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const started = useRef(false);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    dailyBackup(game, Date.now());
    if (!userId) {
      setPhase({ kind: "ready" });
      return;
    }
    (async () => {
      try {
        const remote = await fetchRemote(game);
        const local = readLocal(game);
        const plan = planSync(local, readBase(userId, game), remote);
        if (plan === "pull" && remote !== null) applyRemote(userId, game, remote);
        else if (plan === "same" && remote !== null) applyRemote(userId, game, remote);
        else if (plan === "push" && local !== null) await pushRemote(userId, game, local);
        else if (plan === "conflict" && remote !== null) {
          setPhase({ kind: "conflict", remote });
          return;
        }
      } catch {
        // No connection: play with the device save; the loop below catches up later.
      }
      setPhase({ kind: "ready" });
    })();
  }, [ready, userId, game]);

  useEffect(() => {
    if (phase.kind !== "ready" || !userId) return;
    const push = () => {
      syncUp(userId, game).catch(() => {});
    };
    const timer = window.setInterval(push, SYNC_EVERY_MS);
    const onHide = () => {
      if (document.visibilityState === "hidden") push();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", push);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", push);
      push();
    };
  }, [phase.kind, userId, game]);

  if (phase.kind === "ready") return <>{children}</>;

  if (phase.kind === "conflict" && userId) {
    const useAccount = () => {
      addBackup(game, readLocal(game), "conflito", Date.now());
      applyRemote(userId, game, phase.remote);
      setPhase({ kind: "ready" });
    };
    const useDevice = async () => {
      // O progresso da conta vai ser trocado: fica uma cópia dele neste aparelho.
      addBackup(game, phase.remote, "conflito", Date.now());
      const local = readLocal(game);
      if (local !== null) await pushRemote(userId, game, local).catch(() => {});
      setPhase({ kind: "ready" });
    };
    return (
      <Screen>
        <h1 className="font-display text-2xl font-extrabold text-sky-950">
          Qual progresso você quer usar?
        </h1>
        <p className="mt-2 font-body text-sm font-bold text-sky-900/80">
          Este aparelho tem um jogo diferente do que está salvo na sua conta. O que você não
          escolher será substituído.
        </p>
        <div className="mt-5 grid gap-3">
          <button type="button" onClick={useAccount} className={btn("bg-green-600 text-white")}>
            Usar o da minha conta
          </button>
          <button type="button" onClick={useDevice} className={btn("bg-white text-sky-950")}>
            Usar o deste aparelho
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <p className="font-display text-xl font-extrabold text-sky-950">Carregando seu progresso…</p>
    </Screen>
  );
}

const btn = (colors: string) =>
  `rounded-2xl px-5 py-3 font-display text-lg font-extrabold shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-0.5 ${colors}`;

function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-sky-300 to-lime-200 px-5">
      <div className="w-full max-w-sm rounded-3xl bg-white/90 p-6 text-center shadow-xl">
        {children}
      </div>
    </main>
  );
}
