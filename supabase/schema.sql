-- Hôpital Virtuel : base de données des comptes (Supabase).
-- À coller tel quel dans Supabase → SQL Editor → New query → Run. On peut le relancer sans risque.
--
-- Principe de sécurité (Row Level Security) :
--   • chacun ne peut écrire que SES scores et SON profil ;
--   • on ne voit le pseudo et les scores des autres que si on est dans un même groupe d'amis ;
--   • on entre dans un groupe uniquement avec son code d'invitation.

-- ───────────── Tables ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 2 and 24),
  created_at timestamptz not null default now()
);

create table if not exists public.results (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  case_id text not null check (char_length(case_id) <= 60),
  best numeric(4,1) not null check (best between 0 and 20),
  last numeric(4,1) check (last between 0 and 20),
  attempts int not null default 1 check (attempts between 0 and 100000),
  detail jsonb check (detail is null or pg_column_size(detail) < 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, case_id)
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  case_id text not null check (char_length(case_id) <= 60),
  created_by uuid not null default auth.uid() references public.profiles on delete cascade,
  message text check (message is null or char_length(message) <= 140),
  created_at timestamptz not null default now()
);
create index if not exists challenges_group_idx on public.challenges (group_id, created_at desc);
create index if not exists members_user_idx on public.group_members (user_id);

-- ───────────── Fonctions utilitaires (sans récursion de RLS) ─────────────
create or replace function public.is_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid());
$$;

create or replace function public.shares_group(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members a join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other);
$$;

-- Créer un groupe : on en devient membre, un code d'invitation est généré.
create or replace function public.create_group(p_name text) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups; c text;
begin
  if auth.uid() is null then raise exception 'Connecte-toi d''abord.'; end if;
  if not exists (select 1 from profiles where id = auth.uid()) then raise exception 'Choisis d''abord un pseudo.'; end if;
  if (select count(*) from group_members where user_id = auth.uid()) >= 20 then raise exception 'Tu es déjà dans 20 groupes.'; end if;
  loop -- 6 caractères faciles à lire (sans 0/O ni 1/I)
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') into c
      from generate_series(1, 6);
    exit when not exists (select 1 from groups where code = c);
  end loop;
  insert into groups (name, code, created_by) values (left(trim(p_name), 40), c, auth.uid()) returning * into g;
  insert into group_members (group_id, user_id) values (g.id, auth.uid());
  return g;
end $$;

-- Rejoindre un groupe avec son code.
create or replace function public.join_group(p_code text) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'Connecte-toi d''abord.'; end if;
  if not exists (select 1 from profiles where id = auth.uid()) then raise exception 'Choisis d''abord un pseudo.'; end if;
  select * into g from groups where code = upper(trim(p_code));
  if g.id is null then raise exception 'Code inconnu. Vérifie-le auprès de ton ami.'; end if;
  if (select count(*) from group_members where group_id = g.id) >= 100 then raise exception 'Ce groupe est complet (100 membres).'; end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g;
end $$;

revoke all on function public.create_group(text), public.join_group(text), public.is_member(uuid), public.shares_group(uuid) from public, anon;
grant execute on function public.create_group(text), public.join_group(text), public.is_member(uuid), public.shares_group(uuid) to authenticated;

-- ───────────── Sécurité ligne par ligne ─────────────
alter table public.profiles enable row level security;
alter table public.results enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.challenges enable row level security;

drop policy if exists "profil: lire" on public.profiles;
drop policy if exists "profil: créer" on public.profiles;
drop policy if exists "profil: modifier" on public.profiles;
create policy "profil: lire" on public.profiles for select to authenticated using (id = auth.uid() or public.shares_group(id));
create policy "profil: créer" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profil: modifier" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "scores: lire" on public.results;
drop policy if exists "scores: créer" on public.results;
drop policy if exists "scores: modifier" on public.results;
drop policy if exists "scores: effacer" on public.results;
create policy "scores: lire" on public.results for select to authenticated using (user_id = auth.uid() or public.shares_group(user_id));
create policy "scores: créer" on public.results for insert to authenticated with check (user_id = auth.uid());
create policy "scores: modifier" on public.results for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "scores: effacer" on public.results for delete to authenticated using (user_id = auth.uid());

drop policy if exists "groupes: lire" on public.groups;
create policy "groupes: lire" on public.groups for select to authenticated using (public.is_member(id));

drop policy if exists "membres: lire" on public.group_members;
drop policy if exists "membres: quitter" on public.group_members;
create policy "membres: lire" on public.group_members for select to authenticated using (public.is_member(group_id));
create policy "membres: quitter" on public.group_members for delete to authenticated using (user_id = auth.uid());

drop policy if exists "défis: lire" on public.challenges;
drop policy if exists "défis: créer" on public.challenges;
drop policy if exists "défis: effacer" on public.challenges;
create policy "défis: lire" on public.challenges for select to authenticated using (public.is_member(group_id));
create policy "défis: créer" on public.challenges for insert to authenticated with check (created_by = auth.uid() and public.is_member(group_id));
create policy "défis: effacer" on public.challenges for delete to authenticated using (created_by = auth.uid());

-- Les visiteurs non connectés n'ont accès à rien.
revoke all on public.profiles, public.results, public.groups, public.group_members, public.challenges from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.results to authenticated;
grant select on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, delete on public.challenges to authenticated;
