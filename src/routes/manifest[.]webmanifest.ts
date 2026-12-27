import { createFileRoute } from "@tanstack/react-router";
import { getRequestHeader } from "@tanstack/react-start/server";

import { manifestFor } from "@/lib/pwa";
import { siteForHost } from "@/lib/site";

// Manifesto do app da tela inicial: nome e ícone do jogo do endereço aberto.
export const Route = createFileRoute("/manifest.webmanifest")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const host = getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "";
        return new Response(JSON.stringify(manifestFor(siteForHost(host))), {
          headers: {
            "Content-Type": "application/manifest+json; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
            Vary: "Host, X-Forwarded-Host",
          },
        });
      },
    },
  },
});
