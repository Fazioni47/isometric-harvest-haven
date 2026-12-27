// Funções do servidor que o jogo chama para a loja de itens especiais. A conta vem do login
// (requireSupabaseAuth); o preço e o item são conferidos no servidor.
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSpecials = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { ownedBy, mpToken } = await import("./specials.server");
    const { owned, tableReady } = await ownedBy(context.userId);
    return { owned, payEnabled: tableReady && Boolean(mpToken()) };
  });

export const startPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => {
    const itemId = (input as { itemId?: unknown } | null)?.itemId;
    if (typeof itemId !== "string" || itemId.length > 60) throw new Error("item inválido");
    return { itemId };
  })
  .handler(async ({ context, data }) => {
    const { startPurchase } = await import("./specials.server");
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    if (!email) return { ok: false as const, reason: "erro" as const };
    return startPurchase({
      userId: context.userId,
      email,
      itemId: data.itemId,
      origin: new URL(getRequest().url).origin,
      now: Date.now(),
    });
  });

export const checkPix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => {
    const purchaseId = (input as { purchaseId?: unknown } | null)?.purchaseId;
    if (typeof purchaseId !== "string" || !/^[0-9a-f-]{36}$/i.test(purchaseId))
      throw new Error("compra inválida");
    return { purchaseId };
  })
  .handler(async ({ context, data }) => {
    const { purchaseStatus } = await import("./specials.server");
    return { status: await purchaseStatus(context.userId, data.purchaseId) };
  });
