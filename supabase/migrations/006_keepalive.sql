-- 006: sinal de vida para o Supabase grátis não pausar por inatividade.
-- Uma tabela de uma só linha e uma função que lhe escreve a hora atual.
-- Chamada pelo cron da Vercel (/api/keepalive) e pelo GitHub Actions, duas vezes por dia.
create table if not exists public.keepalive (
  id int primary key default 1 check (id = 1),
  visto_em timestamptz not null default now(),
  vezes bigint not null default 0
);
alter table public.keepalive enable row level security; -- sem políticas: ninguém lê nem escreve diretamente

create or replace function public.keepalive() returns timestamptz
language sql security definer set search_path = public as $$
  insert into public.keepalive (id, visto_em, vezes) values (1, now(), 1)
  on conflict (id) do update set visto_em = now(), vezes = public.keepalive.vezes + 1
  returning visto_em;
$$;
revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
