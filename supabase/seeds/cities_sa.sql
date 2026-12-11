-- Corredores de ejemplo Sudamérica (cities-sa). Idempotente. Datos: docs/data/cities/*.json (OSM, ODbL).

do $$
declare rid uuid; cid uuid;
begin
  select c.region_id into rid from public.corridors c where c.slug='autopista-central';
  if rid is null then select id into rid from public.regions where name='Santiago' and country='Chile' limit 1; end if;
  if rid is null then insert into public.regions (name,country,timezone) values ('Santiago','Chile','America/Santiago') returning id into rid;
  else update public.regions set timezone='America/Santiago' where id=rid; end if;
  insert into public.corridors (region_id,slug,name,description,is_active,is_sample)
    values (rid,'autopista-central','Autopista Central','Ruta 5 Sur por Santiago, de Vespucio Norte a Lo Espejo; congestión en el centro y la Alameda.',true,true)
    on conflict (slug) do update set region_id=excluded.region_id,name=excluded.name,description=excluded.description,is_active=true,is_sample=true
    returning id into cid;
  insert into public.segments (corridor_id,position,name,landmark,path,geom)
  select cid,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from (values
  (1,'Vespucio Norte – Independencia','Enlace con Américo Vespucio Norte','[[-0.2453,0,-1.0],[-0.1674,0,-0.8452],[-0.1573,0,-0.824],[-0.1536,0,-0.8137],[-0.1508,0,-0.8001],[-0.1297,0,-0.614]]','LINESTRING(-70.6865 -33.39553, -70.68143 -33.40394, -70.68077 -33.40509, -70.68053 -33.40565, -70.68035 -33.40639, -70.67897 -33.4165)'),
  (2,'Independencia – Río Mapocho','Cruce del Río Mapocho y Costanera Norte','[[-0.1297,0,-0.614],[-0.1243,0,-0.583],[-0.1121,0,-0.5585],[-0.0991,0,-0.5436],[-0.0736,0,-0.5249],[-0.0614,0,-0.5133],[-0.0184,0,-0.4518],[-0.0025,0,-0.4415],[0.1077,0,-0.3936]]','LINESTRING(-70.67897 -33.4165, -70.67862 -33.41818, -70.67783 -33.41951, -70.67698 -33.42032, -70.67532 -33.42134, -70.67453 -33.42197, -70.67173 -33.42531, -70.67069 -33.42587, -70.66352 -33.42847)'),
  (3,'Santiago Centro','Paso por el centro hacia la Alameda','[[0.1077,0,-0.3936],[0.1187,0,-0.3849],[0.1293,0,-0.3702],[0.1496,0,-0.3183],[0.1638,0,-0.1852],[0.1622,0,-0.1692],[0.1501,0,-0.1084],[0.1493,0,-0.0891],[0.1548,0,-0.0469],[0.186,0,0.079]]','LINESTRING(-70.66352 -33.42847, -70.6628 -33.42894, -70.66211 -33.42974, -70.66079 -33.43256, -70.65987 -33.43979, -70.65997 -33.44066, -70.66076 -33.44396, -70.66081 -33.44501, -70.66045 -33.4473, -70.65842 -33.45414)'),
  (4,'Estación Central – Gral. Velásquez','Cruce con la Alameda, inicio de Gral. Velásquez','[[0.186,0,0.079],[0.2081,0,0.1267],[0.21,0,0.1486],[0.2069,0,0.1891],[0.216,0,0.3875],[0.2206,0,0.4039],[0.2432,0,0.4466],[0.2453,0,0.4628],[0.2432,0,0.4768]]','LINESTRING(-70.65842 -33.45414, -70.65698 -33.45673, -70.65686 -33.45792, -70.65706 -33.46012, -70.65647 -33.4709, -70.65617 -33.47179, -70.6547 -33.47411, -70.65456 -33.47499, -70.6547 -33.47575)'),
  (5,'Gral. Velásquez – Lo Espejo','Av. General Velásquez hacia Lo Espejo','[[0.2432,0,0.4768],[0.2312,0,0.5081],[0.2241,0,0.5313],[0.2075,0,0.5674],[0.1533,0,0.7075],[0.0384,0,1.0]]','LINESTRING(-70.6547 -33.47575, -70.65548 -33.47745, -70.65594 -33.47871, -70.65702 -33.48067, -70.66055 -33.48828, -70.66803 -33.50417)')
  ) as v(position,name,landmark,path,wkt)
  on conflict (corridor_id,position) do update set name=excluded.name,landmark=excluded.landmark,path=excluded.path,geom=excluded.geom;
  update public.segment_state set status='lento',confidence='reportado',top_type='trafico',report_count=3,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=1);
  update public.segment_state set status='detenido',confidence='confirmado',top_type='accidente',report_count=5,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=2);
  update public.segment_state set status='lento',confidence='reportado',top_type='obra',report_count=3,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=3);
  update public.segment_state set status='fluido',confidence='reportado',top_type='despejado',report_count=2,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=4);
  update public.segment_state set status='fluido',confidence='confirmado',top_type='despejado',report_count=2,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=5);
end $$;

do $$
declare rid uuid; cid uuid;
begin
  select c.region_id into rid from public.corridors c where c.slug='via-manta-montecristi';
  if rid is null then select id into rid from public.regions where name='Manta' and country='Ecuador' limit 1; end if;
  if rid is null then insert into public.regions (name,country,timezone) values ('Manta','Ecuador','America/Guayaquil') returning id into rid;
  else update public.regions set timezone='America/Guayaquil' where id=rid; end if;
  insert into public.corridors (region_id,slug,name,description,is_active,is_sample)
    values (rid,'via-manta-montecristi','Vía Manta–Montecristi','Salida de Manta por la Av. 4 de Noviembre hasta Montecristi, tráfico pesado en horas pico.',true,true)
    on conflict (slug) do update set region_id=excluded.region_id,name=excluded.name,description=excluded.description,is_active=true,is_sample=true
    returning id into cid;
  insert into public.segments (corridor_id,position,name,landmark,path,geom)
  select cid,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from (values
  (1,'Av. 4 de Noviembre','Salida de Manta por la Av. 4 de Noviembre','[[-0.5752,0,-1.0],[-0.5596,0,-0.9801],[-0.4779,0,-0.8635],[-0.4719,0,-0.8584],[-0.4637,0,-0.8539],[-0.4302,0,-0.8462],[-0.4146,0,-0.8386],[-0.4089,0,-0.8332],[-0.3942,0,-0.8153],[-0.3678,0,-0.7812]]','LINESTRING(-80.71629 -0.95561, -80.71574 -0.95631, -80.71286 -0.96042, -80.71265 -0.9606, -80.71236 -0.96076, -80.71118 -0.96103, -80.71063 -0.9613, -80.71043 -0.96149, -80.70991 -0.96212, -80.70898 -0.96332)'),
  (2,'4 de Noviembre – Av. 113','Cruce con la Av. 113','[[-0.3678,0,-0.7812],[-0.3133,0,-0.7123],[-0.2586,0,-0.6434],[-0.2041,0,-0.5747],[-0.1494,0,-0.5057],[-0.077,0,-0.4127]]','LINESTRING(-80.70898 -0.96332, -80.70706 -0.96575, -80.70513 -0.96818, -80.70321 -0.9706, -80.70128 -0.97303, -80.69873 -0.97631)'),
  (3,'Inicio Vía a Montecristi','Empalme con la Vía Interbarrial','[[-0.077,0,-0.4127],[-0.0572,0,-0.3662],[-0.0373,0,-0.3196],[-0.0189,0,-0.2725],[-0.0004,0,-0.2257],[0.0367,0,-0.1315]]','LINESTRING(-80.69873 -0.97631, -80.69803 -0.97795, -80.69733 -0.97959, -80.69668 -0.98125, -80.69603 -0.9829, -80.69472 -0.98622)'),
  (4,'Vía Manta – Montecristi','Hasta el Redondel de la Tejedora Manabita','[[0.0367,0,-0.1315],[0.0753,0,-0.0387],[0.1377,0,0.0827],[0.1485,0,0.1088],[0.2035,0,0.2654],[0.2557,0,0.4399],[0.2651,0,0.4785],[0.2651,0,0.4952],[0.2722,0,0.5006]]','LINESTRING(-80.69472 -0.98622, -80.69336 -0.98949, -80.69116 -0.99377, -80.69078 -0.99469, -80.68884 -1.00021, -80.687 -1.00636, -80.68667 -1.00772, -80.68667 -1.00831, -80.68642 -1.0085)'),
  (5,'Av. Metropolitana','Av. Metropolitana (E30) rumbo a Montecristi','[[0.2722,0,0.5006],[0.279,0,0.5052],[0.2906,0,0.5208],[0.3547,0,0.6187],[0.435,0,0.7376],[0.4464,0,0.7588],[0.483,0,0.8411],[0.5017,0,0.8754],[0.5752,0,1.0]]','LINESTRING(-80.68642 -1.0085, -80.68618 -1.00866, -80.68577 -1.00921, -80.68351 -1.01266, -80.68068 -1.01685, -80.68028 -1.0176, -80.67899 -1.0205, -80.67833 -1.02171, -80.67574 -1.0261)')
  ) as v(position,name,landmark,path,wkt)
  on conflict (corridor_id,position) do update set name=excluded.name,landmark=excluded.landmark,path=excluded.path,geom=excluded.geom;
  update public.segment_state set status='fluido',confidence='reportado',top_type='despejado',report_count=2,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=1);
  update public.segment_state set status='lento',confidence='reportado',top_type='trafico',report_count=4,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=2);
  update public.segment_state set status='detenido',confidence='confirmado',top_type='accidente',report_count=6,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=3);
  update public.segment_state set status='lento',confidence='reportado',top_type='obra',report_count=3,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=4);
  update public.segment_state set status='fluido',confidence='reportado',top_type='despejado',report_count=1,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=5);
end $$;

do $$
declare rid uuid; cid uuid;
begin
  select c.region_id into rid from public.corridors c where c.slug='circunvalacion-rosario';
  if rid is null then select id into rid from public.regions where name='Rosario' and country='Argentina' limit 1; end if;
  if rid is null then insert into public.regions (name,country,timezone) values ('Rosario','Argentina','America/Argentina/Buenos_Aires') returning id into rid;
  else update public.regions set timezone='America/Argentina/Buenos_Aires' where id=rid; end if;
  insert into public.corridors (region_id,slug,name,description,is_active,is_sample)
    values (rid,'circunvalacion-rosario','Avenida de Circunvalación','Circunvalación 25 de Mayo (A008) de Rosario, lado oeste, con mucho tránsito de camiones.',true,true)
    on conflict (slug) do update set region_id=excluded.region_id,name=excluded.name,description=excluded.description,is_active=true,is_sample=true
    returning id into cid;
  insert into public.segments (corridor_id,position,name,landmark,path,geom)
  select cid,v.position,v.name,v.landmark,v.path::jsonb,extensions.st_geogfromtext(v.wkt) from (values
  (1,'Autopista a Córdoba','Empalme con la Ruta 9 hacia Córdoba','[[0.2106,0,-1.0],[0.1809,0,-0.9826],[0.1553,0,-0.9635],[0.1379,0,-0.9484],[0.1188,0,-0.9277],[0.099,0,-0.9006],[0.0579,0,-0.8303],[0.0218,0,-0.7801]]','LINESTRING(-60.70052 -32.87283, -60.70225 -32.87368, -60.70374 -32.87461, -60.70475 -32.87535, -60.70586 -32.87636, -60.70701 -32.87768, -60.7094 -32.88111, -60.7115 -32.88356)'),
  (2,'Fisherton – Circunvalación','Costado noroeste, barrio Fisherton','[[0.0218,0,-0.7801],[-0.1639,0,-0.5178],[-0.1752,0,-0.4992],[-0.1854,0,-0.4799],[-0.1964,0,-0.4535],[-0.2008,0,-0.4398]]','LINESTRING(-60.7115 -32.88356, -60.72229 -32.89636, -60.72295 -32.89727, -60.72354 -32.89821, -60.72418 -32.8995, -60.72444 -32.90017)'),
  (3,'Circunvalación Oeste','Lado oeste de la Av. de Circunvalación 25 de Mayo','[[-0.2008,0,-0.4398],[-0.2063,0,-0.4162],[-0.2096,0,-0.3961],[-0.2106,0,-0.3648],[-0.2088,0,-0.3434],[-0.1983,0,-0.2682],[-0.1958,0,-0.1693],[-0.1933,0,-0.1051]]','LINESTRING(-60.72444 -32.90017, -60.72476 -32.90132, -60.72495 -32.9023, -60.72501 -32.90383, -60.7249 -32.90487, -60.72429 -32.90854, -60.72415 -32.91337, -60.724 -32.9165)'),
  (4,'Circunvalación Sur-Oeste','Curva hacia el sur de la ciudad','[[-0.1933,0,-0.1051],[-0.1893,0,0.034],[-0.1854,0,0.132],[-0.1795,0,0.2012],[-0.1733,0,0.2939],[-0.1676,0,0.4494],[-0.1637,0,0.5084],[-0.1596,0,0.6176]]','LINESTRING(-60.724 -32.9165, -60.72377 -32.92329, -60.72354 -32.92807, -60.7232 -32.93145, -60.72284 -32.93597, -60.72251 -32.94356, -60.72228 -32.94644, -60.72204 -32.95177)'),
  (5,'Rumbo a Villa G. Gálvez','Tramo final hacia el sur, Ruta A008','[[-0.1596,0,0.6176],[-0.1534,0,0.7164],[-0.1449,0,0.7707],[-0.1343,0,0.8295],[-0.1105,0,0.9141],[-0.1028,0,0.9367],[-0.0772,0,1.0]]','LINESTRING(-60.72204 -32.95177, -60.72168 -32.95659, -60.72119 -32.95924, -60.72057 -32.96211, -60.71919 -32.96624, -60.71874 -32.96734, -60.71725 -32.97043)')
  ) as v(position,name,landmark,path,wkt)
  on conflict (corridor_id,position) do update set name=excluded.name,landmark=excluded.landmark,path=excluded.path,geom=excluded.geom;
  update public.segment_state set status='fluido',confidence='reportado',top_type='despejado',report_count=2,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=1);
  update public.segment_state set status='lento',confidence='reportado',top_type='trafico',report_count=3,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=2);
  update public.segment_state set status='lento',confidence='confirmado',top_type='obra',report_count=4,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=3);
  update public.segment_state set status='detenido',confidence='reportado',top_type='accidente',report_count=3,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=4);
  update public.segment_state set status='fluido',confidence='reportado',top_type='despejado',report_count=2,updated_at=now() where segment_id=(select id from public.segments where corridor_id=cid and position=5);
end $$;
