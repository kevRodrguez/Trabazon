-- Las funciones de trigger no deben ser invocables como RPC (advisor 0028/0029).
-- corridor_geojson y nearest_segment quedan públicas a propósito.
revoke execute on function public.reports_before_insert() from public, anon, authenticated;
revoke execute on function public.reports_after_change() from public, anon, authenticated;
revoke execute on function public.report_votes_after_insert() from public, anon, authenticated;
revoke execute on function public.segments_after_insert() from public, anon, authenticated;
