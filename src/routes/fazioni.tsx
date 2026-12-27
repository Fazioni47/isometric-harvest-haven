import { createFileRoute } from "@tanstack/react-router";
import { CloudGate } from "@/components/account/CloudGate";

const TITLE = "Fazioni: Mercado e Assadão";
const DESCRIPTION =
  "Toque o dia no Mercado e Assadão Fazioni: asse frangos e carnes, frite coxinhas, cuide da padaria e entregue as encomendas.";

export const Route = createFileRoute("/fazioni")({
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
  component: Fazioni,
});

// The game itself is the standalone page at /jogos/fazioni. It reads and writes its save in
// this site's localStorage, so CloudGate can bring the account save in before it starts.
function Fazioni() {
  return (
    <CloudGate game="fazioni">
      <iframe
        src="/jogos/fazioni"
        title={TITLE}
        allow="autoplay; fullscreen"
        className="fixed inset-0 h-dvh w-full border-0"
      />
    </CloudGate>
  );
}
