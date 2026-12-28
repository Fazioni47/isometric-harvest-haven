import { createFileRoute } from "@tanstack/react-router";
import { FarmEntrance } from "@/components/game/FarmEntrance";
import { CloudGate } from "@/components/account/CloudGate";

// Versão de teste do Sítio com o mapa desenhado pelo Phaser. Usa a mesma conta e o mesmo save
// do /sitio; só muda quem desenha a fazenda. Fica fora do sitemap até o Guilherme aprovar.
export const Route = createFileRoute("/sitio-beta")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Sítio Pé de Vento (teste)" }, { name: "robots", content: "noindex" }],
  }),
  component: SitioBeta,
});

function SitioBeta() {
  return (
    <CloudGate game="sitio">
      <FarmEntrance engine="phaser" />
    </CloudGate>
  );
}
