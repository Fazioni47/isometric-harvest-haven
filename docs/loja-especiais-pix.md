# Loja de itens especiais do Sítio (Pix pelo Mercado Pago)

Itens só visuais, pagos em reais. Nada de moedas, XP, combustível, tempo, Notas Verdes ou
expansão à venda.

## Como funciona
- Catálogo e preços: `src/game/specials.ts` (`SPECIAL_PRICES`).
- O jogo chama funções do servidor (`src/lib/specials.functions.ts`): `getSpecials` (o que a
  conta já pagou), `startPix` (cria o Pix e devolve QR Code e copia e cola) e `checkPix`.
- O Mercado Pago avisa em `/api/mercadopago/webhook`. O servidor busca o pagamento na API com a
  própria chave e só marca como pago se estiver aprovado, for daquela compra e tiver o valor
  certo (`paymentPaysFor` em `src/lib/pix.ts`).
- Enquanto faltar a chave ou a tabela, a loja mostra "Pagamento em breve" e nada é cobrado.

## O que falta (fora do código)
1. Tabela no banco, pedida ao Lovable (o repositório não cria tabelas à mão):

```sql
create table public.sitio_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  amount_cents integer not null check (amount_cents > 0),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'expired', 'failed')),
  mp_payment_id text,
  pix_code text,
  pix_qr text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index sitio_purchases_user on public.sitio_purchases (user_id);
create unique index sitio_purchases_one_paid
  on public.sitio_purchases (user_id, item_id) where status = 'paid';
alter table public.sitio_purchases enable row level security;
create policy "jogador vê as próprias compras" on public.sitio_purchases
  for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.sitio_purchases from anon, authenticated;
```

2. Segredos no Lovable (Cloud > Secrets), nunca no código nem na conversa:
   - `MERCADOPAGO_ACCESS_TOKEN`: credencial de produção da conta Mercado Pago (CNPJ).
   - `MERCADOPAGO_WEBHOOK_SECRET` (opcional, recomendado): assinatura secreta do webhook, no
     painel do Mercado Pago em Suas integrações > Webhooks, com a URL
     `https://sitiopedevento.online/api/mercadopago/webhook` e o evento Pagamentos.
3. Publicar no Lovable.
