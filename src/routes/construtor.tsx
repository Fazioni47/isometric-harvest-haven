import { createFileRoute, redirect } from "@tanstack/react-router";

// O construtor virou o modo de construir do próprio jogo (29/12/2026, o Guilherme pediu um jogo
// só): este endereço abre o "Fazioni: Mercado e Assadão" já no construtor 3D da loja
// (src/games/montar.html, por cima do jogo). O protótipo em React Three Fiber continua em
// src/construtor, com os testes, mas não tem mais página própria.
export const Route = createFileRoute("/construtor")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/fazioni", search: { construir: 1 } });
  },
});
