-- Los Chorros · 5 tramos (trazado aproximado; se refina con docs/data/los-chorros-tramos.json)
with r as (
  insert into public.regions (name, country, timezone)
  values ('San Salvador', 'El Salvador', 'America/El_Salvador') returning id
), c as (
  insert into public.corridors (region_id, slug, name, description)
  select id, 'los-chorros', 'Carretera Los Chorros',
         'CA-1 entre Santa Tecla y Colón, en ampliación y con riesgo de deslaves' from r
  returning id
)
insert into public.segments (corridor_id, position, name, landmark, path, geom)
select c.id, v.position, v.name, v.landmark, v.path::jsonb,
       extensions.st_geogfromtext(v.wkt)
from c, (values
  (1, 'Merliot – El Tanque', 'Salida de Santa Tecla',
   '[[-1,0.1,0.2],[-0.8,0.12,0.1],[-0.6,0.15,0.25]]',
   'LINESTRING(-89.2905 13.6740, -89.2990 13.6755, -89.3075 13.6775)'),
  (2, 'Las Delicias', 'Curvas antes del cañón',
   '[[-0.6,0.15,0.25],[-0.4,0.2,0.0],[-0.2,0.25,-0.2]]',
   'LINESTRING(-89.3075 13.6775, -89.3160 13.6800, -89.3240 13.6830)'),
  (3, 'Turicentro Los Chorros', 'Pozas y paredes de roca',
   '[[-0.2,0.25,-0.2],[0.0,0.3,0.05],[0.2,0.32,0.25]]',
   'LINESTRING(-89.3240 13.6830, -89.3310 13.6860, -89.3385 13.6890)'),
  (4, 'Zona de deslaves', 'Taludes en obra',
   '[[0.2,0.32,0.25],[0.4,0.35,0.0],[0.6,0.38,-0.2]]',
   'LINESTRING(-89.3385 13.6890, -89.3460 13.6930, -89.3535 13.6975)'),
  (5, 'Desvío a Lourdes', 'Entrada a Colón',
   '[[0.6,0.38,-0.2],[0.8,0.4,0.0],[1,0.42,0.15]]',
   'LINESTRING(-89.3535 13.6975, -89.3620 13.7020, -89.3700 13.7060)')
) as v(position, name, landmark, path, wkt);
