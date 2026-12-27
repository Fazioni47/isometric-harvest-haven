// Servidor da loja de itens especiais do Sítio: cria o Pix no Mercado Pago e entrega o item só
// quando o próprio Mercado Pago confirma o pagamento. Só roda no servidor (chave secreta e
// acesso de administrador ao banco).
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { SPECIAL_BY_ID } from "@/game/specials";
import {
  MP_API,
  paymentDead,
  paymentPaysFor,
  pixPaymentBody,
  type MpPayment,
  type PurchaseRow,
} from "./pix";

const TABLE = "sitio_purchases";

/** A tabela ainda não está no tipo gerado pelo Lovable, por isso o cliente sem tipos. */
function db(): SupabaseClient {
  return supabaseAdmin as unknown as SupabaseClient;
}

export function mpToken(): string | null {
  return process.env["MERCADOPAGO_ACCESS_TOKEN"] || null;
}

export function webhookSecret(): string | null {
  return process.env["MERCADOPAGO_WEBHOOK_SECRET"] || null;
}

async function mp<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = mpToken();
  if (!token) throw new Error("Mercado Pago sem chave");
  const res = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Mercado Pago respondeu ${res.status}`);
  return (await res.json()) as T;
}

export function getPayment(id: string): Promise<MpPayment> {
  return mp<MpPayment>(`/v1/payments/${encodeURIComponent(id)}`);
}

/** Itens já pagos por este jogador. */
export async function ownedBy(userId: string): Promise<{ owned: string[]; tableReady: boolean }> {
  const { data, error } = await db()
    .from(TABLE)
    .select("item_id")
    .eq("user_id", userId)
    .eq("status", "paid");
  if (error) return { owned: [], tableReady: false };
  return { owned: (data ?? []).map((r: { item_id: string }) => r.item_id), tableReady: true };
}

export type PixResult =
  | {
      ok: true;
      purchaseId: string;
      code: string;
      qr: string | null;
      expiresAt: string | null;
      priceCents: number;
    }
  | { ok: false; reason: "em_breve" | "ja_tem" | "item" | "erro" };

/** Cria (ou reaproveita, se ainda vale) o Pix de um item para este jogador. */
export async function startPurchase(opts: {
  userId: string;
  email: string;
  itemId: string;
  origin: string;
  now: number;
}): Promise<PixResult> {
  const item = SPECIAL_BY_ID[opts.itemId];
  if (!item) return { ok: false, reason: "item" };
  if (!mpToken()) return { ok: false, reason: "em_breve" };
  const { owned, tableReady } = await ownedBy(opts.userId);
  if (!tableReady) return { ok: false, reason: "em_breve" };
  if (owned.includes(item.id)) return { ok: false, reason: "ja_tem" };

  // Um Pix ainda aberto para o mesmo item, com o mesmo preço, é mostrado de novo.
  const soon = new Date(opts.now + 2 * 60 * 1000).toISOString();
  const { data: open } = await db()
    .from(TABLE)
    .select("*")
    .eq("user_id", opts.userId)
    .eq("item_id", item.id)
    .eq("status", "pending")
    .eq("amount_cents", item.priceCents)
    .gt("expires_at", soon)
    .order("created_at", { ascending: false })
    .limit(1);
  const reuse = (open?.[0] ?? null) as PurchaseRow | null;
  if (reuse?.pix_code) {
    return {
      ok: true,
      purchaseId: reuse.id,
      code: reuse.pix_code,
      qr: reuse.pix_qr,
      expiresAt: reuse.expires_at,
      priceCents: reuse.amount_cents,
    };
  }

  const purchaseId = crypto.randomUUID();
  const { error: insertError } = await db().from(TABLE).insert({
    id: purchaseId,
    user_id: opts.userId,
    item_id: item.id,
    amount_cents: item.priceCents,
    status: "pending",
  });
  if (insertError) return { ok: false, reason: "erro" };

  try {
    const notificationUrl = opts.origin.startsWith("https://")
      ? `${opts.origin}/api/mercadopago/webhook`
      : null;
    const payment = await mp<MpPayment>("/v1/payments", {
      method: "POST",
      headers: { "X-Idempotency-Key": purchaseId },
      body: JSON.stringify(
        pixPaymentBody({
          amountCents: item.priceCents,
          description: `Sítio Pé de Vento: ${item.name}`,
          email: opts.email,
          purchaseId,
          notificationUrl,
          now: opts.now,
        }),
      ),
    });
    const tx = payment.point_of_interaction?.transaction_data;
    if (!tx?.qr_code) throw new Error("Pix sem código");
    const expiresAt = payment.date_of_expiration ?? null;
    await db()
      .from(TABLE)
      .update({
        mp_payment_id: String(payment.id),
        pix_code: tx.qr_code,
        pix_qr: tx.qr_code_base64 ?? null,
        expires_at: expiresAt,
      })
      .eq("id", purchaseId);
    return {
      ok: true,
      purchaseId,
      code: tx.qr_code,
      qr: tx.qr_code_base64 ?? null,
      expiresAt,
      priceCents: item.priceCents,
    };
  } catch (e) {
    console.error("[pix]", e);
    await db().from(TABLE).update({ status: "failed" }).eq("id", purchaseId);
    return { ok: false, reason: "erro" };
  }
}

/**
 * Confere um pagamento na API do Mercado Pago e, se ele paga a compra, marca como paga. Serve
 * para o aviso do Mercado Pago (webhook) e para quando o jogo pergunta se o Pix já caiu.
 */
export async function settlePayment(paymentId: string): Promise<PurchaseRow["status"] | null> {
  const payment = await getPayment(paymentId);
  const ref = payment.external_reference;
  if (!ref) return null;
  const { data } = await db().from(TABLE).select("*").eq("id", ref).limit(1);
  const row = (data?.[0] ?? null) as PurchaseRow | null;
  if (!row) return null;
  if (row.status !== "pending") return row.status;
  if (paymentPaysFor(payment, row)) {
    await db()
      .from(TABLE)
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        mp_payment_id: String(payment.id),
      })
      .eq("id", row.id)
      .eq("status", "pending");
    return "paid";
  }
  if (paymentDead(payment)) {
    await db().from(TABLE).update({ status: "expired" }).eq("id", row.id).eq("status", "pending");
    return "expired";
  }
  return "pending";
}

/** Situação de uma compra deste jogador (confere no Mercado Pago se ainda está aberta). */
export async function purchaseStatus(
  userId: string,
  purchaseId: string,
): Promise<PurchaseRow["status"] | null> {
  const { data } = await db()
    .from(TABLE)
    .select("*")
    .eq("id", purchaseId)
    .eq("user_id", userId)
    .limit(1);
  const row = (data?.[0] ?? null) as PurchaseRow | null;
  if (!row) return null;
  if (row.status !== "pending" || !row.mp_payment_id || !mpToken()) return row.status;
  try {
    return (await settlePayment(row.mp_payment_id)) ?? row.status;
  } catch {
    return row.status;
  }
}
