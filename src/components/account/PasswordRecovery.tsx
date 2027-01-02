import { useEffect, useState, type FormEvent } from "react";
import { authErrorMessage, cloud, cloudConfigured } from "@/lib/cloud";
import { recoveryAtLoad } from "@/lib/recovery";

type Phase =
  | { kind: "fechado" }
  | { kind: "entrando" }
  | { kind: "form" }
  | { kind: "pronto" }
  | { kind: "erro"; text: string };

const EXPIRED = "Esse link expirou ou já foi usado. Peça outro em Entrar > Esqueci minha senha.";

/**
 * Janela de senha nova, em qualquer página do site, quando o jogador volta pelo link do e-mail
 * de "Esqueci minha senha". Troca a senha da conta que abriu o link e já deixa o jogador dentro.
 */
export function PasswordRecovery() {
  const [phase, setPhase] = useState<Phase>({ kind: "fechado" });
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const sb = cloud();
    if (!sb || !cloudConfigured) return;
    let alive = true;
    const link = recoveryAtLoad;
    if (link?.kind === "erro") setPhase({ kind: "erro", text: EXPIRED });
    if (link?.kind === "ok") {
      setPhase({ kind: "entrando" });
      sb.auth
        .setSession({ access_token: link.access, refresh_token: link.refresh })
        .then(({ error: err }) => {
          if (alive) setPhase(err ? { kind: "erro", text: EXPIRED } : { kind: "form" });
        });
    }
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && alive) setPhase({ kind: "form" });
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (phase.kind === "fechado") return null;
  const close = () => setPhase({ kind: "fechado" });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sb = cloud();
    if (!sb) return;
    setError("");
    if (password.length < 6) return setError("A senha precisa ter pelo menos 6 caracteres.");
    if (password !== again) return setError("As duas senhas não são iguais.");
    setBusy(true);
    const { error: err } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(authErrorMessage(err));
    else setPhase({ kind: "pronto" });
  };

  const field =
    "w-full rounded-xl border-2 border-[#d9b98a] bg-white px-4 py-2.5 font-body text-base font-bold text-[#4a2a12] outline-none focus:border-[#3fa535]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nova-senha-titulo"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)]"
    >
      <div className="max-h-full w-full max-w-sm overflow-y-auto overscroll-contain rounded-3xl bg-[#fff8e6] p-5 text-center shadow-xl">
        <h2 id="nova-senha-titulo" className="font-display text-2xl font-extrabold text-[#5b3417]">
          {phase.kind === "pronto" ? "Senha trocada!" : "Crie uma senha nova"}
        </h2>
        {phase.kind === "entrando" && (
          <p className="mt-3 font-body text-sm font-bold text-[#6b4423]">Abrindo sua conta…</p>
        )}
        {phase.kind === "erro" && (
          <>
            <p role="alert" className="mt-3 font-body text-sm font-bold text-red-700">
              {phase.text}
            </p>
            <button type="button" onClick={close} className="capa-botao-verde mt-4 w-full">
              Fechar
            </button>
          </>
        )}
        {phase.kind === "pronto" && (
          <>
            <p className="mt-3 font-body text-sm font-bold text-green-800">
              Você já entrou com a senha nova. Use ela da próxima vez.
            </p>
            <button type="button" onClick={close} className="capa-botao-verde mt-4 w-full">
              Continuar
            </button>
          </>
        )}
        {phase.kind === "form" && (
          <form onSubmit={submit} className="mt-3 grid gap-2.5 text-left">
            <label className="grid gap-1 font-body text-sm font-extrabold text-[#5b3417]">
              Senha nova
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={field}
              />
            </label>
            <label className="grid gap-1 font-body text-sm font-extrabold text-[#5b3417]">
              Repita a senha
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                className={field}
              />
            </label>
            {error && (
              <p role="alert" className="font-body text-sm font-bold text-red-700">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="capa-botao-verde mt-1">
              {busy ? "Aguarde…" : "Salvar senha nova"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
