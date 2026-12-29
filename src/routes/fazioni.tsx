import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CloudGate } from "@/components/account/CloudGate";
import { Sala } from "@/components/sala/Sala";
import { normalizeCode } from "@/lib/sala";
import { isAdmin } from "@/lib/admin";
import { cloudConfigured, useSession } from "@/lib/cloud";

const TITLE = "Fazioni: Mercado e Assadão";
const DESCRIPTION =
  "Toque o dia no Mercado e Assadão Fazioni: asse frangos e carnes, frite coxinhas, cuide da padaria e entregue as encomendas.";

export const Route = createFileRoute("/fazioni")({
  staticData: { sitemap: true },
  // ?sala=K7PM: convite para jogar junto; ?construir=1: abre direto o construtor 3D da loja
  validateSearch: (
    search: Record<string, unknown>,
  ): { teste?: 1; sala?: string; construir?: 1 } => {
    const out: { teste?: 1; sala?: string; construir?: 1 } = {};
    if (search["teste"] === 1 || search["teste"] === "1") out.teste = 1;
    const sala = normalizeCode(search["sala"] == null ? null : String(search["sala"]));
    if (sala) out.sala = sala;
    if (search["construir"] === 1 || search["construir"] === "1") out.construir = 1;
    return out;
  },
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

// No app da tela inicial do iPhone a página vai até debaixo do relógio; o jogo começa abaixo dele.
// Um iframe com top e bottom fixos fica com a altura padrão de 150 px (é um elemento "substituído"),
// então quem estica é a caixa em volta, e o iframe ocupa 100% dela.
const box = "fixed inset-x-0 bottom-0 top-[env(safe-area-inset-top)]";
const frame = "block h-full w-full border-0";

// The game itself is the standalone page at /jogos/fazioni. It reads and writes its save in
// this site's localStorage, so CloudGate can bring the account save in before it starts.
// With ?teste=1 the master account (checked in the database) plays a separate test save,
// with every level one tap away; that save stays on the device and never reaches the account.
function Fazioni() {
  const { teste, sala, construir } = Route.useSearch();
  const gameFrame = useRef<HTMLIFrameElement>(null);
  const { ready, session } = useSession();
  const [master, setMaster] = useState<boolean | null>(teste ? null : false);
  const userId = session?.user.id;

  useEffect(() => {
    if (!teste) return;
    if (!cloudConfigured || (ready && !userId)) {
      setMaster(false);
      return;
    }
    if (!userId) return;
    let alive = true;
    isAdmin().then((v) => {
      if (alive) setMaster(v);
    });
    return () => {
      alive = false;
    };
  }, [teste, ready, userId]);

  if (master === null)
    return (
      <div className="fixed inset-0 grid place-items-center bg-[#8cc95c] font-body text-lg font-bold text-white">
        Abrindo o modo teste…
      </div>
    );

  if (master)
    return (
      <div className={box}>
        <iframe
          src="/jogos/fazioni?teste=1"
          title={`${TITLE} (modo teste)`}
          allow="autoplay; fullscreen"
          className={frame}
        />
      </div>
    );

  return (
    <CloudGate game="fazioni">
      <div className={box}>
        <iframe
          ref={gameFrame}
          src={construir ? "/jogos/fazioni?construir=1" : "/jogos/fazioni"}
          title={TITLE}
          allow="autoplay; fullscreen; clipboard-write; web-share"
          className={frame}
        />
      </div>
      <Sala frame={gameFrame} convite={sala ?? null} />
    </CloudGate>
  );
}
