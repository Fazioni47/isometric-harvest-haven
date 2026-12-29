import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";

// Protótipo do construtor de supermercado (29/12/2026): grade 20 x 20, paredes nas arestas,
// cômodos, catálogo, girar, fantasma, desfazer. O código fica em src/construtor.
const Construtor = lazy(() => import("@/construtor/Construtor"));

const TITLE = "Construtor do mercado (protótipo)";

export const Route = createFileRoute("/construtor")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      {
        name: "description",
        content: "Monte o supermercado na grade: paredes, gôndolas, balcões e caixas.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  // a cena 3D só existe no navegador
  const [pronto, setPronto] = useState(false);
  useEffect(() => setPronto(true), []);
  const carregando = (
    <div className="fixed inset-0 grid place-items-center bg-sky-200 text-stone-700">
      Carregando o construtor…
    </div>
  );
  if (!pronto) return carregando;
  return (
    <Suspense fallback={carregando}>
      <Construtor />
    </Suspense>
  );
}
