import { createFileRoute } from "@tanstack/react-router";

// Avisos de colheita pronta do Sítio. O banco (pg_cron, a cada minuto) escolhe quem recebe e
// manda aqui a lista com a chave VAPID; este endereço só cifra, assina e entrega aos serviços
// de push dos navegadores (ver docs/avisos.md). Não guarda nada e só fala com esses serviços.
interface Aviso {
  endpoint: string;
  p256dh: string;
  auth: string;
  title: string;
  body: string;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export const Route = createFileRoute("/api/sitio-avisos")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        let input: { key?: JsonWebKey; avisos?: unknown[] } = {};
        try {
          input = (await request.json()) as typeof input;
        } catch {
          return new Response("json inválido", { status: 400 });
        }
        const key = input.key;
        if (!key?.d || !key.x || !key.y || !Array.isArray(input.avisos))
          return new Response("faltam dados", { status: 400 });
        const { sendPush, PUSH_HOST, keyIsOurs } = await import("@/lib/webpush");
        // Só o banco do Sítio, que guarda a chave privada, pode pedir envios.
        if (!(await keyIsOurs(key))) return new Response("chave errada", { status: 403 });
        const avisos: Aviso[] = input.avisos
          .slice(0, 200)
          .map((a) => a as Record<string, unknown>)
          .map((a) => ({
            endpoint: text(a["endpoint"], 1000),
            p256dh: text(a["p256dh"], 200),
            auth: text(a["auth"], 100),
            title: text(a["title"], 80),
            body: text(a["body"], 160),
          }))
          .filter((a) => PUSH_HOST.test(a.endpoint) && a.p256dh && a.auth);
        const results = await Promise.all(
          avisos.map(async (a) => {
            try {
              const sent = await sendPush(a, JSON.stringify({ title: a.title, body: a.body }), key);
              return { endpoint: a.endpoint, ...sent };
            } catch (e) {
              console.error("[avisos]", e);
              return { endpoint: a.endpoint, status: 0, reason: String(e).slice(0, 120) };
            }
          }),
        );
        return Response.json({
          sent: results.filter((r) => r.status >= 200 && r.status < 300).length,
          // 404 e 410: o aparelho cancelou os avisos; o banco apaga esses endereços.
          gone: results.filter((r) => r.status === 404 || r.status === 410).map((r) => r.endpoint),
          failed: results
            .filter((r) => r.status < 200 || (r.status >= 300 && r.status !== 404 && r.status !== 410))
            .map((r) => `${r.status} ${r.reason ?? ""}`.trim()),
        });
      },
    },
  },
});
