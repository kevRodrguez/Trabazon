-- Corredores de ejemplo (is_sample = true). Estados escritos directo en segment_state.
-- El cron de recálculo los ignora (migración 0005). Idempotente: borra y recrea.

delete from public.corridors where slug='anillo-periferico';
with r as (insert into public.regions (name,country,timezone) values ('Ciudad de México','México','America/Mexico_City') returning id),
 c as (insert into public.corridors (region_id,slug,name,description,is_sample) select id,'anillo-periferico','Anillo Periférico','Periférico de Ciudad de México, de Toreo a Cuemanco (datos de ejemplo)',true from r returning id)
insert into public.segments (corridor_id,position,name,landmark,path,geom)
select c.id,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from c, (values
  (1,'Toreo – Lomas','Toreo de Cuatro Caminos','[[-0.5753, 0, -1.0], [-0.6651, 0, -0.8429], [-0.7468, 0, -0.7069]]','LINESTRING(-99.2183 19.4527, -99.226 19.44, -99.233 19.429)'),
  (2,'Lomas – Observatorio','Reforma Lomas','[[-0.7468, 0, -0.7069], [-0.5951, 0, -0.4719], [-0.3711, 0, -0.3296]]','LINESTRING(-99.233 19.429, -99.22 19.41, -99.2008 19.3985)'),
  (3,'Observatorio – San Jerónimo','Cruce con Av. Barranca del Muerto','[[-0.3711, 0, -0.3296], [-0.4201, 0, 0.0229], [-0.5368, 0, 0.3939]]','LINESTRING(-99.2008 19.3985, -99.205 19.37, -99.215 19.34)'),
  (4,'San Jerónimo – Perisur','Plaza Perisur','[[-0.5368, 0, 0.3939], [-0.3617, 0, 0.6413], [-0.28, 0, 0.8392]]','LINESTRING(-99.215 19.34, -99.2 19.32, -99.193 19.304)'),
  (5,'Perisur – Cuemanco','Canal de Cuemanco','[[-0.28, 0, 0.8392], [-0.0117, 0, 0.8887], [0.7468, 0, 1.0]]','LINESTRING(-99.193 19.304, -99.17 19.3, -99.105 19.291)')
) as v(position,name,landmark,path,wkt);
update public.segment_state set status='lento', report_count=3, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='anillo-periferico' and s.position=1);
update public.segment_state set status='detenido', report_count=4, confidence='confirmado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='anillo-periferico' and s.position=2);
update public.segment_state set status='fluido', report_count=2, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='anillo-periferico' and s.position=3);
update public.segment_state set status='lento', report_count=3, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='anillo-periferico' and s.position=4);
update public.segment_state set status='fluido', report_count=4, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='anillo-periferico' and s.position=5);

delete from public.corridors where slug='i-35-austin';
with r as (insert into public.regions (name,country,timezone) values ('Austin','Estados Unidos','America/Chicago') returning id),
 c as (insert into public.corridors (region_id,slug,name,description,is_sample) select id,'i-35-austin','I-35','I-35 por Austin, de Rundberg a Ben White, en reconstrucción (datos de ejemplo)',true from r returning id)
insert into public.segments (corridor_id,position,name,landmark,path,geom)
select c.id,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from c, (values
  (1,'Rundberg – US-290','Rundberg Ln','[[0.1555, 0, -1.0], [0.1857, 0, -0.8414], [0.2321, 0, -0.6532]]','LINESTRING(-97.7106 30.3568, -97.708 30.345, -97.704 30.331)'),
  (2,'US-290 – 51st St','Cruce con US-290','[[0.2321, 0, -0.6532], [0.1393, 0, -0.4785], [0.0696, 0, -0.3441]]','LINESTRING(-97.704 30.331, -97.712 30.318, -97.718 30.308)'),
  (3,'51st St – MLK Jr. Blvd','Universidad de Texas','[[0.0696, 0, -0.3441], [-0.0232, 0, -0.1022], [-0.0847, 0, 0.0323]]','LINESTRING(-97.718 30.308, -97.726 30.29, -97.7313 30.28)'),
  (4,'Downtown – Riverside','Centro de Austin','[[-0.0847, 0, 0.0323], [-0.1393, 0, 0.2473], [-0.1219, 0, 0.4274]]','LINESTRING(-97.7313 30.28, -97.736 30.264, -97.7345 30.2506)'),
  (5,'Riverside – Ben White','Ben White Blvd','[[-0.1219, 0, 0.4274], [-0.1103, 0, 0.7043], [-0.2321, 0, 1.0]]','LINESTRING(-97.7345 30.2506, -97.7335 30.23, -97.744 30.208)')
) as v(position,name,landmark,path,wkt);
update public.segment_state set status='fluido', report_count=3, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='i-35-austin' and s.position=1);
update public.segment_state set status='lento', report_count=4, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='i-35-austin' and s.position=2);
update public.segment_state set status='detenido', report_count=2, confidence='confirmado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='i-35-austin' and s.position=3);
update public.segment_state set status='cerrado', report_count=3, confidence='confirmado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='i-35-austin' and s.position=4);
update public.segment_state set status='lento', report_count=4, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='i-35-austin' and s.position=5);

delete from public.corridors where slug='autopista-central';
with r as (insert into public.regions (name,country,timezone) values ('Santiago','Chile','America/Santiago') returning id),
 c as (insert into public.corridors (region_id,slug,name,description,is_sample) select id,'autopista-central','Autopista Central','Eje norte-sur de Santiago, de Quilicura a San Bernardo (datos de ejemplo)',true from r returning id)
insert into public.segments (corridor_id,position,name,landmark,path,geom)
select c.id,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from c, (values
  (1,'Quilicura – Vespucio Norte','Américo Vespucio Norte','[[-0.0531, 0, -1.0], [-0.0152, 0, -0.8636], [0.0228, 0, -0.7727]]','LINESTRING(-70.7 -33.38, -70.695 -33.395, -70.69 -33.405)'),
  (2,'Independencia – Costanera','Río Mapocho','[[0.0228, 0, -0.7727], [0.0758, 0, -0.5455], [0.0455, 0, -0.4364]]','LINESTRING(-70.69 -33.405, -70.683 -33.43, -70.687 -33.442)'),
  (3,'Estación Central','Estación Central','[[0.0455, 0, -0.4364], [0.0379, 0, -0.3455], [0.0228, 0, -0.2727]]','LINESTRING(-70.687 -33.442, -70.688 -33.452, -70.69 -33.46)'),
  (4,'General Velásquez – Lo Espejo','Av. General Velásquez','[[0.0228, 0, -0.2727], [0.0758, 0, -0.0909], [0.1289, 0, 0.1818]]','LINESTRING(-70.69 -33.46, -70.683 -33.48, -70.676 -33.51)'),
  (5,'Lo Espejo – San Bernardo','Nos','[[0.1289, 0, 0.1818], [0.0, 0, 0.4545], [-0.1289, 0, 1.0]]','LINESTRING(-70.676 -33.51, -70.693 -33.54, -70.71 -33.6)')
) as v(position,name,landmark,path,wkt);
update public.segment_state set status='fluido', report_count=3, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='autopista-central' and s.position=1);
update public.segment_state set status='lento', report_count=4, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='autopista-central' and s.position=2);
update public.segment_state set status='detenido', report_count=2, confidence='confirmado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='autopista-central' and s.position=3);
update public.segment_state set status='fluido', report_count=3, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='autopista-central' and s.position=4);
update public.segment_state set status='sin_datos', report_count=0, confidence='reportado', updated_at=now() where segment_id=(select s.id from public.segments s join public.corridors c on c.id=s.corridor_id where c.slug='autopista-central' and s.position=5);
