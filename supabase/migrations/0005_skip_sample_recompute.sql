-- El cron no recalcula corredores de ejemplo: sus estados se escriben a mano (seed_cities.sql).
create or replace function public.recompute_all_segments()
returns void language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  for s in select sg.id from public.segments sg join public.corridors c on c.id = sg.corridor_id where c.is_active and not c.is_sample loop
    perform public.recompute_segment_state(s);
  end loop;
end $$;
revoke execute on function public.recompute_all_segments() from public, anon, authenticated;
