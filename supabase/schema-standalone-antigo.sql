-- ============================================================
-- Bolão Top 20 de 2026 — schema Supabase
-- Rode tudo de uma vez no SQL Editor do projeto.
-- ============================================================

-- Perfil (nome que aparece no ranking)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 2 and 30),
  created_at timestamptz not null default now()
);

-- Palpite de cada participante: 20 ids de jogador ('' = vazio)
create table if not exists public.picks (
  user_id uuid primary key references auth.users on delete cascade,
  list text[] not null check (array_length(list, 1) = 20),
  updated_at timestamptz not null default now()
);

-- Quem pode lançar o Top 20 oficial e mexer no prazo
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

-- Configuração única: prazo pra travar palpites e o Top 20 oficial
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  lock_at timestamptz not null default '2026-12-31 23:59:00-03',
  official text[] check (official is null or array_length(official, 1) = 20),
  official_published_at timestamptz
);
insert into public.settings (id) values (1) on conflict do nothing;

-- ---------- helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create or replace function public.is_locked() returns boolean
language sql stable security definer set search_path = public as $$
  select now() >= lock_at or official is not null from settings where id = 1;
$$;

-- Pontuação (igual a src/scoring.js)
-- cravou 10 · erro 1 = 6 · erro 2 = 4 · erro 3 = 3 · erro 4-5 = 2 · no Top 20 = 1 · bônus #1 = +5
create or replace function public.score_top20(p text[], o text[]) returns int
language plpgsql immutable as $$
declare s int := 0; i int; j int; d int;
begin
  if o is null or p is null then return 0; end if;
  for i in 1..20 loop
    if p[i] is null or p[i] = '' then continue; end if;
    j := array_position(o, p[i]);
    if j is null then continue; end if;
    d := abs(i - j);
    s := s + case when d = 0 then 10 when d = 1 then 6 when d = 2 then 4
                  when d = 3 then 3 when d <= 5 then 2 else 1 end;
    if d = 0 and i = 1 then s := s + 5; end if;
  end loop;
  return s;
end $$;

-- Ranking: só mostra os palpites depois do prazo (ninguém copia ninguém)
create or replace function public.leaderboard()
returns table (user_id uuid, name text, score int, exact int, list text[], updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select pk.user_id, pr.name,
         score_top20(pk.list, st.official) as score,
         (select count(*)::int from generate_subscripts(pk.list, 1) i
            where st.official is not null and pk.list[i] <> '' and pk.list[i] = st.official[i]) as exact,
         pk.list, pk.updated_at
  from picks pk
  join profiles pr on pr.id = pk.user_id
  cross join settings st
  where st.id = 1 and (now() >= st.lock_at or st.official is not null)
  order by score desc, exact desc, pk.updated_at asc;
$$;

-- Quantos já palpitaram (pode ver antes do prazo)
create or replace function public.participants() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from picks where exists (select 1 from unnest(list) x where x <> '');
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.picks    enable row level security;
alter table public.admins   enable row level security;
alter table public.settings enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (id = auth.uid());

drop policy if exists "picks read own" on public.picks;
create policy "picks read own" on public.picks for select using (user_id = auth.uid());
drop policy if exists "picks insert own before lock" on public.picks;
create policy "picks insert own before lock" on public.picks for insert
  with check (user_id = auth.uid() and not public.is_locked());
drop policy if exists "picks update own before lock" on public.picks;
create policy "picks update own before lock" on public.picks for update
  using (user_id = auth.uid() and not public.is_locked())
  with check (user_id = auth.uid() and not public.is_locked());

drop policy if exists "admins read own" on public.admins;
create policy "admins read own" on public.admins for select using (user_id = auth.uid());

drop policy if exists "settings read" on public.settings;
create policy "settings read" on public.settings for select using (true);
drop policy if exists "settings admin update" on public.settings;
create policy "settings admin update" on public.settings for update using (public.is_admin()) with check (public.is_admin());

grant execute on function public.leaderboard() to anon, authenticated;
grant execute on function public.participants() to anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_locked() to anon, authenticated;

-- ---------- depois de criar sua conta no app, rode isto pra virar admin ----------
-- insert into public.admins (user_id) select id from auth.users where email = 'SEU_EMAIL_AQUI';
