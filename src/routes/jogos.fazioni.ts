import { createFileRoute } from "@tanstack/react-router";

// "Fazioni: Mercado e Assadão" is a finished single-file game (HTML, CSS and JS in one
// page, saves in its own localStorage key). It is served from the server so it runs
// like the standalone file, inside the /fazioni page (which handles the account save).
// To update it, replace src/games/fazioni.html.
import fazioniHtml from "../games/fazioni.html?raw";
import { cloudScript, prepareFazioniHtml } from "@/lib/fazioni";
import { currentHost } from "@/lib/host";
import { pathAllowed, siteForHost } from "@/lib/site";

// A ponte do multijogador (salas para jogar junto) e do construtor 3D por cima do jogo fica em
// public/multi/sala-jogo.js; ela lê as variáveis do jogo, então vai como script clássico.
const page = prepareFazioniHtml(
  fazioniHtml,
  cloudScript() + '<script src="/multi/sala-jogo.js?v=1"></script>',
);

export const Route = createFileRoute("/jogos/fazioni")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () =>
        // No endereço do Sítio o jogo do mercado não abre: volta para a entrada.
        pathAllowed(siteForHost(currentHost()), "/jogos/fazioni")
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
