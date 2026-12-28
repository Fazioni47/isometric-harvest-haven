import { createFileRoute } from "@tanstack/react-router";

// "Fazioni Kart" (28/12/2026): corrida de kart em 3D em volta do Mercado Fazioni. Uma página só
// (HTML, CSS e JS, com o three.js embutido), com o melhor tempo guardado no próprio aparelho.
// Para mudar o jogo, troque src/games/kart.html.
import kartHtml from "../games/kart.html?raw";
import { currentHost } from "@/lib/host";
import { pathAllowed, siteForHost } from "@/lib/site";

export const Route = createFileRoute("/kart")({
  staticData: { sitemap: true },
  server: {
    handlers: {
      GET: async () =>
        // No endereço do Sítio este jogo não abre: volta para a entrada.
        pathAllowed(siteForHost(currentHost()), "/kart")
          ? new Response(kartHtml, {
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-cache",
              },
            })
          : new Response(null, { status: 302, headers: { Location: "/" } }),
    },
  },
});
