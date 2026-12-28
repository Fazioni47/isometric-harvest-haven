import { createFileRoute } from "@tanstack/react-router";

// "Ninja Assados" (28/12/2026): jogo à parte do mercado, de cortar os assados que sobem
// da churrasqueira deslizando o dedo. Uma página só (HTML, CSS e JS), com o recorde guardado no
// próprio aparelho. Para mudar o jogo, troque src/games/cortes.html.
import cortesHtml from "../games/cortes.html?raw";
import { currentHost } from "@/lib/host";
import { pathAllowed, siteForHost } from "@/lib/site";

export const Route = createFileRoute("/assados")({
  staticData: { sitemap: true },
  server: {
    handlers: {
      GET: async () =>
        // No endereço do Sítio este jogo não abre: volta para a entrada.
        pathAllowed(siteForHost(currentHost()), "/assados")
          ? new Response(cortesHtml, {
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-cache",
              },
            })
          : new Response(null, { status: 302, headers: { Location: "/" } }),
    },
  },
});
