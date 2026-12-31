# Avisos de colheita pronta no Sítio

Feito em 2026-12-31 a pedido do Guilherme, sem crédito do Lovable.

## Como funciona
- Configurações > "Avisar quando a colheita ficar pronta". O toque pede a permissão, registra
  `public/sw.js` e assina o push com a chave pública VAPID (`VAPID_PUBLIC` em `src/lib/avisos.ts`).
- No iPhone o push de sites só existe com o jogo aberto pelo ícone da Tela de Início (iOS 16.4+).
  Fora dela a opção explica como adicionar.
- Ao sair do jogo (`visibilitychange` hidden ou `pagehide`), o aparelho manda ao banco a hora e o
  texto da próxima coisa a ficar pronta (`nextAviso`); ao voltar, cancela. Um aviso por saída.
- O banco, a cada minuto (pg_cron `sitio-avisos`), pega os avisos vencidos e manda a lista com a
  chave privada (cofre, segredo `sitio_vapid`) para `POST /api/sitio-avisos` (pg_net). A rota cifra
  (RFC 8291, aes128gcm) e assina (VAPID, RFC 8292) só para serviços de push conhecidos
  (`PUSH_HOST`) e responde quais aparelhos cancelaram (`gone`), que o banco apaga na rodada seguinte.

## Banco (criado direto, fora das migrações do Lovable)
Extensões `pg_net` e `pg_cron`; tabela `public.sitio_avisos` (RLS sem políticas); funções
`sitio_aviso_assinar`, `sitio_aviso_horario`, `sitio_aviso_desligar` (anon e authenticated) e
`sitio_avisos_enviar` (só o cron). Se uma migração futura do Lovable falhar porque um destes objetos
já existe, falar com o suporte do Lovable.
