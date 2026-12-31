import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FarmEntrance } from "@/components/game/FarmEntrance";

const TITLE = "Sítio Pé de Vento — jogo de fazenda no navegador";
const DESCRIPTION =
  "Are a terra, plante trigo, morango, milho, tomate e abóbora, colha moedas e decore sua fazenda isométrica. Jogue sem cadastro ou entre na sua conta para salvar o progresso.";

export const Route = createFileRoute("/sitio")({
  staticData: { sitemap: true },
  // ?porta=1: o jogador já passou pela porta do celeiro na capa; abre direto a fazenda.
  // ?amigo=CODIGO: link de convite de um amigo; atravessa a capa e o jogo abre a janela dos amigos.
  validateSearch: (search: Record<string, unknown>): { porta?: 1; amigo?: string } => ({
    ...(search["porta"] === 1 || search["porta"] === "1" ? { porta: 1 as const } : {}),
    ...(typeof search["amigo"] === "string" ? { amigo: search["amigo"].slice(0, 12) } : {}),
  }),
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
  component: Sitio,
});

function Sitio() {
  const { porta, amigo } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <FarmEntrance
      // Mapa clássico como padrão (30/12/2026, pedido do Guilherme: o animado ficava vazio no
      // iPhone em fazendas grandes). O animado continua nas Configurações e em ?mapa=novo.
      engine="dom"
      itemFx
      classicHud
      through={porta === 1}
      onEnter={() => navigate({ to: "/sitio", search: { porta: 1, ...(amigo ? { amigo } : {}) } })}
    />
  );
}
