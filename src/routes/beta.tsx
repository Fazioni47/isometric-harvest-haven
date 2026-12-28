import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereço curto para a versão de teste: sitiopedevento.online/beta.
export const Route = createFileRoute("/beta")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/sitio-beta" });
  },
});
