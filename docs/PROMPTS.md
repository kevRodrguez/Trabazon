# Prompts para construir con IA

## Cómo usar estos prompts

Son 12 prompts en orden, uno por bloque del plan de 90 minutos, más prompts de rescate. Están pensados para un agente de código con acceso al repositorio y a la terminal (Claude Code, Cursor o similar), idealmente con el MCP de Supabase conectado.

- Pegar el **Prompt 0** al inicio de la sesión; los demás asumen ese contexto.
- Un prompt a la vez. Probar el resultado en el celular antes de pasar al siguiente.
- Terminar cada prompt con commit y push (los prompts ya lo piden).
- Lo que está entre corchetes, como \[TRAMOS\], se reemplaza con tus datos preparados antes del jueves.
- Si un paso falla dos veces, usar el prompt de rescate correspondiente en lugar de insistir.

**Prompts cortos + especificación completa en el repositorio.** Los prompts no repiten todo el plan; el detalle vive en `docs/PLAN.md` y `docs/DESIGN.md` (ver Implementación › Documentación del repositorio). El agente lee esos archivos en cada paso, así cada prompt queda breve y no se pierde ningún detalle del esquema, la lógica o el diseño. Pegar todo el documento en cada prompt gastaría contexto y tiempo; mandar los prompts sin el documento dejaría al agente adivinando.

## Antes del Prompt 1: la especificación en el repositorio

1. Exportar este documento a Markdown y guardarlo como `docs/PLAN.md`.
2. Copiar la sección "Diseño visual y personajes" y los SVG de los personajes del lienzo a `docs/DESIGN.md`.
3. Crear `CLAUDE.md` con el texto del Prompt 0.
4. Commit "docs: especificación" y push.

## Prompt 0: contexto del proyecto

Se pega una vez al inicio. Define el producto, el stack y las reglas que el agente debe respetar en todos los pasos.

```plain
Vamos a construir en 90 minutos, para el Supabase Builder Day, una app web llamada "Trabazón" (en inglés "Jammed"): el estado en tiempo real de carreteras clave de cualquier ciudad, divididas en tramos, empezando por la carretera Los Chorros (El Salvador), con reportes de la comunidad al estilo Waze.

Producto:
- Pantalla principal = estado por tramo (fluido, lento, detenido, cerrado, sin_datos) con una vista 3D de la carretera y una franja de tramos debajo.
- Reportar cuesta 2 toques: botón flotante -> tipo (accidente, trafico, deslave, obra, cierre, despejado) -> tramo. Sin registro (Supabase Auth anónima).
- El estado se calcula en Postgres con corroboración (3 usuarios distintos en 10 min = confirmado) y caducidad por tipo.
- Ranking público por tramo con la moneda Chorritos y alertas por correo según días y horarios.
- Modelo de datos genérico (regions -> corridors -> segments) para sumar cualquier carretera de cualquier ciudad; Los Chorros es el primer corredor.

Stack:
- Next.js 15 (App Router, TypeScript, Tailwind), @supabase/supabase-js y @supabase/ssr.
- three, @react-three/fiber y @react-three/drei para la 3D.
- Supabase: Postgres, RLS, Auth anónima, Realtime, Storage, Edge Functions (Deno), pg_cron y pg_net.
- Resend para correo, llamado desde una Edge Function. Sin IA dentro de la app en esta versión. Despliegue en Vercel con el dominio https://trabazon.lat.

La especificación completa está en docs/PLAN.md (arquitectura, esquema, lógica, ranking, alertas, demo) y docs/DESIGN.md (colores, tipografía, personajes). Léelos antes de cada tarea y síguelos; si un prompt contradice esos archivos, pregúntame.

Reglas para ti:
- Bilingüe español/inglés desde el primer prompt: todos los textos de interfaz viven en messages/es.json y messages/en.json (next-intl o un diccionario propio), nunca escritos en los componentes. Idioma inicial según el navegador, selector ES/EN en el encabezado guardado en una cookie. Los datos de la base (nombres de tramos y ciudades) no se traducen.
- Mobile first (390 px), estilo de docs/DESIGN.md (fondo crema, bordes gruesos, colores de estado y un personaje por estado), botones táctiles de al menos 56 px, textos en español.
- Ningún dato de Los Chorros escrito en componentes: todo sale de la base de datos.
- Nunca expongas claves secretas en el cliente; solo NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.
- Cambios pequeños y funcionales; al terminar cada tarea, corre el build, haz commit con un mensaje claro y push.
- Si algo es ambiguo, elige la opción más simple que funcione y dime cuál elegiste.
```

## Prompt 1: proyecto y cliente de Supabase (min 0–5)

```text
Crea el proyecto Next.js 15 con TypeScript, Tailwind y App Router en esta carpeta. Instala @supabase/supabase-js, @supabase/ssr, three, @react-three/fiber, @react-three/drei y qrcode.react.

Crea:
- lib/supabase/client.ts (navegador) y lib/supabase/server.ts (servidor con cookies) usando @supabase/ssr.
- .env.local.example con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.
- Un hook useAnonSession que, al montar, llama a supabase.auth.signInAnonymously() si no hay sesión.
- app/page.tsx con un enlace provisional a /c/los-chorros; la landing page se construye en el Prompt 8b.
- Layout con modo oscuro por defecto, fuente del sistema y viewport para móvil.

Verifica que el build pase, haz commit "setup" y push.
```

## Prompt 2: migración SQL y datos de Los Chorros (min 5–18)

```text
Crea supabase/migrations/0001_init.sql y supabase/seed.sql, y aplícalos al proyecto de Supabase (usa el MCP de Supabase si está disponible; si no, dame el SQL para pegarlo en el editor).

Esquema:
- Enums: report_type (accidente, trafico, deslave, obra, cierre, despejado), segment_status (fluido, lento, detenido, cerrado, sin_datos), confidence_level (reportado, confirmado).
- Activa la extensión postgis.
- regions(id, name, country, timezone)
- corridors(id, region_id, slug unique, name, description, is_active)
- segments(id, corridor_id, position, name, landmark, path jsonb, geom geography(LineString, 4326) con índice GIST) -- path = arreglo de puntos [x,y,z] normalizados entre -1 y 1
- reports(id, segment_id, user_id default auth.uid(), type, note, photo_path, lat, lng, distance_m, on_site boolean, created_at, expires_at)
- report_votes(report_id, user_id, still_there bool, created_at) con PK compuesta
- segment_state(segment_id PK, status, confidence, top_type, report_count, updated_at)
- (sin corridor_summaries: el resumen con IA está fuera de alcance)
- alert_subscriptions(id, user_id, email, corridor_id, segment_ids uuid[] null = todos, types report_type[], days_of_week smallint[] (0=domingo), start_time time, end_time time, active bool, created_at)
- alert_deliveries(id, subscription_id, segment_id, status, sent_at)

Lógica:
- Trigger before insert en reports: fija expires_at según tipo (trafico 30 min, accidente 60, obra 120, deslave y cierre 180, despejado 30) y rechaza si el mismo user_id reportó el mismo segmento hace menos de 2 minutos.
- Función recompute_segment_state(seg uuid) security definer: con reportes vigentes, el tipo más grave define el estado (deslave/cierre=cerrado, accidente=detenido, trafico/obra=lento, nada=fluido, sin historial=sin_datos); dos 'despejado' de usuarios distintos más recientes que el último reporte negativo devuelven fluido; confidence=confirmado si 3+ usuarios distintos reportaron el tipo principal en 10 min (los votos still_there=true cuentan). Upsert en segment_state.
- Trigger after insert en reports y report_votes que llama a recompute_segment_state.
- pg_cron cada minuto: recalcula todos los segmentos de corredores activos.
- Función nearest_segment(lat, lng) con PostGIS: tramo más cercano del corredor, distancia en metros y on_site (150 m o menos). Un trigger before insert en reports calcula distance_m y on_site cuando llegan lat y lng.
- RPC corridor_geojson(slug) que devuelva los tramos como GeoJSON con su estado.

Seguridad:
- RLS en todas las tablas. Lectura pública de regions, corridors, segments, segment_state y reports vigentes. Insert en reports y report_votes solo autenticados con user_id = auth.uid(). alert_subscriptions: cada usuario solo las suyas. Nadie escribe segment_state ni alert_deliveries desde el cliente.
- Agrega segment_state y reports a la publicación supabase_realtime.
- Bucket de Storage "report-photos" público en lectura, escritura solo autenticados.

seed.sql: región San Salvador (America/El_Salvador), corredor slug los-chorros "Carretera Los Chorros", y estos tramos en orden: [TRAMOS con nombre y punto de referencia], con geom tomado de [GEOJSON de OpenStreetMap cortado por tramos]. Si no te doy coordenadas, genera para cada tramo un path estilizado que forme una carretera sinuosa de cañón continua entre tramos.

Después genera lib/types.ts con los tipos de la base de datos. Recuérdame activar "Anonymous sign-ins" en Auth. Commit "database" y push.
```

## Prompt 3: pantalla móvil y reporte en un toque (min 18–32)

```text
Crea app/c/[slug]/page.tsx: carga en el servidor el corredor por slug con sus segmentos ordenados por position, su segment_state. 404 si no existe.

Componentes (mobile first, 390 px, estilo de docs/DESIGN.md):
- StatusHeader: nombre del corredor, peor estado actual y "hace X min" del último cambio.
- Vista 3D protagonista: el espacio "scene-slot" ocupa casi todo el ancho y unos 500 px de alto, con el estado general encima (chip con personaje) y un botón "Ampliar 3D" a /c/[slug]/3d.
- SegmentList: por defecto muestra solo el tramo del usuario y el siguiente (sin ubicación, los dos primeros) y una píldora "Ver más" que despliega todos, para que el mapa tenga el protagonismo. Una fila por tramo con barra de color, nombre, landmark, ícono del tipo principal, número de reportes y etiqueta "confirmado" o "reportado". Al tocar, hace scroll arriba, anima la vista 3D hacia ese tramo (zoom y resaltado en lima, botón "Ver todo" para volver) y despliega los reportes vigentes del tramo con un botón "¿Sigue ahí?" que inserta en report_votes.
- ReportButton: botón flotante circular de 72 px abajo a la derecha.
- ReportSheet: hoja inferior con 6 botones grandes en grilla 2x3 (ícono, texto y color por tipo). Al elegir tipo, muestra los tramos como botones grandes; pide la ubicación y usa nearest_segment: el tramo donde está el usuario va preseleccionado con la píldora "Estás aquí"; cualquier otro tramo muestra la píldora "No estás aquí" y se puede enviar igual (modo demo, NEXT_PUBLIC_ALLOW_REMOTE_REPORTS=true). Guarda lat y lng en el reporte. El insert ocurre al tocar el tramo, sin botón de confirmar. Toast "Enviado · Deshacer" 5 s (deshacer = delete del propio reporte; agrega la política RLS de delete con user_id = auth.uid()). Muestra el error del límite de 2 minutos en lenguaje amable.
- Aviso de seguridad la primera vez: "Reporta solo si no vas manejando o si va un acompañante" (guardar en localStorage dentro de try/catch).
- Botón "Compartir por WhatsApp" que arma un texto con el estado de cada tramo y la URL, usando navigator.share o copiando al portapapeles.

Colores y personajes: crea components/Mascot.tsx con los 5 personajes SVG de docs/DESIGN.md (props status y size) y úsalo en el bloque principal y en cada tramo. Nunca uses solo color: siempre texto y personaje. Deja un espacio reservado arriba (unos 500 px, protagonista) para la vista 3D con id "scene-slot".

Prueba un reporte de punta a punta, haz commit "ui" y push. Luego dime los pasos para desplegar en Vercel con las variables de entorno.
```

## Prompt 4: tiempo real (min 35–45)

```text
Agrega Realtime a la página del corredor:
- Un hook useCorridorLive(corridorId, initialData) que se suscribe con supabase.channel a postgres_changes de segment_state (UPDATE e INSERT) y de reports (INSERT) filtrando por los segmentos del corredor.
- Al llegar un cambio, actualiza el estado local sin recargar y marca el tramo como "recién cambiado" durante 2 s (pulso de color en SegmentList).
- Indicador "En vivo" con punto verde cuando el canal está SUBSCRIBED; si se cae, vuelve a consultar cada 5 s como respaldo.
- Limpia la suscripción al desmontar.

Pruébalo abriendo la app en dos pestañas e insertando un reporte en una. Commit "realtime" y push.
```

## Prompt 5: mapa 3D realista, ubicación y seguimiento (min 45–60)

```text
Construye la vista 3D realista con MapLibre GL JS (respaldo: la escena estilizada con @react-three/fiber descrita en docs/PLAN.md).

- Mapa con terreno 3D usando [PROVEEDOR DE TESELAS Y ELEVACIÓN] (clave en NEXT_PUBLIC_MAP_KEY), estilo oscuro sobrio, cámara inclinada unos 60° y orientada a lo largo de la carretera.
- Fuente GeoJSON con los tramos del corredor desde la RPC corridor_geojson. Capa de línea ancha con borde crema y color por estado; se actualiza con Realtime de segment_state.
- Marcadores HTML: el personaje (Mascot) sobre cada tramo con problemas y el número de cada tramo, tocable.
- Pin del usuario con navigator.geolocation.watchPosition. Botón "Seguirme" que mantiene la cámara sobre el pin y se apaga al arrastrar el mapa. Cuando el usuario pasa de un tramo a otro (nearest_segment), resalta el tramo activo.
- En el tablero, el mapa ocupa unos 500 px; tocar una tarjeta de tramo hace scroll arriba, vuela la cámara a ese tramo (encuadre de su geom) y lo resalta en lima; "Ver todo" vuelve al corredor completo.
- Vista ampliada app/c/[slug]/3d/page.tsx: mapa a pantalla completa, botones acercar, alejar, ver todo y seguirme, chips T1 a T5 y hoja inferior con el tramo seleccionado (personaje, estado, reportes vigentes con "¿Sigue ahí?" y "Reportar en este tramo").
- Rendimiento: carga el mapa con next/dynamic y ssr:false; sin WebGL, muestra solo la franja de tramos.

Pruébalo en el celular simulando la ubicación. Commit "map-3d" y push.
```

## Prompt 6: ranking y Chorritos (min 60–68)

```text
Implementa el ranking por tramo con la moneda Chorritos (Ch), según la sección "Ranking y Chorritos" de docs/PLAN.md.

Base de datos (nueva migración):
- profiles(user_id PK, username unique (citext, 3 a 20 caracteres, ^[a-zA-Z0-9_]+$), first_name, last_name, avatar_id smallint 0-19, home_corridor_id, show_in_ranking boolean default true, terms_accepted_at, created_at). RLS: cada usuario lee y edita solo su fila; vista pública public_profiles(user_id oculto, username, avatar_id) solo de perfiles con show_in_ranking. Solo usuarios no anónimos pueden crear perfil. Función username_available(text) para la comprobación en vivo, con lista de palabras prohibidas.
- points_ledger(id, user_id, segment_id, report_id, amount, reason, created_at). RLS: nadie escribe desde el cliente; cada usuario lee solo sus filas.
- Función award_points() security definer, llamada por un trigger after update en segment_state cuando un tramo pasa a confirmado: +10 a cada usuario distinto que reportó el tipo confirmado en los últimos 10 min; +5 al autor de un "despejado" cuando otro usuario lo confirma; +2 por cada voto "¿Sigue ahí?". Nunca dos veces por el mismo report_id y nunca más de 50 Ch por usuario por hora.
- Vista segment_leaderboard_weekly(segment_id, username, avatar_id, points, rank): suma de la semana actual (lunes 00:00 en la timezone de la región), sin exponer user_id. Función my_rank(segment_id) que devuelva la posición y los puntos del usuario actual.
- Agrega points_ledger a supabase_realtime.
- award_points solo da puntos a usuarios con sesión iniciada (no anónimos: claim is_anonymous = false en el JWT) y, si ALLOW_REMOTE_REPORTS es false, solo por reportes con on_site = true.

Inicio de sesión:
- Pantalla de inicio con enlace mágico por correo que vincula el correo al usuario anónimo actual (supabase.auth.updateUser con email y confirmación), conservando el mismo user_id.
- Después del enlace, si no tiene perfil, abre app/registro/page.tsx igual al diseño: tarjeta de vista previa ("Así te verán en el ranking"), cuadrícula de 20 mascotas (components/Avatar.tsx con los 20 SVG de docs/DESIGN.md), campo @usuario con estado en vivo (Disponible, Ocupado, Revisa), nombre y apellido marcados como privados, correo de solo lectura, carretera principal (Los Chorros por defecto), interruptor "Aparecer en el ranking público" y casilla de términos, privacidad y no reportar manejando. "Crear mi perfil" guarda en profiles y lleva al ranking.
- Quien no se registra sigue reportando; sus reportes son anónimos y no suman puntos.
- Sin sesión, el botón de Chorritos y el ranking muestran "Inicia sesión para ganar Chorritos"; reportar sigue sin pedir cuenta.

Frontend:
- app/c/[slug]/ranking/page.tsx igual al diseño de docs/DESIGN.md: saldo de Chorritos, chips de tramos, podio top 3, lista hasta el 10 con tu fila resaltada en lima, tarjeta "Cómo ganar Chorritos" y aviso "Nunca reportes manejando".
- Botón morado con la moneda y el saldo en el header del tablero, enlazado al ranking.
- Animación "+10 Ch" cuando llegan puntos por Realtime.

Historia de Instagram:
- Botón "Presumir en mi historia" en el ranking (solo con sesión).
- Ruta app/api/story/route.tsx con ImageResponse de next/og, 1080 x 1920, igual al diseño de docs/DESIGN.md: posición semanal grande, tramo, @usuario, mascota de perfil, Chorritos de la semana, reportes confirmados, cómo se ganan puntos, el dominio trabazon.lat y "Nunca reportes manejando". Solo flexbox (sin grid) y fuentes cargadas como archivo. Deja libres los 230 px de arriba y los 260 px de abajo.
- Al tocar el botón: fetch del PNG y navigator.share con el archivo si navigator.canShare lo permite; si no, descarga la imagen y muestra "Súbela a tu historia de Instagram".

Prueba con 3 usuarios anónimos que reportan lo mismo y verifica que los 3 reciben +10. Commit "ranking" y push.
```

## Prompt 7: alertas por correo (min 68–78)

```text
1) Página app/alertas/page.tsx (mobile first) con formulario: email, corredor (por defecto Los Chorros), tramos (chips, "Todos" por defecto), tipos (chips; por defecto accidente, deslave y cierre), días (7 chips L M M J V S D; por defecto L-V) y horario inicio/fin (inputs time). Guarda en alert_subscriptions con la sesión anónima; lista y permite pausar o borrar las del usuario. Enlace a esta página desde el header del corredor.

2) Edge Function supabase/functions/send-alerts:
- Recibe { segment_id, status, confidence, top_type }.
- Busca suscripciones activas del corredor del tramo, que incluyan el tramo (o todos) y el tipo.
- Calcula día y hora local con la timezone de la región (Intl.DateTimeFormat) y filtra por days_of_week y franja horaria, aceptando franjas que cruzan medianoche.
- Descarta las que tienen un alert_deliveries del mismo tramo y estado en los últimos 30 minutos.
- Envía con Resend (secretos RESEND_API_KEY y ALERT_FROM_EMAIL) un correo corto en HTML simple: asunto "[Estado] en [tramo] · Los Chorros", estado, hace cuánto, personaje del estado y botón a la app. Registra cada envío en alert_deliveries.

3) Trigger after update en segment_state que, si el tramo pasa a confirmado o empeora de estado, llama a send-alerts con pg_net.

Pruébalo con mi correo: crea una suscripción para hoy y la hora actual, e inserta 3 reportes de usuarios distintos. Commit "alerts" y push.
```

## Prompt 8: otros corredores (min 78–84, solo si todo funciona)

```text
Agrega la columna corridors.is_sample boolean default false. Crea supabase/seed_cities.sql con estos corredores de ejemplo, cada uno con su región, timezone correcta, entre 4 y 6 tramos con nombres reales y un path estilizado normalizado: [CORREDORES EXTRA, por ejemplo Anillo Periférico (Ciudad de México), I-35 (Austin), Autopista Central (Santiago)]. Márcalos is_sample = true y agrega unos reportes simulados recientes para que muestren estados variados.

Crea app/ciudades/page.tsx: lista de corredores activos agrupados por país y ciudad, con el peor estado de cada uno, enlazando a /c/[slug]. En la página del corredor, si is_sample es true, muestra una franja visible "Datos de ejemplo".

Confirma que la vista 3D y Realtime funcionan en otro corredor sin cambiar código. Commit "multi-city" y push.
```

## Prompt 8b: landing page y modo español/inglés (min 78–84)

```text
Construye la landing page en app/page.tsx según "Nombre y landing page" de docs/PLAN.md, con el estilo de docs/DESIGN.md (fondo crema, bordes gruesos, sombras duras, morado y lima, personajes). Muy corta, mobile first, una sola pantalla con scroll:

1. Portada: "Trabazón" (EN: "Jammed"), lema "La carretera en vivo, contada por quien la maneja" (EN: "The road, live, told by the people driving it"), botones "Ver Los Chorros en vivo" -> /c/los-chorros y "Elegir ciudad" -> /ciudades (o ancla a la sección de ciudades si /ciudades no existe).
2. Cómo funciona: 3 tarjetas con personaje: Mira (estado por tramo en 3D), Avisa (2 toques, sin cuenta), Confirma y gana Chorritos.
3. Los 5 personajes de estado con color y significado (reutiliza Mascot).
4. Ranking semanal por tramo e historia para Instagram, con un botón a "Entrar".
5. Ciudades: los corredores activos desde la base de datos; los demás, "pronto".
6. Pie: "Nunca reportes manejando", selector ES/EN y "trabazon.lat · Hecho en Supabase Builder Day San Salvador". Sigue el diseño de la landing de docs/DESIGN.md. En el pie, enlaces del creador (abren en otra pestaña): LinkedIn https://www.linkedin.com/in/kevrodrguez/, Instagram https://www.instagram.com/kev_rodrguez/, GitHub https://github.com/kevRodrguez y https://itskev.app/.

Modo español/inglés en toda la app:
- Revisa que ningún texto de interfaz quede escrito en componentes: todo en messages/es.json y messages/en.json, incluidos estados, tipos de reporte, avisos, correos de alerta y la historia de Instagram.
- Selector ES/EN visible en la landing y en el encabezado del tablero; guarda la elección en una cookie y usa el idioma del navegador la primera vez.
- Metadatos y Open Graph en ambos idiomas.

Commit "landing-i18n" y push.
```

## Prompt 9: pulido y QR (min 84–88)

```text
Pulido final, sin agregar funciones nuevas:
- Revisa en 390 px que nada se corte, que los botones midan al menos 56 px y que los textos tengan buen contraste.
- Estados vacíos claros y skeleton mientras carga la 3D.
- Metadatos y Open Graph (título, descripción e imagen simple) para que el enlace se vea bien en WhatsApp.
- Página /demo para proyectar: la vista 3D a pantalla completa, la franja de tramos a un lado y un QR grande (qrcode.react) con https://trabazon.lat/c/los-chorros.
- README con: qué es, captura, servicios de Supabase usados y para qué, cómo correrlo y cómo agregar un corredor.

Commit "polish" y push.
```

## Prompt 10: modo demo de respaldo (min 88–90)

```text
Crea scripts/simulate.ts (ejecutable con npx tsx) que, usando la service role key desde variables de entorno locales, inserte reportes de 5 usuarios ficticios en un tramo indicado por argumento, uno cada 3 segundos, para mostrar el paso de "reportado" a "confirmado" si el wifi de la sala falla. Nunca uses la service role key en el cliente. Commit "demo script" y push final.
```

## Prompts de rescate

Se usan cuando un paso falla dos veces; cada uno pide la solución más corta en lugar de seguir intentando lo mismo.

**R1. La migración falla**

```text
La migración falló con este error: [ERROR]. Corrígela con el cambio más pequeño posible y vuelve a aplicarla. Si el problema está en los triggers o en pg_cron y no se resuelve en un intento, reemplázalos por una vista segment_state_view que calcule el estado al consultarla, y ajusta el frontend para leer de ahí.
```

**R2. Realtime no actualiza**

```text
Realtime no actualiza la pantalla. Revisa en orden: que segment_state y reports estén en la publicación supabase_realtime, que exista política RLS de select para anon y authenticated, que el filtro del canal sea válido y que el estado del canal llegue a SUBSCRIBED. Muéstrame qué encontraste y corrígelo.
```

**R3. La 3D va lenta o no aparece**

```text
La vista 3D [va lenta / no aparece] en el celular. Reduce segmentos del tubo, quita las paredes del cañón si hace falta, baja dpr a 1 y revisa errores en consola. Si en 5 minutos no queda fluida, muéstrala solo en pantallas de más de 768 px.
```

**R4. El correo no llega**

```text
El correo de alerta no llega. Revisa los logs de send-alerts, confirma que el trigger llama a la función con pg_net (revisa net._http_response), que los secretos están cargados y que la suscripción coincide en día, hora local y tipo. Agrega logs claros y corrígelo.
```

**R5. Se acaba el tiempo**

```text
Quedan [N] minutos. Deja todo lo que funciona, oculta lo que está a medias detrás de una bandera, asegúrate de que el build pase y haz commit y push ahora.
```
