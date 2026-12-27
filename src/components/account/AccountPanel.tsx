import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { authErrorMessage, cloud, cloudConfigured, useSession } from "@/lib/cloud";
import { flushAndClear } from "@/lib/cloudSave";
import { isAdmin } from "@/lib/admin";
import type { Site } from "@/lib/site";

type Mode = "entrar" | "criar";

/** Sign in, create an account or sign out, so progress is kept in the player's account. */
export function AccountPanel({ site = "todos" }: { site?: Site }) {
  const { ready, session } = useSession();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [master, setMaster] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    setMaster(false);
    if (!userId) return;
    let alive = true;
    isAdmin().then((v) => {
      if (alive) setMaster(v);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  if (!cloudConfigured || !ready) return null;

  if (session) {
    const signOut = async () => {
      setBusy(true);
      await flushAndClear(session.user.id);
      await cloud()?.auth.signOut();
      setBusy(false);
    };
    return (
      <section className="w-full max-w-3xl rounded-3xl bg-white/85 px-5 py-4 text-center shadow-lg">
        <p className="font-body text-sm font-bold text-sky-950">
          Você entrou como <span className="font-extrabold">{session.user.email}</span>.{" "}
          {site === "todos" ? "O progresso dos dois jogos" : "O progresso"} fica salvo na sua conta.
        </p>
        {master && (
          <Link
            to="/painel"
            className="mt-2 inline-block rounded-xl bg-sky-700 px-4 py-2 font-body text-sm font-extrabold text-white"
          >
            Painel do mestre
          </Link>
        )}
        {master && site !== "sitio" && (
          <a
            href="/fazioni?teste=1"
            className="mt-2 ml-2 inline-block rounded-xl bg-orange-500 px-4 py-2 font-body text-sm font-extrabold text-white"
          >
            Fazioni em modo teste
          </a>
        )}
        <button
          type="button"
          onClick={signOut}
          disabled={busy}
          className="mt-2 block w-full font-body text-sm font-extrabold text-sky-800 underline disabled:opacity-60"
        >
          {busy ? "Saindo…" : "Sair"}
        </button>
      </section>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sb = cloud();
    if (!sb) return;
    setBusy(true);
    setError("");
    setNotice("");
    const creds = { email: email.trim(), password };
    if (mode === "entrar") {
      const { error: err } = await sb.auth.signInWithPassword(creds);
      if (err) setError(authErrorMessage(err));
    } else {
      const { data, error: err } = await sb.auth.signUp({
        ...creds,
        options: { emailRedirectTo: window.location.origin },
      });
      if (err) setError(authErrorMessage(err));
      else if (!data.session)
        setNotice(
          "Conta criada. Abra o link que enviamos para o seu e-mail e depois toque em Entrar.",
        );
    }
    setBusy(false);
  };

  const field =
    "w-full rounded-xl border-2 border-sky-200 bg-white px-4 py-2.5 font-body text-base font-bold text-sky-950 outline-none focus:border-sky-500";

  return (
    <section className="w-full max-w-sm rounded-3xl bg-white/90 p-4 shadow-lg sm:p-5">
      <h2 className="text-center font-display text-xl font-extrabold text-sky-950">
        {mode === "entrar" ? "Entre para salvar seu progresso" : "Crie sua conta"}
      </h2>
      <p className="mt-1 text-center font-body text-xs font-bold text-sky-900/75">
        Com a conta, você continua o jogo em qualquer aparelho.
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-2.5 sm:mt-4 sm:gap-3">
        <label className="grid gap-1 font-body text-sm font-extrabold text-sky-950">
          E-mail
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
        </label>
        <label className="grid gap-1 font-body text-sm font-extrabold text-sky-950">
          Senha
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "entrar" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
          />
        </label>
        {error && (
          <p role="alert" className="font-body text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="font-body text-sm font-bold text-green-800">
            {notice}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-2xl bg-green-600 px-5 py-3 font-display text-lg font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-0.5 disabled:opacity-60"
        >
          {busy ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setMode(mode === "entrar" ? "criar" : "entrar");
          setError("");
          setNotice("");
        }}
        className="mt-3 w-full text-center font-body text-sm font-extrabold text-sky-800 underline"
      >
        {mode === "entrar" ? "Ainda não tem conta? Criar conta" : "Já tem conta? Entrar"}
      </button>
    </section>
  );
}
