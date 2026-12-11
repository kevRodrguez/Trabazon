-- Trabazón · ranking y Chorritos (ver docs/PLAN.md › Registro y perfil, › Ranking y Chorritos)
create extension if not exists citext with schema extensions;

-- ── Perfiles ─────────────────────────────────────────────────────────────
-- Palabras prohibidas (lista corta; se compara sin mayúsculas y como subcadena)
create or replace function public.username_banned(u text)
returns boolean language sql immutable set search_path = '' as $$
  select exists (
    select 1 from unnest(array[
      'admin','root','soporte','support','trabazon','moderador','staff','oficial',
      'puta','puto','mierda','verga','culero','pendejo','cerote','maricon','fuck','shit','nazi','hitler'
    ]) w where position(w in lower(u)) > 0
  )
$$;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username extensions.citext not null unique
    check (char_length(username::text) between 3 and 20
           and username::text ~ '^[a-zA-Z0-9_]+$'
           and not public.username_banned(username::text)),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  avatar_id smallint not null default 0 check (avatar_id between 0 and 19),
  home_corridor_id uuid references public.corridors(id) on delete set null,
  show_in_ranking boolean not null default true,
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy "profiles_insert_own_registered" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid())
              and ((select auth.jwt()) ->> 'is_anonymous')::boolean is not true);
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Vista pública: solo @usuario y mascota, sin user_id. Es "definer view" a propósito
-- (salta la RLS de profiles) y solo expone columnas públicas.
create view public.public_profiles with (security_invoker = false) as
  select username::text as username, avatar_id from public.profiles where show_in_ranking;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;

-- Comprobación en vivo: 'ok' | 'invalid' | 'banned' | 'taken'
create or replace function public.username_available(p_username text)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if p_username is null or char_length(p_username) not between 3 and 20 or p_username !~ '^[a-zA-Z0-9_]+$' then
    return 'invalid';
  end if;
  if public.username_banned(p_username) then return 'banned'; end if;
  if exists (select 1 from public.profiles p
             where lower(p.username::text) = lower(p_username)
               and p.user_id is distinct from (select auth.uid())) then
    return 'taken';
  end if;
  return 'ok';
end $$;
grant execute on function public.username_available(text) to anon, authenticated;

-- ── Libro de Chorritos ───────────────────────────────────────────────────
create table public.points_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  segment_id uuid not null references public.segments(id) on delete cascade,
  report_id uuid references public.reports(id) on delete set null,
  amount integer not null check (amount > 0),
  reason text not null check (reason in ('confirmed','clear_confirmed','vote')),
  created_at timestamptz not null default now()
);
create unique index points_ledger_once_per_report on public.points_ledger(user_id, report_id, reason) where report_id is not null;
create index points_ledger_user_created_idx on public.points_ledger(user_id, created_at desc);
create index points_ledger_segment_created_idx on public.points_ledger(segment_id, created_at desc);

alter table public.points_ledger enable row level security;
revoke all on public.points_ledger from anon, authenticated;
grant select on public.points_ledger to authenticated;
create policy "ledger_select_own" on public.points_ledger for select to authenticated
  using (user_id = (select auth.uid()));
-- Sin políticas de escritura: solo funciones security definer.

alter publication supabase_realtime add table public.points_ledger;

-- Solo usuarios con sesión iniciada (no anónimos) ganan puntos
create or replace function public.is_registered_user(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where u.id = p_user and coalesce(u.is_anonymous, false) = false)
$$;

-- Otorga puntos respetando: no anónimos, una vez por report_id/razón, tope 50 Ch por hora
create or replace function public.grant_points(p_user uuid, p_segment uuid, p_report uuid, p_amount int, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_hour int; v_amount int;
begin
  if p_user is null or not public.is_registered_user(p_user) then return; end if;
  -- ALLOW_REMOTE_REPORTS: permitido en la demo (no se filtra por on_site).
  select coalesce(sum(amount), 0) into v_hour from public.points_ledger
  where user_id = p_user and created_at > now() - interval '1 hour';
  v_amount := least(p_amount, 50 - v_hour);
  if v_amount <= 0 then return; end if;
  insert into public.points_ledger(user_id, segment_id, report_id, amount, reason)
  values (p_user, p_segment, p_report, v_amount, p_reason)
  on conflict do nothing;
end $$;

-- Trigger en segment_state: reparte puntos mientras el tramo está confirmado
create or replace function public.award_points()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if new.confidence <> 'confirmado' or new.top_type is null then return null; end if;

  if new.top_type = 'despejado' then
    -- +5 al autor de un "despejado" que otra persona confirmó
    for r in
      select distinct on (d.user_id) d.id, d.user_id from public.reports d
      where d.segment_id = new.segment_id and d.type = 'despejado' and d.expires_at > now()
        and exists (select 1 from public.reports o
                    where o.segment_id = d.segment_id and o.type = 'despejado'
                      and o.expires_at > now() and o.user_id <> d.user_id)
      order by d.user_id, d.created_at desc
    loop
      if not exists (select 1 from public.points_ledger l
                     where l.user_id = r.user_id and l.segment_id = new.segment_id
                       and l.reason = 'clear_confirmed' and l.created_at > now() - interval '30 minutes') then
        perform public.grant_points(r.user_id, new.segment_id, r.id, 5, 'clear_confirmed');
      end if;
    end loop;
  else
    -- +10 a cada usuario distinto que reportó el tipo confirmado en los últimos 10 min
    for r in
      select distinct on (x.user_id) x.id, x.user_id from public.reports x
      where x.segment_id = new.segment_id and x.type = new.top_type
        and x.created_at > now() - interval '10 minutes'
      order by x.user_id, x.created_at desc
    loop
      if not exists (select 1 from public.points_ledger l
                     where l.user_id = r.user_id and l.segment_id = new.segment_id
                       and l.reason = 'confirmed' and l.created_at > now() - interval '30 minutes') then
        perform public.grant_points(r.user_id, new.segment_id, r.id, 10, 'confirmed');
      end if;
    end loop;
  end if;
  return null;
end $$;

create trigger segment_state_award_points after update on public.segment_state
for each row when (new.confidence = 'confirmado')
execute function public.award_points();

-- +2 por responder "¿Sigue ahí?" (una vez por reporte)
create or replace function public.award_vote_points()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_seg uuid; v_author uuid;
begin
  select segment_id, user_id into v_seg, v_author from public.reports where id = new.report_id;
  if v_seg is null or v_author = new.user_id then return null; end if;
  perform public.grant_points(new.user_id, v_seg, new.report_id, 2, 'vote');
  return null;
end $$;

create trigger report_votes_award_points after insert on public.report_votes
for each row execute function public.award_vote_points();

revoke execute on function public.grant_points(uuid, uuid, uuid, int, text) from public, anon, authenticated;
revoke execute on function public.award_points() from public, anon, authenticated;
revoke execute on function public.award_vote_points() from public, anon, authenticated;
revoke execute on function public.is_registered_user(uuid) from public, anon, authenticated;

-- ── Ranking semanal por tramo ────────────────────────────────────────────
-- Semana desde el lunes 00:00 en la timezone de la región. Sin user_id; solo show_in_ranking.
-- Definer view a propósito (agrega points_ledger, que por RLS solo ve su dueño).
create view public.segment_leaderboard_weekly with (security_invoker = false) as
with week as (
  select s.id as segment_id,
         (date_trunc('week', now() at time zone rg.timezone) at time zone rg.timezone) as starts_at
  from public.segments s
  join public.corridors c on c.id = s.corridor_id
  join public.regions rg on rg.id = c.region_id
),
totals as (
  select l.segment_id, l.user_id, sum(l.amount)::int as points
  from public.points_ledger l join week w on w.segment_id = l.segment_id and l.created_at >= w.starts_at
  group by l.segment_id, l.user_id
)
select t.segment_id, p.username::text as username, p.avatar_id, t.points,
       rank() over (partition by t.segment_id order by t.points desc)::int as rank
from totals t join public.profiles p on p.user_id = t.user_id
where p.show_in_ranking;
revoke all on public.segment_leaderboard_weekly from anon, authenticated;
grant select on public.segment_leaderboard_weekly to anon, authenticated;

-- Posición y puntos de la semana del usuario actual en un tramo (+ reportes confirmados)
create or replace function public.my_rank(p_segment_id uuid)
returns table (rank int, points int, confirmed_reports int)
language sql stable security definer set search_path = '' as $$
  with week as (
    select (date_trunc('week', now() at time zone rg.timezone) at time zone rg.timezone) as starts_at
    from public.segments s join public.corridors c on c.id = s.corridor_id
    join public.regions rg on rg.id = c.region_id where s.id = p_segment_id
  ),
  totals as (
    select l.user_id, sum(l.amount)::int as points,
           count(*) filter (where l.reason in ('confirmed','clear_confirmed'))::int as confirmed
    from public.points_ledger l, week w
    where l.segment_id = p_segment_id and l.created_at >= w.starts_at
    group by l.user_id
  ),
  ranked as (
    select t.*, rank() over (order by t.points desc)::int as rk from totals t
    left join public.profiles p on p.user_id = t.user_id
    where coalesce(p.show_in_ranking, true) or t.user_id = (select auth.uid())
  )
  select r.rk, r.points, r.confirmed from ranked r where r.user_id = (select auth.uid())
  union all
  select null::int, 0, 0 where not exists (select 1 from ranked r where r.user_id = (select auth.uid()))
$$;
grant execute on function public.my_rank(uuid) to authenticated;

-- Saldo total de Chorritos del usuario actual
create or replace function public.my_balance()
returns int language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(amount), 0)::int from public.points_ledger where user_id = (select auth.uid())
$$;
grant execute on function public.my_balance() to authenticated;
