import { createFileRoute } from "@tanstack/react-router";

// Editor 3D da loja (29/12/2026): "Meu jogo" (cada um monta a sua loja, salva no aparelho) e,
// só para a conta mestre, a "Loja de comparação" que aparece no Ao vivo.
// Para mudar o editor, troque src/games/montar.html.
import montarHtml from "../games/montar.html?raw";
import { cloudScript } from "@/lib/fazioni";
import { currentHost } from "@/lib/host";
import { pathAllowed, siteForHost } from "@/lib/site";

const page = montarHtml.replace("</head>", `${cloudScript()}</head>`);

export const Route = createFileRoute("/montar")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () =>
        pathAllowed(siteForHost(currentHost()), "/montar")
          ? new Response(page, {
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-cache",
              },
            })
          : new Response(null, { status: 302, headers: { Location: "/" } }),
    },
  },
});
