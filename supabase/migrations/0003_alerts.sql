-- Dispara send-alerts cuando un tramo pasa a confirmado o empeora de estado.
create or replace function public.segment_state_notify_alerts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.confidence = 'confirmado' and old.confidence is distinct from 'confirmado')
     or public.status_rank(new.status) > public.status_rank(old.status) then
    if new.status <> 'sin_datos' then
      perform net.http_post(
        url := 'https://dnptpsvjntgabgteruuc.supabase.co/functions/v1/send-alerts',
        headers := '{"Content-Type":"application/json"}'::jsonb,
        body := jsonb_build_object('segment_id', new.segment_id, 'status', new.status, 'confidence', new.confidence, 'top_type', new.top_type)
      );
    end if;
  end if;
  return null;
end $$;

drop trigger if exists segment_state_alerts on public.segment_state;
create trigger segment_state_alerts after update on public.segment_state
  for each row execute function public.segment_state_notify_alerts();

revoke execute on function public.segment_state_notify_alerts() from public, anon, authenticated;
