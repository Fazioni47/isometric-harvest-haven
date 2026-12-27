import { createFileRoute } from "@tanstack/react-router";

// Aviso do Mercado Pago quando um Pix muda de situação. O aviso em si não vale como prova: o
// servidor busca o pagamento na API do Mercado Pago com a própria chave e só entrega o item se
// ele foi aprovado com o valor certo. Com MERCADOPAGO_WEBHOOK_SECRET configurado, a assinatura
// também é conferida.
export const Route = createFileRoute("/api/mercadopago/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let body: { type?: string; data?: { id?: string | number } } = {};
        try {
          body = (await request.json()) as typeof body;
        } catch {
          body = {};
        }
        const type = url.searchParams.get("type") ?? body.type ?? "";
        const dataId = url.searchParams.get("data.id") ?? String(body.data?.id ?? "");
        if (type !== "payment" || !dataId) return new Response("ignorado", { status: 200 });

        const { settlePayment, webhookSecret, mpToken } = await import("@/lib/specials.server");
        const { signatureValid } = await import("@/lib/pix");
        const secret = webhookSecret();
        if (secret) {
          const ok = await signatureValid({
            secret,
            header: request.headers.get("x-signature"),
            requestId: request.headers.get("x-request-id"),
            dataId,
          });
          if (!ok) return new Response("assinatura inválida", { status: 401 });
        }
        if (!mpToken()) return new Response("sem chave", { status: 200 });
        try {
          await settlePayment(dataId);
        } catch (e) {
          console.error("[pix webhook]", e);
          return new Response("erro", { status: 500 });
        }
        return new Response("ok", { status: 200 });
      },
    },
  },
});
