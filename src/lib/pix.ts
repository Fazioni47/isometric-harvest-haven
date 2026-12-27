// Regras do pagamento por Pix no Mercado Pago que não dependem do servidor nem do banco, para
// poderem ser testadas. Quem chama a API e grava no banco é src/lib/specials.server.ts.

export const MP_API = "https://api.mercadopago.com";

/** Quanto tempo o QR Code do Pix vale. */
export const PIX_EXPIRES_MS = 30 * 60 * 1000;

/** Uma compra registrada no banco (tabela public.sitio_purchases). */
export interface PurchaseRow {
  id: string;
  user_id: string;
  item_id: string;
  amount_cents: number;
  status: "pending" | "paid" | "expired" | "failed";
  mp_payment_id: string | null;
  pix_code: string | null;
  pix_qr: string | null;
  expires_at: string | null;
}

/** O que importa de um pagamento lido na API do Mercado Pago. */
export interface MpPayment {
  id: number | string;
  status: string;
  external_reference?: string | null;
  transaction_amount?: number;
  currency_id?: string;
  point_of_interaction?: {
    transaction_data?: { qr_code?: string; qr_code_base64?: string };
  };
  date_of_expiration?: string | null;
}

/** Corpo do pedido que cria o Pix. */
export function pixPaymentBody(opts: {
  amountCents: number;
  description: string;
  email: string;
  purchaseId: string;
  notificationUrl: string | null;
  now: number;
}) {
  return {
    transaction_amount: opts.amountCents / 100,
    description: opts.description,
    payment_method_id: "pix",
    payer: { email: opts.email },
    external_reference: opts.purchaseId,
    date_of_expiration: new Date(opts.now + PIX_EXPIRES_MS).toISOString(),
    ...(opts.notificationUrl ? { notification_url: opts.notificationUrl } : {}),
  };
}

/**
 * O pagamento é mesmo desta compra e foi aprovado com o valor certo, em reais. Só assim o item é
 * entregue; o que o navegador diz não conta.
 */
export function paymentPaysFor(payment: MpPayment, row: PurchaseRow): boolean {
  return (
    payment.status === "approved" &&
    payment.external_reference === row.id &&
    (payment.currency_id ?? "BRL") === "BRL" &&
    Math.round((payment.transaction_amount ?? 0) * 100) === row.amount_cents
  );
}

/** O Pix não vai mais ser pago (cancelado, recusado ou vencido). */
export function paymentDead(payment: MpPayment): boolean {
  return ["cancelled", "rejected", "refunded", "charged_back", "expired"].includes(payment.status);
}

/** Lê o cabeçalho x-signature ("ts=...,v1=..."). */
export function parseSignature(header: string | null): { ts: string; v1: string } | null {
  if (!header) return null;
  let ts = "";
  let v1 = "";
  for (const part of header.split(",")) {
    const [k, v] = part.split("=").map((x) => x.trim());
    if (k === "ts" && v) ts = v;
    if (k === "v1" && v) v1 = v;
  }
  return ts && v1 ? { ts, v1 } : null;
}

async function hmacHex(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Confere a assinatura que o Mercado Pago põe nos avisos (webhook), com a chave secreta do
 * painel de desenvolvedor. O texto assinado é "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
 */
export async function signatureValid(opts: {
  secret: string;
  header: string | null;
  requestId: string | null;
  dataId: string;
}): Promise<boolean> {
  const sig = parseSignature(opts.header);
  if (!sig) return false;
  const id = /^[a-z0-9]+$/i.test(opts.dataId) ? opts.dataId.toLowerCase() : opts.dataId;
  let manifest = `id:${id};`;
  if (opts.requestId) manifest += `request-id:${opts.requestId};`;
  manifest += `ts:${sig.ts};`;
  const expected = await hmacHex(opts.secret, manifest);
  if (expected.length !== sig.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.v1.charCodeAt(i);
  return diff === 0;
}

/** Hmac exposto para os testes montarem uma assinatura. */
export const signForTest = hmacHex;
