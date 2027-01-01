# Amigos de verdade no Sítio (código de amigo, chat e visita)

Feito em 2026-12-31 a pedido do Guilherme. Só para quem tem conta.

## Como funciona
- Cada conta escolhe um nome de fazendeiro (2 a 16 letras, sem palavrão) e ganha um código de 6
  letras e números (sem 0, O, 1 e I). O link de convite é `/sitio?amigo=CODIGO`; a janela dos
  amigos tem o botão do WhatsApp com o texto pronto.
- A amizade vale quando os dois se adicionam. Quem só foi adicionado vê um pedido (Aceitar /
  Recusar). Bloquear desfaz a amizade e esconde a pessoa; adicionar o código de novo desbloqueia.
- Amigos aparecem na barra de baixo, depois do Fazioni e do Zé. A visita lê o save do amigo na
  conta (`game_saves`) e mostra só para ver; ajudar usa as ajudas do próprio jogador
  (`helpFriend` em `logic.ts`) e não muda nada na fazenda do amigo.
- Chat só entre amigos, até 200 letras, no máximo 15 mensagens por minuto. Palavrões viram `***`
  no banco (`sitio_limpa`), então nem quem burlar o jogo manda palavrão. A janela busca mensagens
  novas a cada 4 s enquanto a conversa está aberta; a lista de amigos é relida a cada minuto.
- Código do jogo: `src/lib/amigos.ts`, `FriendsDialog.tsx`, `FriendFarmView.tsx`.

## Banco
As tabelas foram criadas direto no banco em 2026-12-31 (escolha do Guilherme, para não gastar
crédito do Lovable), então não estão nas migrações do Lovable. Se uma migração futura do Lovable
falhar porque um destes objetos já existe, falar com o suporte do Lovable.

As quatro tabelas têm RLS ligado e nenhuma política: os jogadores não leem nem escrevem nelas.
Tudo passa pelas funções `security definer` abaixo, que conferem `auth.uid()`.

```sql

create table if not exists public.sitio_perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 16),
  codigo text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{6}$'),
  criado_em timestamptz not null default now()
);

-- Uma linha por pedido; a amizade vale quando existem as duas direções.
create table if not exists public.sitio_amizades (
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (de, para),
  check (de <> para)
);
create index if not exists sitio_amizades_para on public.sitio_amizades (para);

create table if not exists public.sitio_bloqueios (
  quem uuid not null references auth.users(id) on delete cascade,
  bloqueado uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (quem, bloqueado)
);

create table if not exists public.sitio_mensagens (
  id bigint generated always as identity primary key,
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 200),
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists sitio_mensagens_conversa
  on public.sitio_mensagens (least(de, para), greatest(de, para), id desc);
create index if not exists sitio_mensagens_nao_lidas on public.sitio_mensagens (para) where not lida;
create index if not exists sitio_mensagens_de on public.sitio_mensagens (de, criado_em desc);

alter table public.sitio_perfis enable row level security;
alter table public.sitio_amizades enable row level security;
alter table public.sitio_bloqueios enable row level security;
alter table public.sitio_mensagens enable row level security;
revoke all on public.sitio_perfis, public.sitio_amizades, public.sitio_bloqueios,
  public.sitio_mensagens from anon, authenticated;

-- Troca palavrões por *** (sem diferenciar maiúsculas).
create or replace function public.sitio_limpa(t text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(t,
    '\m(porra|caralho|krl|crl|merda|bosta|puta|puto|putaria|putinha|fdp|pqp|vsf|tnc|foda|fodase|foder|fode|fodido|fodida|cu|cuzao|cuzão|buceta|boceta|xoxota|xereca|piroca|pica|pinto|punheta|viado|arrombado|arrombada|vagabunda|vagabundo|vadia|otario|otário|otaria|otária|babaca|imbecil|retardado|retardada|cacete|safada|safado|corno|corna|bucetuda|fuck|fucking|shit|bitch|dick|pussy|asshole|cunt|nigger|nigga)(s|es)?\M',
    '***', 'gi')
$$;

create or replace function public.sitio_sao_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from sitio_amizades where de = a and para = b)
     and exists (select 1 from sitio_amizades where de = b and para = a)
     and not exists (select 1 from sitio_bloqueios
                     where (quem = a and bloqueado = b) or (quem = b and bloqueado = a))
$$;
revoke execute on function public.sitio_sao_amigos(uuid, uuid) from public, anon, authenticated;

create or replace function public.sitio_eu() returns uuid
language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login' using errcode = '42501'; end if;
  return auth.uid();
end $$;

-- Lê o perfil (nome e código); com um nome, cria ou troca o nome.
create or replace function public.sitio_meu_perfil(p_nome text default null)
returns table (nome text, codigo text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  eu uuid := sitio_eu();
  n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  c text;
begin
  if p_nome is not null then
    if char_length(n) < 2 or char_length(n) > 16 then raise exception 'nome_tamanho'; end if;
    if sitio_limpa(n) <> n then raise exception 'nome_feio'; end if;
    if exists (select 1 from sitio_perfis where user_id = eu) then
      update sitio_perfis set nome = n where user_id = eu;
    else
      loop
        c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
                 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6));
        exit when not exists (select 1 from sitio_perfis where codigo = c);
      end loop;
      insert into sitio_perfis (user_id, nome, codigo) values (eu, n, c);
    end if;
  end if;
  return query select p.nome, p.codigo from sitio_perfis p where p.user_id = eu;
end $$;

-- Pede amizade pelo código. Vira amizade quando o outro também adiciona (ou já tinha adicionado).
create or replace function public.sitio_adicionar(p_codigo text) returns text
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := sitio_eu();
  outro sitio_perfis;
begin
  if not exists (select 1 from sitio_perfis where user_id = eu) then raise exception 'sem_perfil'; end if;
  select * into outro from sitio_perfis where codigo = upper(btrim(p_codigo));
  if outro.user_id is null then raise exception 'codigo'; end if;
  if outro.user_id = eu then raise exception 'voce'; end if;
  if (select count(*) from sitio_amizades where de = eu) >= 200 then raise exception 'muitos'; end if;
  delete from sitio_bloqueios where quem = eu and bloqueado = outro.user_id;
  insert into sitio_amizades (de, para) values (eu, outro.user_id) on conflict do nothing;
  return outro.nome;
end $$;

create or replace function public.sitio_remover(p_amigo uuid, p_bloquear boolean default false)
returns void
language plpgsql security definer set search_path = public as $$
declare eu uuid := sitio_eu();
begin
  delete from sitio_amizades where (de = eu and para = p_amigo) or (de = p_amigo and para = eu);
  if p_bloquear then
    insert into sitio_bloqueios (quem, bloqueado) values (eu, p_amigo) on conflict do nothing;
  end if;
end $$;

-- Amigos (as duas direções), pedidos recebidos e enviados, com nível e mensagens não lidas.
create or replace function public.sitio_amigos()
returns table (id uuid, nome text, codigo text, estado text, nivel int, xp int, nao_lidas int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare eu uuid := sitio_eu();
begin
  return query
  with ligados as (
    select coalesce(a.para, b.de) as outro,
      case when a.de is not null and b.de is not null then 'amigo'
           when b.de is not null then 'pedido' else 'enviado' end as estado
    from (select de, para from sitio_amizades where de = eu) a
    full join (select de, para from sitio_amizades where para = eu) b on b.de = a.para
  )
  select l.outro, p.nome, p.codigo, l.estado,
    case when l.estado = 'amigo' and jsonb_typeof(j.d -> 'level') = 'number'
         then floor((j.d ->> 'level')::numeric)::int end,
    case when l.estado = 'amigo' and jsonb_typeof(j.d -> 'xp') = 'number'
         then floor((j.d ->> 'xp')::numeric)::int end,
    (select count(*)::int from sitio_mensagens m
      where m.de = l.outro and m.para = eu and not m.lida and l.estado = 'amigo')
  from ligados l
  join sitio_perfis p on p.user_id = l.outro
  left join game_saves s on s.user_id = l.outro and s.game = 'sitio' and l.estado = 'amigo'
  left join lateral (select safe_jsonb(s.data) as d) j on true
  where not exists (select 1 from sitio_bloqueios k
                    where (k.quem = eu and k.bloqueado = l.outro)
                       or (k.quem = l.outro and k.bloqueado = eu))
  order by (l.estado = 'pedido') desc, p.nome;
end $$;

-- O save do Sítio de um amigo, só para ver.
create or replace function public.sitio_fazenda(p_amigo uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare eu uuid := sitio_eu();
begin
  if not sitio_sao_amigos(eu, p_amigo) then raise exception 'amigo'; end if;
  return (select data from game_saves where user_id = p_amigo and game = 'sitio');
end $$;

-- Últimas mensagens da conversa (mais novas primeiro) e marca as recebidas como lidas.
create or replace function public.sitio_conversa(p_amigo uuid, p_depois bigint default 0)
returns table (id bigint, minha boolean, texto text, criado_em timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare eu uuid := sitio_eu();
begin
  if not sitio_sao_amigos(eu, p_amigo) then raise exception 'amigo'; end if;
  update sitio_mensagens set lida = true where de = p_amigo and para = eu and not lida;
  return query
  select m.id, m.de = eu, m.texto, m.criado_em from sitio_mensagens m
  where least(m.de, m.para) = least(eu, p_amigo) and greatest(m.de, m.para) = greatest(eu, p_amigo)
    and m.id > coalesce(p_depois, 0)
  order by m.id desc limit 50;
end $$;

create or replace function public.sitio_enviar(p_amigo uuid, p_texto text)
returns table (id bigint, minha boolean, texto text, criado_em timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  eu uuid := sitio_eu();
  t text := sitio_limpa(btrim(coalesce(p_texto, '')));
begin
  if not sitio_sao_amigos(eu, p_amigo) then raise exception 'amigo'; end if;
  if char_length(t) < 1 or char_length(t) > 200 then raise exception 'tamanho'; end if;
  if (select count(*) from sitio_mensagens
      where de = eu and criado_em > now() - interval '1 minute') >= 15 then
    raise exception 'rapido';
  end if;
  return query
  insert into sitio_mensagens as m (de, para, texto) values (eu, p_amigo, t)
  returning m.id, true, m.texto, m.criado_em;
end $$;

revoke execute on function public.sitio_limpa(text) from public, anon, authenticated;
revoke execute on function public.sitio_eu() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'sitio_meu_perfil(text)', 'sitio_adicionar(text)', 'sitio_remover(uuid, boolean)',
    'sitio_amigos()', 'sitio_fazenda(uuid)', 'sitio_conversa(uuid, bigint)', 'sitio_enviar(uuid, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
```


## Nome reservado "Fazioni" (01/01/2027)
Pedido do Guilherme: a conta sitiopedevento@gmail.com é a conta do Fazioni (mestre, em
`admin_users`, perfil "Fazioni"). `sitio_meu_perfil` recusa com `nome_reservado` qualquer nome
que, sem acentos, espaços e trocando 0/1/3/4 por o/i/e/a, contenha "fazioni", a não ser para
contas de `admin_users`. Trecho acrescentado depois do teste de palavrão:

```sql
if regexp_replace(translate(lower(n), 'áàâãäéèêëíìîïóòôõöúùûüç0134', 'aaaaaeeeeiiiiooooouuuucoiea'), '[^a-z]', '', 'g') like '%fazioni%'
   and not exists (select 1 from admin_users a where a.user_id = eu) then
  raise exception 'nome_reservado';
end if;
```
Feito direto no banco (fora das migrações do Lovable), como o resto destas funções.
