import { createFileRoute, Link } from "@tanstack/react-router";
import { AccountPanel } from "@/components/account/AccountPanel";

const TITLE = "Jogos de navegador — Sítio Pé de Vento e Fazioni: Mercado e Assadão";
const DESCRIPTION =
  "Escolha seu jogo: cuide da fazenda no Sítio Pé de Vento ou toque o dia no Fazioni: Mercado e Assadão. Grátis, com o progresso salvo na sua conta.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamePicker,
});

const cardBase =
  "group flex w-full flex-col items-center gap-3 rounded-3xl border-4 px-6 py-7 text-center shadow-[0_8px_0_rgba(0,0,0,0.18)] transition-transform hover:-translate-y-1 active:translate-y-1 active:shadow-[0_3px_0_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80";

function GamePicker() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-gradient-to-b from-sky-300 via-sky-200 to-lime-200 px-5 py-10">
      <header className="text-center">
        <h1 className="font-display text-4xl font-extrabold text-sky-950 drop-shadow-[0_2px_0_rgba(255,255,255,0.7)] sm:text-5xl">
          Escolha seu jogo
        </h1>
        <p className="mt-2 font-body text-base font-bold text-sky-900/80">
          Grátis. Entre com seu e-mail para guardar o progresso na sua conta.
        </p>
      </header>

      <nav aria-label="Jogos" className="grid w-full max-w-3xl gap-5 sm:grid-cols-2">
        <Link
          to="/sitio"
          className={`${cardBase} border-lime-700 bg-gradient-to-b from-lime-300 to-green-500 text-green-950`}
        >
          <span aria-hidden className="text-6xl transition-transform group-hover:scale-110">
            🌾
          </span>
          <span className="font-display text-3xl font-extrabold leading-tight">
            Sítio Pé de Vento
          </span>
          <span className="font-body text-sm font-bold opacity-85">
            Are a terra, plante, colha e decore sua fazenda.
          </span>
          <span className="mt-1 rounded-full bg-white/85 px-5 py-2 font-display text-lg font-extrabold">
            Jogar
          </span>
        </Link>

        <a
          href="/fazioni"
          className={`${cardBase} border-orange-700 bg-gradient-to-b from-orange-300 to-orange-500 text-orange-950`}
        >
          <span aria-hidden className="text-6xl transition-transform group-hover:scale-110">
            🍗
          </span>
          <span className="font-display text-3xl font-extrabold leading-tight">
            Fazioni: Mercado e Assadão
          </span>
          <span className="font-body text-sm font-bold opacity-85">
            Atenda os clientes, asse os frangos e entregue as encomendas.
          </span>
          <span className="mt-1 rounded-full bg-white/85 px-5 py-2 font-display text-lg font-extrabold">
            Jogar
          </span>
        </a>
      </nav>

      <AccountPanel />
    </main>
  );
}
