-- Trabazón · esquema base (ver docs/PLAN.md)
create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Enums
create type public.report_type as enum ('accidente','trafico','deslave','obra','cierre','despejado');
create type public.segment_status as enum ('fluido','lento','detenido','cerrado','sin_datos');
create type public.confidence_level as enum ('reportado','confirmado');

-- Geografía
create table public.regions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null,
  timezone text not null default 'UTC'
);

create table public.corridors (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions(id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  is_sample boolean not null default false
);
create index corridors_region_idx on public.corridors(region_id);

create table public.segments (
  id uuid primary key default gen_random_uuid(),
  corridor_id uuid not null references public.corridors(id) on delete cascade,
  position smallint not null,
  name text not null,
  landmark text,
  path jsonb not null default '[]'::jsonb,          -- [[x,y,z], ...] normalizado -1..1 (respaldo R3F)
  geom extensions.geography(LineString, 4326),       -- trazado real
  unique (corridor_id, position)
);
create index segments_geom_idx on public.segments using gist (geom);

-- Reportes
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  segment_id uuid not null references public.segments(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type public.report_type not null,
  note text check (char_length(note) <= 280),
  photo_path text,
  lat double precision,
  lng double precision,
  distance_m double precision,
  on_site boolean,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()
);
create index reports_segment_expires_idx on public.reports(segment_id, expires_at desc);
create index reports_user_segment_idx on public.reports(user_id, segment_id, created_at desc);

create table public.report_votes (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  still_there boolean not null,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);
create index report_votes_user_idx on public.report_votes(user_id);

create table public.segment_state (
  segment_id uuid primary key references public.segments(id) on delete cascade,
  status public.segment_status not null default 'sin_datos',
  confidence public.confidence_level not null default 'reportado',
  top_type public.report_type,
  report_count integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Alertas
create table public.alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  corridor_id uuid not null references public.corridors(id) on delete cascade,
  segment_ids uuid[],                                  -- null = todos
  types public.report_type[] not null default array['accidente','deslave','cierre']::public.report_type[],
  days_of_week smallint[] not null default array[1,2,3,4,5]::smallint[],  -- 0 = domingo
  start_time time not null default '05:30',
  end_time time not null default '08:30',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index alert_subscriptions_user_idx on public.alert_subscriptions(user_id);
create index alert_subscriptions_corridor_idx on public.alert_subscriptions(corridor_id) where active;

create table public.alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.alert_subscriptions(id) on delete cascade,
  segment_id uuid not null references public.segments(id) on delete cascade,
  status public.segment_status not null,
  sent_at timestamptz not null default now()
);
create index alert_deliveries_lookup_idx on public.alert_deliveries(subscription_id, segment_id, sent_at desc);

-- ── Lógica ──────────────────────────────────────────────────────────────

-- Gravedad por tipo (mayor = peor)
create or replace function public.report_severity(t public.report_type)
returns int language sql immutable set search_path = '' as $$
  select case t when 'deslave' then 4 when 'cierre' then 4 when 'accidente' then 3
                when 'trafico' then 2 when 'obra' then 2 else 0 end
$$;

create or replace function public.status_for_type(t public.report_type)
returns public.segment_status language sql immutable set search_path = '' as $$
  select (case t when 'deslave' then 'cerrado' when 'cierre' then 'cerrado'
                 when 'accidente' then 'detenido' when 'trafico' then 'lento'
                 when 'obra' then 'lento' else 'fluido' end)::public.segment_status
$$;

create or replace function public.status_rank(s public.segment_status)
returns int language sql immutable set search_path = '' as $$
  select case s when 'cerrado' then 4 when 'detenido' then 3 when 'lento' then 2
                when 'fluido' then 1 else 0 end
$$;

-- Tramo más cercano (cualquier corredor activo; opcionalmente filtrado por corredor)
create or replace function public.nearest_segment(p_lat double precision, p_lng double precision, p_corridor_id uuid default null)
returns table (segment_id uuid, distance_m double precision, on_site boolean)
language sql stable security definer set search_path = '' as $$
  select s.id,
         extensions.st_distance(s.geom, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography) as d,
         extensions.st_distance(s.geom, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography) <= 150
  from public.segments s
  join public.corridors c on c.id = s.corridor_id and c.is_active
  where s.geom is not null and (p_corridor_id is null or s.corridor_id = p_corridor_id)
  order by s.geom operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
  limit 1
$$;

-- before insert: caducidad, antiabuso y distancia
create or replace function public.reports_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_dist double precision;
begin
  new.user_id := coalesce(new.user_id, auth.uid());
  new.created_at := now();
  new.expires_at := now() + case new.type
    when 'trafico' then interval '30 minutes'
    when 'accidente' then interval '60 minutes'
    when 'obra' then interval '120 minutes'
    when 'deslave' then interval '180 minutes'
    when 'cierre' then interval '180 minutes'
    else interval '30 minutes' end;

  if exists (select 1 from public.reports r
             where r.user_id = new.user_id and r.segment_id = new.segment_id
               and r.created_at > now() - interval '2 minutes') then
    raise exception 'RATE_LIMIT: espera 2 minutos para volver a reportar este tramo'
      using errcode = 'P0001';
  end if;

  if new.lat is not null and new.lng is not null then
    select extensions.st_distance(s.geom, extensions.st_setsrid(extensions.st_makepoint(new.lng, new.lat), 4326)::extensions.geography)
      into v_dist from public.segments s where s.id = new.segment_id and s.geom is not null;
    new.distance_m := v_dist;
    new.on_site := v_dist is not null and v_dist <= 150;
  else
    new.distance_m := null;
    new.on_site := false;
  end if;
  return new;
end $$;

create trigger reports_before_insert before insert on public.reports
for each row execute function public.reports_before_insert();

-- Recalcular estado de un tramo
create or replace function public.recompute_segment_state(seg uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_top public.report_type;
  v_status public.segment_status;
  v_conf public.confidence_level := 'reportado';
  v_count int;
  v_last_negative timestamptz;
  v_clear_users int;
  v_corroborators int;
  v_ever boolean;
begin
  select exists(select 1 from public.reports where segment_id = seg) into v_ever;

  select max(created_at) into v_last_negative
  from public.reports where segment_id = seg and expires_at > now() and type <> 'despejado';

  select count(distinct user_id) into v_clear_users
  from public.reports where segment_id = seg and expires_at > now() and type = 'despejado'
    and (v_last_negative is null or created_at > v_last_negative);

  select count(*) into v_count from public.reports where segment_id = seg and expires_at > now();

  if v_last_negative is null or v_clear_users >= 2 then
    v_status := case when v_ever then 'fluido' else 'sin_datos' end;
    v_top := case when v_clear_users > 0 then 'despejado'::public.report_type else null end;
    if v_clear_users >= 2 then v_conf := 'confirmado'; end if;
  else
    select type into v_top from public.reports
    where segment_id = seg and expires_at > now() and type <> 'despejado'
    group by type order by public.report_severity(type) desc, count(*) desc limit 1;
    v_status := public.status_for_type(v_top);

    select count(distinct u) into v_corroborators from (
      select r.user_id as u from public.reports r
      where r.segment_id = seg and r.type = v_top and r.created_at > now() - interval '10 minutes'
      union
      select v.user_id from public.report_votes v join public.reports r on r.id = v.report_id
      where r.segment_id = seg and r.type = v_top and v.still_there and v.created_at > now() - interval '10 minutes'
    ) x;
    if v_corroborators >= 3 then v_conf := 'confirmado'; end if;
  end if;

  insert into public.segment_state as ss (segment_id, status, confidence, top_type, report_count, updated_at)
  values (seg, v_status, v_conf, v_top, v_count, now())
  on conflict (segment_id) do update
    set status = excluded.status, confidence = excluded.confidence, top_type = excluded.top_type,
        report_count = excluded.report_count,
        updated_at = case when ss.status is distinct from excluded.status
                            or ss.confidence is distinct from excluded.confidence
                            or ss.report_count is distinct from excluded.report_count
                          then now() else ss.updated_at end
    where ss.status is distinct from excluded.status
       or ss.confidence is distinct from excluded.confidence
       or ss.top_type is distinct from excluded.top_type
       or ss.report_count is distinct from excluded.report_count;
end $$;

create or replace function public.reports_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.recompute_segment_state(coalesce(new.segment_id, old.segment_id));
  return null;
end $$;

create trigger reports_after_insert after insert or delete on public.reports
for each row execute function public.reports_after_change();

create or replace function public.report_votes_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.recompute_segment_state((select segment_id from public.reports where id = new.report_id));
  return null;
end $$;

create trigger report_votes_after_insert after insert on public.report_votes
for each row execute function public.report_votes_after_insert();

create or replace function public.recompute_all_segments()
returns void language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  for s in select sg.id from public.segments sg join public.corridors c on c.id = sg.corridor_id where c.is_active loop
    perform public.recompute_segment_state(s);
  end loop;
end $$;

-- Estado inicial al crear un tramo
create or replace function public.segments_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.segment_state(segment_id) values (new.id) on conflict do nothing;
  return null;
end $$;
create trigger segments_after_insert after insert on public.segments
for each row execute function public.segments_after_insert();

-- GeoJSON del corredor con su estado
create or replace function public.corridor_geojson(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('type','FeatureCollection','features', coalesce(jsonb_agg(
    jsonb_build_object('type','Feature','id', s.position,
      'geometry', extensions.st_asgeojson(s.geom::extensions.geometry)::jsonb,
      'properties', jsonb_build_object('segment_id', s.id, 'position', s.position, 'name', s.name,
        'landmark', s.landmark, 'status', coalesce(st.status,'sin_datos'),
        'confidence', coalesce(st.confidence,'reportado'), 'top_type', st.top_type,
        'report_count', coalesce(st.report_count,0)))
    order by s.position), '[]'::jsonb))
  from public.segments s
  join public.corridors c on c.id = s.corridor_id
  left join public.segment_state st on st.segment_id = s.id
  where c.slug = p_slug and s.geom is not null
$$;

-- Cron: cada minuto
select cron.schedule('recompute-segments', '* * * * *', $$select public.recompute_all_segments()$$);

-- ── Seguridad ────────────────────────────────────────────────────────────
alter table public.regions enable row level security;
alter table public.corridors enable row level security;
alter table public.segments enable row level security;
alter table public.reports enable row level security;
alter table public.report_votes enable row level security;
alter table public.segment_state enable row level security;
alter table public.alert_subscriptions enable row level security;
alter table public.alert_deliveries enable row level security;

create policy "regions_read" on public.regions for select to anon, authenticated using (true);
create policy "corridors_read" on public.corridors for select to anon, authenticated using (true);
create policy "segments_read" on public.segments for select to anon, authenticated using (true);
create policy "segment_state_read" on public.segment_state for select to anon, authenticated using (true);

create policy "reports_read_active" on public.reports for select to anon, authenticated
  using (expires_at > now() or user_id = (select auth.uid()));
create policy "reports_insert_own" on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reports_delete_own" on public.reports for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "votes_read" on public.report_votes for select to anon, authenticated using (true);
create policy "votes_insert_own" on public.report_votes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "votes_update_own" on public.report_votes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "subs_select_own" on public.alert_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "subs_insert_own" on public.alert_subscriptions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "subs_update_own" on public.alert_subscriptions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "subs_delete_own" on public.alert_subscriptions for delete to authenticated using (user_id = (select auth.uid()));
-- alert_deliveries: sin políticas = sin acceso desde el cliente

revoke execute on function public.recompute_segment_state(uuid) from public, anon, authenticated;
revoke execute on function public.recompute_all_segments() from public, anon, authenticated;
grant execute on function public.nearest_segment(double precision, double precision, uuid) to anon, authenticated;
grant execute on function public.corridor_geojson(text) to anon, authenticated;

-- Realtime
alter publication supabase_realtime add table public.segment_state, public.reports;

-- Storage
insert into storage.buckets (id, name, public) values ('report-photos', 'report-photos', true)
on conflict (id) do nothing;
create policy "report_photos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'report-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
