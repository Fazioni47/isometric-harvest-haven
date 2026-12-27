import { createFileRoute } from "@tanstack/react-router";

// "Fazioni: Mercado e Assadão" is a finished single-file game (HTML, CSS and JS in one
// page, saves in its own localStorage key). It is served as-is from the server so it
// runs exactly like the standalone file. To update it, replace src/games/fazioni.html.
import fazioniHtml from "../games/fazioni.html?raw";

export const Route = createFileRoute("/fazioni")({
  staticData: { sitemap: true },
  server: {
    handlers: {
      GET: async () =>
        new Response(fazioniHtml, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=300",
          },
        }),
    },
  },
});
