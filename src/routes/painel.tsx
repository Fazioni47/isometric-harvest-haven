import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { cloudConfigured, useSession } from "@/lib/cloud";
import { fetchPlayers, type GameProgress, type Player } from "@/lib/admin";
import { currentHost } from "@/lib/host";
import { siteForHost } from "@/lib/site";

export const Route = createFileRoute("/painel")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Painel do mestre — Jogos Fazioni" }, { name: "robots", content: "noindex" }],
  }),
  component: Painel,
});

const brl = (v: number | null) =>
  v == null
    ? "—"
    : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = (v: number | null) => (v == null ? "—" : v.toLocaleString("pt-BR"));
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

type State =
  | { kind: "loading" }
  | { kind: "ok"; players: Player[]; at: Date }
  | { kind: "forbidden" }
  | { kind: "error" };

function Painel() {
  const { ready, session } = useSession();
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    const res = await fetchPlayers();
    if (res.ok) setState({ kind: "ok", players: res.players, at: new Date() });
    else setState({ kind: res.reason });
  }, []);

  useEffect(() => {
    if (ready && session) void load();
  }, [ready, session, load]);

  let body;
  if (!cloudConfigured) body = <Note>As contas não estão ligadas neste site.</Note>;
  else if (!ready || (session && state.kind === "loading")) body = <Note>Carregando…</Note>;
  else if (!session)
    body = (
      <Note>
        Entre com a conta do mestre na{" "}
        <Link to="/" className="underline">
          tela inicial
        </Link>{" "}
        e volte aqui.
      </Note>
    );
  else if (state.kind === "forbidden") body = <Note>Esta área é só para a conta do mestre.</Note>;
  else if (state.kind === "error") body = <Note>Não deu para carregar agora. Tente de novo.</Note>;
  else if (state.kind === "ok") body = <Players players={state.players} at={state.at} />;

  return (
    <main className="fixed inset-0 overflow-y-auto overscroll-contain bg-gradient-to-b from-sky-200 to-lime-100">
      <div className="mx-auto w-full max-w-4xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-extrabold text-sky-950">Painel do mestre</h1>
          <div className="flex gap-2">
            {state.kind === "ok" && (
              <button
                type="button"
                onClick={() => void load()}
                className="rounded-xl bg-green-600 px-4 py-2 font-body text-sm font-extrabold text-white"
              >
                Atualizar
              </button>
            )}
            {siteForHost(currentHost()) !== "sitio" && (
              <a
                href="/fazioni?teste=1"
                className="rounded-xl bg-orange-500 px-4 py-2 font-body text-sm font-extrabold text-white"
              >
                Jogar em modo teste
              </a>
            )}
            <Link
              to="/"
              className="rounded-xl bg-white/80 px-4 py-2 font-body text-sm font-extrabold text-sky-900"
            >
              Voltar aos jogos
            </Link>
          </div>
        </div>
        <p className="mt-1 font-body text-sm font-bold text-sky-900/75">
          Só leitura: o progresso de cada jogador, como está salvo na conta dele.
        </p>
        <div className="mt-4">{body}</div>
      </div>
    </main>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl bg-white/85 p-5 text-center font-body text-base font-bold text-sky-950 shadow">
      {children}
    </p>
  );
}

function Players({ players, at }: { players: Player[]; at: Date }) {
  const week = Date.now() - 7 * 864e5;
  const active = players.filter((p) => p.lastSeen && Date.parse(p.lastSeen) >= week).length;
  const top = Math.max(0, ...players.map((p) => p.fazioni?.level ?? 0));
  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Jogadores" value={num(players.length)} />
        <Stat label="Ativos em 7 dias" value={num(active)} />
        <Stat label="Maior nível no Fazioni" value={top ? num(top) : "—"} />
      </div>
      <p className="mt-2 text-right font-body text-xs font-bold text-sky-900/70">
        Atualizado às {when(at.toISOString())}
      </p>
      <ul className="mt-2 grid gap-2">
        {players.map((p) => (
          <li key={p.id} className="rounded-2xl bg-white/90 p-4 shadow">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b className="break-all font-body text-base text-sky-950">{p.email}</b>
              <span className="font-body text-xs font-bold text-sky-900/70">
                Último acesso: {when(p.lastSeen)}
              </span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Game name="Fazioni" g={p.fazioni} fazioni />
              <Game name="Sítio" g={p.sitio} />
            </div>
          </li>
        ))}
      </ul>
      {!players.length && <Note>Ninguém criou conta ainda.</Note>}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/90 p-3 text-center shadow">
      <div className="font-display text-2xl font-extrabold text-green-700">{value}</div>
      <div className="font-body text-xs font-bold text-sky-900/80">{label}</div>
    </div>
  );
}

function Game({ name, g, fazioni }: { name: string; g: GameProgress | null; fazioni?: boolean }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${fazioni ? "bg-orange-50" : "bg-lime-50"}`}>
      <div className="font-body text-sm font-extrabold text-sky-950">{name}</div>
      {g ? (
        <div className="font-body text-sm font-bold text-sky-900">
          Nível {num(g.level)} · {fazioni ? brl(g.money) : `${num(g.money)} moedas`}
          {fazioni && (
            <>
              {" "}
              · fama {g.fama == null ? "—" : g.fama.toLocaleString("pt-BR")} · dia {num(g.day)}
            </>
          )}
          <div className="text-xs text-sky-900/70">Salvo em {when(g.savedAt)}</div>
        </div>
      ) : (
        <div className="font-body text-sm font-bold text-sky-900/60">Ainda não jogou</div>
      )}
    </div>
  );
}
