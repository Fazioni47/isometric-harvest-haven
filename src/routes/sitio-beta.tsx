import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FarmEntrance } from "@/components/game/FarmEntrance";

// Endereço de teste do Sítio: mesma conta e mesmo save do /sitio. Desde 28/12/2026 o /sitio também
// usa o mapa novo (Phaser); este fica para testar as próximas etapas antes de irem para todos.
// Aqui valem as funções novas dos itens (corvos, moinho, despensa...), aprovadas em 28/12/2026.
export const Route = createFileRoute("/sitio-beta")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { porta?: 1 } =>
    search["porta"] === 1 || search["porta"] === "1" ? { porta: 1 } : {},
  head: () => ({
    meta: [{ title: "Sítio Pé de Vento (teste)" }, { name: "robots", content: "noindex" }],
  }),
  component: SitioBeta,
});

function SitioBeta() {
  const { porta } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <FarmEntrance
      engine="phaser"
      itemFx
      classicHud
      through={porta === 1}
      onEnter={() => navigate({ to: "/sitio-beta", search: { porta: 1 } })}
    />
  );
}
