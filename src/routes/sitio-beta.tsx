import { createFileRoute } from "@tanstack/react-router";
import { FarmEntrance } from "@/components/game/FarmEntrance";
import { CloudGate } from "@/components/account/CloudGate";

// Endereço de teste do Sítio: mesma conta e mesmo save do /sitio. Desde 28/12/2026 o /sitio também
// usa o mapa novo (Phaser); este fica para testar as próximas etapas antes de irem para todos.
// Aqui valem as funções novas dos itens (corvos, moinho, despensa...), aprovadas em 28/12/2026.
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
      <FarmEntrance engine="phaser" itemFx classicHud />
    </CloudGate>
  );
}
