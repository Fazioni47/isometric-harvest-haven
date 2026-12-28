import { createFileRoute } from "@tanstack/react-router";
import { FarmEntrance } from "@/components/game/FarmEntrance";
import { CloudGate } from "@/components/account/CloudGate";

const TITLE = "Sítio Pé de Vento — jogo de fazenda no navegador";
const DESCRIPTION =
  "Are a terra, plante trigo, morango, milho, tomate e abóbora, colha moedas e decore sua fazenda isométrica. Sem cadastro: o progresso fica salvo no seu navegador.";

export const Route = createFileRoute("/sitio")({
  staticData: { sitemap: true },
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
  return (
    <CloudGate game="sitio">
      <FarmEntrance engine="phaser" itemFx classicHud />
    </CloudGate>
  );
}
