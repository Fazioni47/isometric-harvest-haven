import { describe, expect, it } from "vitest";
import { SPECIALS, activeLooks, formatBRL, parseLooks, toggleLook } from "@/game/specials";
import {
  parseSignature,
  paymentDead,
  paymentPaysFor,
  pixPaymentBody,
  signForTest,
  signatureValid,
  type PurchaseRow,
} from "@/lib/pix";
import { createInitialState } from "@/game/logic";
import { parseSave } from "@/game/storage";

const row: PurchaseRow = {
  id: "11111111-2222-3333-4444-555555555555",
  user_id: "u1",
  item_id: "tema_inverno",
  amount_cents: 990,
  status: "pending",
  mp_payment_id: "123",
  pix_code: null,
  pix_qr: null,
  expires_at: null,
};

describe("itens especiais (só visual)", () => {
  it("nenhum item especial mexe em moedas, XP, combustível ou terreno", () => {
    for (const s of SPECIALS) {
      expect(Object.keys(s).sort()).toEqual(
        expect.arrayContaining(["id", "kind", "name", "priceCents", "target", "filter"]),
      );
      expect(s).not.toHaveProperty("coins");
      expect(s).not.toHaveProperty("xp");
      expect(s.priceCents).toBeGreaterThan(0);
    }
  });

  it("cada item especial tem a sua arte no jogo", async () => {
    const { existsSync } = await import("node:fs");
    for (const s of SPECIALS) {
      const file = s.scene ?? `/sitio-arte/${s.art}.webp`;
      expect(s.scene ?? s.art).toBeTruthy();
      expect(existsSync(`public${file}`)).toBe(true);
    }
  });

  it("formata o preço em reais", () => {
    expect(formatBRL(990)).toBe("R$ 9,90");
    expect(formatBRL(290)).toBe("R$ 2,90");
    expect(formatBRL(12_000)).toBe("R$ 120,00");
  });

  it("um visual por alvo, e só vale o que foi comprado", () => {
    let looks = toggleLook([], "tema_inverno");
    looks = toggleLook(looks, "tema_praia");
    looks = toggleLook(looks, "bicho_vaca_dourada");
    expect(looks).toEqual(["tema_praia", "bicho_vaca_dourada"]);
    expect(toggleLook(looks, "tema_praia")).toEqual(["bicho_vaca_dourada"]);
    expect(activeLooks(looks, []).theme).toBeNull();
    expect(activeLooks(looks, []).kinds).toEqual({});
    const on = activeLooks(looks, ["tema_praia", "bicho_vaca_dourada"]);
    expect(on.theme?.id).toBe("tema_praia");
    expect(on.kinds["vaca"]).toEqual({ art: "vaca_dourada" });
    expect(on.theme?.scene).toBe("/sitio-arte/fundo_praia.webp");
  });

  it("o save guarda os visuais escolhidos e limpa o que não existe", () => {
    expect(parseLooks(["tema_inverno", "x", 3, "tema_junina", "tema_junina"])).toEqual([
      "tema_junina",
    ]);
    const saved = JSON.stringify({ ...createInitialState(), looks: ["estilo_celeiro_azul"] });
    expect(parseSave(saved)?.looks).toEqual(["estilo_celeiro_azul"]);
    const { looks: _drop, ...old } = createInitialState();
    expect(parseSave(JSON.stringify(old))?.looks).toEqual([]);
  });
});

describe("Pix no Mercado Pago", () => {
  it("monta o pedido do Pix com o valor em reais e a referência da compra", () => {
    const body = pixPaymentBody({
      amountCents: 990,
      description: "Sítio",
      email: "a@b.com",
      purchaseId: row.id,
      notificationUrl: null,
      now: 0,
    });
    expect(body.transaction_amount).toBe(9.9);
    expect(body.payment_method_id).toBe("pix");
    expect(body.external_reference).toBe(row.id);
    expect(body).not.toHaveProperty("notification_url");
  });

  it("só entrega com pagamento aprovado, da mesma compra e no valor certo", () => {
    const ok = { id: 123, status: "approved", external_reference: row.id, transaction_amount: 9.9 };
    expect(paymentPaysFor(ok, row)).toBe(true);
    expect(paymentPaysFor({ ...ok, status: "pending" }, row)).toBe(false);
    expect(paymentPaysFor({ ...ok, transaction_amount: 0.01 }, row)).toBe(false);
    expect(paymentPaysFor({ ...ok, external_reference: "outra" }, row)).toBe(false);
    expect(paymentPaysFor({ ...ok, currency_id: "USD" }, row)).toBe(false);
    expect(paymentDead({ id: 1, status: "cancelled" })).toBe(true);
    expect(paymentDead({ id: 1, status: "pending" })).toBe(false);
  });

  it("confere a assinatura do aviso do Mercado Pago", async () => {
    expect(parseSignature("ts=1700,v1=abc")).toEqual({ ts: "1700", v1: "abc" });
    expect(parseSignature(null)).toBeNull();
    const v1 = await signForTest("segredo", "id:123;request-id:req-1;ts:1700;");
    const header = `ts=1700,v1=${v1}`;
    expect(
      await signatureValid({ secret: "segredo", header, requestId: "req-1", dataId: "123" }),
    ).toBe(true);
    expect(
      await signatureValid({ secret: "outro", header, requestId: "req-1", dataId: "123" }),
    ).toBe(false);
    expect(
      await signatureValid({ secret: "segredo", header, requestId: "req-1", dataId: "124" }),
    ).toBe(false);
  });
});
