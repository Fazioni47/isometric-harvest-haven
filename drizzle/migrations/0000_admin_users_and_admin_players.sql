create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
insert into public.admin_users(user_id)
  select id from auth.users where lower(email) = 'mercadofazioni@gmail.com'
  on conflict do nothing;

create or replace function public.safe_jsonb(t text) returns jsonb
language plpgsql immutable set search_path = public as $$
begin return t::jsonb; exception when others then return null; end $$;
revoke execute on function public.safe_jsonb(text) from public, anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid())
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_players()
returns table (user_id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz,
  game text, level int, money numeric, fama numeric, day int, saved_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
  select u.id, u.email::text, u.created_at, u.last_sign_in_at, s.game,
    (case when jsonb_typeof(j.d -> (case when s.game = 'fazioni' then 'lvl' else 'level' end)) = 'number'
          then floor((j.d ->> (case when s.game = 'fazioni' then 'lvl' else 'level' end))::numeric)::int end),
    (case when jsonb_typeof(j.d -> (case when s.game = 'fazioni' then 'money' else 'coins' end)) = 'number'
          then (j.d ->> (case when s.game = 'fazioni' then 'money' else 'coins' end))::numeric end),
    (case when s.game = 'fazioni' and jsonb_typeof(j.d -> 'fama') = 'number' then round((j.d ->> 'fama')::numeric, 2) end),
    (case when s.game = 'fazioni' and jsonb_typeof(j.d -> 'day') = 'number' then floor((j.d ->> 'day')::numeric)::int end),
    s.updated_at
  from auth.users u
  left join public.game_saves s on s.user_id = u.id
  left join lateral (select public.safe_jsonb(s.data) as d) j on true
  order by coalesce(s.updated_at, u.last_sign_in_at) desc nulls last;
end $$;
revoke execute on function public.admin_players() from public, anon;
grant execute on function public.admin_players() to authenticated;