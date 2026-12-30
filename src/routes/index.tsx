import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AccountPanel } from "@/components/account/AccountPanel";
import { SitioCover } from "@/components/game/SitioCover";
import { currentHost } from "@/lib/host";
import { siteForHost, type Site } from "@/lib/site";
import { useSitioFont } from "@/lib/sitioFont";

const TEXT: Record<Site, { title: string; description: string }> = {
  todos: {
    title: "Jogos de navegador — Sítio Pé de Vento e Fazioni: Mercado e Assadão",
    description:
      "Escolha seu jogo: cuide da fazenda no Sítio Pé de Vento ou toque o dia no Fazioni: Mercado e Assadão. Grátis, com o progresso salvo na sua conta.",
  },
  sitio: {
    title: "Sítio Pé de Vento — jogo de fazenda no navegador",
    description:
      "Are a terra, plante, colha e decore sua fazenda isométrica. Grátis, com o progresso salvo na sua conta.",
  },
  fazioni: {
    title: "Jogos do Fazioni — Mercado e Assadão e Ninja Assados",
    description:
      "Toque o dia no Mercado e Assadão Fazioni, corte os assados que voam da churrasqueira no Ninja Assados ou corra de kart em volta do mercado. Grátis, no navegador.",
  },
};

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: () => ({ site: siteForHost(currentHost()) }),
  head: ({ loaderData }) => {
    const t = TEXT[loaderData?.site ?? "todos"];
    return {
      meta: [
        { title: t.title },
        { name: "description", content: t.description },
        { property: "og:title", content: t.title },
        { property: "og:description", content: t.description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: GamePicker,
});

const cardBase =
  "group flex w-full items-center gap-4 rounded-3xl border-4 px-4 py-3 text-left shadow-[0_6px_0_rgba(0,0,0,0.18)] transition-transform hover:-translate-y-1 active:translate-y-1 active:shadow-[0_3px_0_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80 sm:flex-col sm:gap-3 sm:px-6 sm:py-7 sm:text-center";

// The site's body does not scroll (the games need a fixed screen), so this page is its own
// scroll container and keeps clear of the phone's notch and the browser bars.
function GamePicker() {
  const { site } = Route.useLoaderData();
  const navigate = useNavigate();
  // No endereço do Sítio a página inicial é a capa do celeiro (com login e cadastro).
  if (site === "sitio")
    return <SitioCover onEnter={() => navigate({ to: "/sitio", search: { porta: 1 } })} />;
  return <Picker site={site} />;
}

function Picker({ site }: { site: Site }) {
  useSitioFont(site === "sitio");
  const both = site === "todos";
  return (
    <main className="fixed inset-0 overflow-y-auto overscroll-contain bg-gradient-to-b from-sky-300 via-sky-200 to-lime-200">
      <div
        className={`mx-auto flex min-h-full w-full ${site === "sitio" ? "max-w-3xl" : "max-w-5xl"} flex-col items-center justify-center gap-5 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,calc(env(safe-area-inset-bottom)+1.5rem))] sm:gap-8`}
      >
        <header className="text-center">
          <h1 className="font-display text-3xl font-extrabold text-sky-950 drop-shadow-[0_2px_0_rgba(255,255,255,0.7)] sm:text-5xl">
            {site === "sitio"
              ? "Sítio Pé de Vento"
              : site === "fazioni"
                ? "Jogos do Fazioni"
                : "Escolha seu jogo"}
          </h1>
          <p className="mt-1 font-body text-sm font-bold text-sky-900/80 sm:mt-2 sm:text-base">
            Grátis. Entre com seu e-mail para guardar o progresso na sua conta.
          </p>
        </header>

        <nav
          aria-label="Jogos"
          className={`grid w-full gap-3 sm:gap-5 ${site === "sitio" ? "max-w-md" : "sm:grid-cols-3"}`}
        >
          {site !== "fazioni" && (
            <Link
              to="/sitio"
              className={`${cardBase} border-lime-700 bg-gradient-to-b from-lime-300 to-green-500 text-green-950`}
            >
              <span
                aria-hidden
                className="text-4xl transition-transform group-hover:scale-110 sm:text-6xl"
              >
                🌾
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:items-center sm:gap-2">
                <span className="font-display text-xl font-extrabold leading-tight sm:text-3xl">
                  Sítio Pé de Vento
                </span>
                <span className="font-body text-xs font-bold opacity-85 sm:text-sm">
                  Are a terra, plante, colha e decore sua fazenda.
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/85 px-4 py-2 font-display text-base font-extrabold sm:px-5 sm:text-lg">
                Jogar
              </span>
            </Link>
          )}

          {site !== "sitio" && (
            <a
              href="/fazioni"
              className={`${cardBase} border-orange-700 bg-gradient-to-b from-orange-300 to-orange-500 text-orange-950`}
            >
              <span
                aria-hidden
                className="text-4xl transition-transform group-hover:scale-110 sm:text-6xl"
              >
                🍗
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:items-center sm:gap-2">
                <span className="font-display text-xl font-extrabold leading-tight sm:text-3xl">
                  Fazioni: Mercado e Assadão
                </span>
                <span className="font-body text-xs font-bold opacity-85 sm:text-sm">
                  Atenda os clientes, asse os frangos e entregue as encomendas.
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/85 px-4 py-2 font-display text-base font-extrabold sm:px-5 sm:text-lg">
                Jogar
              </span>
            </a>
          )}

          {site !== "sitio" && (
            <a
              href="/assados"
              className={`${cardBase} border-red-800 bg-gradient-to-b from-amber-300 to-red-500 text-red-950`}
            >
              <span
                aria-hidden
                className="text-4xl transition-transform group-hover:scale-110 sm:text-6xl"
              >
                🔪
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:items-center sm:gap-2">
                <span className="font-display text-xl font-extrabold leading-tight sm:text-3xl">
                  NINJA ASSADOS
                </span>
                <span className="font-body text-xs font-bold opacity-85 sm:text-sm">
                  Deslize o dedo e corte os assados que voam da churrasqueira.
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/85 px-4 py-2 font-display text-base font-extrabold sm:px-5 sm:text-lg">
                Jogar
              </span>
            </a>
          )}
          {site !== "sitio" && (
            <a
              href="/kart"
              className={`${cardBase} border-green-800 bg-gradient-to-b from-lime-300 to-green-500 text-green-950`}
            >
              <span
                aria-hidden
                className="text-4xl transition-transform group-hover:scale-110 sm:text-6xl"
              >
                🏎️
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:items-center sm:gap-2">
                <span className="font-display text-xl font-extrabold leading-tight sm:text-3xl">
                  FAZIONI KART
                </span>
                <span className="font-body text-xs font-bold opacity-85 sm:text-sm">
                  Corra de kart em volta do mercado, derrape e pegue os caixotes.
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/85 px-4 py-2 font-display text-base font-extrabold sm:px-5 sm:text-lg">
                Jogar
              </span>
            </a>
          )}
        </nav>

        {site !== "sitio" && (
          <a
            href="/maquetes/index.html"
            className="group flex w-full max-w-xl items-center gap-3 rounded-2xl border-2 border-stone-400 bg-stone-50/90 px-4 py-3 text-left text-stone-900 shadow-[0_4px_0_rgba(0,0,0,0.12)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
          >
            <span aria-hidden className="text-3xl transition-transform group-hover:scale-110">
              🏠
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-display text-lg font-extrabold leading-tight">Maquetes 3D</span>
              <span className="font-body text-xs font-bold opacity-75 sm:text-sm">
                Plantas prontas e mobiliadas: gire, veja de cima e caminhe por dentro.
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-stone-900 px-4 py-2 font-display text-sm font-extrabold text-white">
              Ver
            </span>
          </a>
        )}

        <AccountPanel site={site} />
      </div>
    </main>
  );
}
