-- Bible Quest — login com Google + save na nuvem (Supabase)
-- =====================================================================
-- ESTE é o SQL para rodar no projeto Supabase (SQL Editor → colar → Run).
-- Passo a passo completo: docs/supabase/CONFIGURACAO_LOGIN_GOOGLE.md
--
-- O que ele cria:
--   1. public.player_saves — um save por jogador (perfil, personagem,
--      progresso e preferências em jsonb), ligado à conta do Supabase Auth.
--   2. Políticas RLS: cada jogador só lê/grava/apaga o PRÓPRIO save.
--      Quem não está conectado (anon) não acessa nada.
--   3. public.delete_own_account() — função que apaga a própria conta
--      (e, em cascata, o save). Só quem está conectado pode chamá-la e
--      ela só apaga a conta de quem chamou.
--
-- Pode rodar mais de uma vez sem quebrar (idempotente).
-- A chave service_role NUNCA vai para o jogo; o cliente usa a chave
-- pública (anon/publishable) + o token do jogador, e quem protege os
-- dados são as políticas abaixo.
-- =====================================================================

-- 1) Tabela do save -----------------------------------------------------
create table if not exists public.player_saves (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1 check (schema_version >= 1),
  save           jsonb not null
                   check (jsonb_typeof(save) = 'object')
                   -- teto de 1 MB por save: protege o plano gratuito de abuso
                   check (pg_column_size(save) <= 1048576),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.player_saves is
  'Save do jogador do Bible Quest (perfil, personagem, progresso e preferências em jsonb). Um por conta; RLS só permite o dono.';

-- updated_at sempre carimbado pelo servidor
create or replace function public.player_saves_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists player_saves_touch_updated_at on public.player_saves;
create trigger player_saves_touch_updated_at
  before insert or update on public.player_saves
  for each row execute function public.player_saves_touch_updated_at();

-- 2) RLS: só o dono ------------------------------------------------------
alter table public.player_saves enable row level security;

revoke all on table public.player_saves from public, anon;
grant select, insert, update, delete on table public.player_saves to authenticated;

drop policy if exists "player_saves: dono le" on public.player_saves;
create policy "player_saves: dono le"
  on public.player_saves for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "player_saves: dono cria" on public.player_saves;
create policy "player_saves: dono cria"
  on public.player_saves for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "player_saves: dono atualiza" on public.player_saves;
create policy "player_saves: dono atualiza"
  on public.player_saves for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "player_saves: dono apaga" on public.player_saves;
create policy "player_saves: dono apaga"
  on public.player_saves for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 3) Apagar a própria conta ---------------------------------------------
-- security definer porque apagar de auth.users exige privilégio que o
-- jogador não tem; a função só apaga o auth.uid() de quem chamou, então
-- ninguém consegue apagar a conta de outra pessoa por ela.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'delete_own_account: é preciso estar conectado';
  end if;
  -- o save some junto, pelo "on delete cascade" de player_saves.user_id
  delete from auth.users where id = uid;
end;
$$;

comment on function public.delete_own_account() is
  'Apaga a conta do Bible Quest de quem chama (auth.users + save em cascata). Só authenticated.';

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
