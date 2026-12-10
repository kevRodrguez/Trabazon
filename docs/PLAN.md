# Plan de implementación

## Resumen

Trabazón (en inglés, Jammed) es una app Next.js conectada a Supabase que muestra el estado en vivo de Los Chorros por tramos, en una vista 3D, y recibe reportes con un toque. El modelo de datos está hecho para cualquier carretera; Los Chorros es el primer corredor y las carreteras de las otras 13 sedes son un extra si sobra tiempo.

Reglas de [Supabase Builder Day](https://supabase.com/builderday) que condicionan el plan:

- **San Salvador es una de las 14 sedes** (10 de diciembre, 16:00–20:00). El público de la sala conoce Los Chorros.
- **Se empieza desde cero.** La página pide crear un repositorio nuevo cuando empieza el reto. Antes del jueves solo se preparan cuentas, claves, datos y estos prompts, no código.
- **Entrega:** repositorio público en GitHub, proyecto real funcionando y, opcionalmente, un enlace de vista previa. Hay que hacer push durante el reto, no solo al final.
- **Votación desde el minuto 1.** Los votos se ocultan hasta el minuto 60 y luego el ranking es público hasta el 90. Conviene tener una URL desplegada temprano.
- **Final global:** los 3 mejores de cada ciudad (42 proyectos) pasan a una final que elige el equipo de Supabase.

## Arquitectura

El celular habla directo con Supabase mediante la API; Postgres calcula el estado de cada tramo y Realtime lo empuja a todos los celulares abiertos. El envío de correo, que necesita una clave secreta, corre en una Edge Function. El resumen con IA quedó fuera de alcance en esta versión.

&#91;embedded content: arquitectura · app, Supabase y servicios externos\]

No hay un backend propio aparte: las rutas de servidor de Next.js solo se usan para leer datos en el primer render; todo lo demás pasa por Supabase.

## Stack y estructura del proyecto

Next.js (App Router) es la única tecnología de frontend y backend; la lógica pesada vive en Postgres y en Edge Functions de Supabase.

| Capa | Elección | Motivo |
| --- | --- | --- |
| Framework | Next.js 15, App Router, TypeScript | Frontend y rutas de servidor en un solo proyecto |
| Estilos | Tailwind CSS | Rápido de generar con IA y fácil de ajustar a móvil |
| Cliente Supabase | `@supabase/supabase-js` + `@supabase/ssr` | Sesión en cliente y en servidor |
| 3D | `MapLibre GL JS con terreno 3D (principal); three, @react-three/fiber y @react-three/drei (respaldo)` | Escena 3D declarativa en React |
| IA | Fuera de alcance en esta versión | El tiempo se dedica a la 3D y al ranking |
| Correo | Resend, llamado desde una Edge Function | API simple y plan gratuito |
| Despliegue | Vercel, conectado al repositorio público | Cada push genera una URL nueva |

Estructura de carpetas:

```
app/
  page.tsx                 -> landing page (ES/EN)
  c/[slug]/page.tsx        -> tablero de un corredor
  c/[slug]/3d/page.tsx     -> vista 3D ampliada
  c/[slug]/ranking/page.tsx -> ranking por tramo
  alertas/page.tsx         -> suscripción a alertas por correo
  ciudades/page.tsx        -> lista de corredores (extra)
components/
  RoadScene3D.tsx          -> vista 3D (carga solo en cliente)
  SegmentList.tsx          -> franja de tramos con su estado
  ReportButton.tsx         -> botón flotante de reporte
  ReportSheet.tsx          -> hoja inferior con 5 botones
  Mascot.tsx               -> personaje SVG por estado
lib/
  supabase/client.ts
  supabase/server.ts
  types.ts                 -> tipos generados de la base de datos
supabase/
  migrations/0001_init.sql
  seed.sql                 -> Los Chorros y sus tramos
  migrations/0002_ranking.sql
  functions/send-alerts/index.ts
```

## Esquema de base de datos

Nueve tablas base en tres grupos (el ranking suma dos más, ver Ranking y Chorritos): geografía (`regions`, `corridors`, `segments`), reportes (`reports`, `report_votes`, `segment_state`, `corridor_summaries`) y alertas (`alert_subscriptions`, `alert_deliveries`). Agregar una carretera nueva es insertar filas, sin tocar código.

| Tabla | Columnas clave | Para qué |
| --- | --- | --- |
| `regions` | `id`, `name` ("San Salvador"), `country`, `timezone` | Ciudad o sede; guarda la zona horaria para las alertas |
| `corridors` | `id`, `region_id`, `slug` ("los-chorros"), `name`, `description`, `is_active` | Una carretera o zona en obras |
| `segments` | `id`, `corridor_id`, `position`, `name`, `landmark`, `path` (jsonb con puntos \[x, y, z\]) | Tramos en orden; `path` alimenta la vista 3D |
| `reports` | `id`, `segment_id`, `user_id`, `type`, `note`, `photo_path`, `created_at`, `expires_at` | Cada reporte de la comunidad |
| `report_votes` | `report_id`, `user_id`, `still_there` (bool) | Botón "¿Sigue ahí?" al estilo Waze (extra) |
| `segment_state` | `segment_id`, `status`, `confidence`, `top_type`, `report_count`, `updated_at` | Estado calculado por tramo; es la tabla que escucha Realtime |
| `corridor_summaries` | `corridor_id`, `summary`, `generated_at` | No se crea en esta versión (resumen con IA fuera de alcance) |
| `alert_subscriptions` | `id`, `user_id`, `email`, `corridor_id`, `segment_ids`, `types`, `days_of_week` (0–6), `start_time`, `end_time`, `active` | Quién quiere alertas, de qué y cuándo |
| `alert_deliveries` | `subscription_id`, `segment_id`, `status`, `sent_at` | Evita enviar el mismo aviso dos veces |

Tipos enumerados:

- `report_type`: `accidente`, `trafico`, `deslave`, `obra`, `cierre`, `despejado`.
- `segment_status`: `fluido`, `lento`, `detenido`, `cerrado`, `sin_datos`.
- `confidence`: `reportado`, `confirmado`.

Políticas RLS:

- **Lectura pública** de `regions`, `corridors`, `segments`, `segment_state`, `corridor_summaries` y de los reportes vigentes.
- **Insertar reportes** solo con sesión (la anónima cuenta) y con `user_id = auth.uid()`.
- **Suscripciones**: cada usuario lee, crea y edita solo las suyas.
- `segment_state`, `corridor_summaries` y `alert_deliveries` solo se escriben desde funciones con `security definer` o desde Edge Functions con la clave de servicio.
- Activar Realtime para `segment_state` y `reports` (publicación `supabase_realtime`).

## Lógica de estado por tramo

El estado de cada tramo se recalcula en Postgres cada vez que llega un reporte, y un Cron lo recalcula cada minuto para que los reportes viejos dejen de contar.

1. **Al insertar un reporte**, un trigger llama a `recompute_segment_state(segment_id)`.
2. **Ventana de tiempo:** solo cuentan los reportes con `expires_at > now()`. Vigencia por tipo: tráfico 30 min, accidente 60 min, obra 120 min, deslave y cierre 180 min.
3. **Estado:** gana el tipo más grave con reportes vigentes. Deslave o cierre = `cerrado`; accidente = `detenido`; tráfico u obra = `lento`; sin reportes = `fluido` (o `sin_datos` si el tramo nunca tuvo reportes).
4. **Despejado:** dos reportes `despejado` de usuarios distintos, más recientes que el último reporte negativo, devuelven el tramo a `fluido`.
5. **Confianza:** 3 o más usuarios distintos con el mismo tipo en 10 minutos = `confirmado`; si no, `reportado`. Los votos "Sigue ahí" suman como corroboración.
6. **Límite antiabuso:** un trigger `before insert` rechaza un segundo reporte del mismo usuario en el mismo tramo antes de 2 minutos.
7. **Cron (`pg_cron`)**: cada minuto recalcula todos los tramos activos.

El trigger que pasa un tramo a `confirmado` o lo empeora es el que dispara las alertas por correo (ver Alertas).

## Sesión, ubicación y seguimiento

Reportar no pide cuenta: cada dispositivo recibe un identificador temporal. Iniciar sesión solo hace falta para ganar Chorritos y aparecer en el ranking. La ubicación marca si el usuario está en el tramo que reporta y mueve el mapa 3D con él.

**Identidad**

- **Sin sesión:** Supabase Auth anónima crea el identificador temporal al abrir la app. Con él se reporta, se vota "¿Sigue ahí?" y se configuran alertas.
- **Con sesión:** inicio con enlace mágico por correo, que vincula el correo al mismo usuario anónimo (mismo `user_id`). Desde ese momento sus reportes confirmados suman Chorritos y su alias aparece en el ranking.
- Los reportes hechos sin sesión cuentan para el estado del tramo, pero no dan puntos. El botón de Chorritos invita a iniciar sesión cuando no hay sesión.

**Ubicación al reportar**

1. Con permiso de ubicación, la app calcula el tramo más cercano y la distancia hasta él.
2. Si el usuario está a 150 m o menos de un tramo, ese tramo aparece preseleccionado con la píldora "Estás aquí".
3. Si elige un tramo donde no está, el reporte se puede enviar igual, pero queda marcado con la píldora "No estás aquí".
4. Cada reporte guarda `lat`, `lng`, `distance_m` y `on_site`.
5. **Regla para la demo:** con la variable `ALLOW_REMOTE_REPORTS=true` los reportes remotos cuentan para el estado y los puntos, porque nadie en la sala estará en Los Chorros. Fuera de la demo, solo los reportes con `on_site = true` confirman un tramo y dan puntos.

**Seguimiento en el mapa**

- `watchPosition` actualiza el pin del usuario. La cámara lo sigue y el tramo activo cambia solo cuando pasa de un tramo a otro.
- Botón "Seguirme": se apaga cuando el usuario mueve el mapa con el dedo y se vuelve a activar con un toque.
- Sin permiso de ubicación, la app funciona igual, sin pin.

**Modelo 3D realista**

El objetivo pasa de una maqueta estilizada a la carretera real sobre su relieve; la maqueta queda como respaldo si no alcanza el tiempo.

- **Trazado real:** la línea de la carretera se exporta de OpenStreetMap a GeoJSON antes del jueves y se corta por tramos. Es un dato, no código.
- **Relieve real:** terreno 3D a partir de un modelo de elevación, con la carretera pegada al terreno.
- **Opción recomendada para 90 minutos:** MapLibre GL JS con terreno 3D y la cámara inclinada, los tramos como capas de línea coloreadas por estado y los personajes como marcadores. Necesita un proveedor de teselas de mapa y de elevación; hay que verificar antes del jueves su plan gratuito, la clave y los términos de uso.
- **Opción más realista y más arriesgada:** teselas 3D fotorrealistas (con CesiumJS o un cargador de 3D Tiles en Three.js). Exige una clave de pago o con cuota y más tiempo de integración; queda para después del evento.
- **Varias ciudades:** el mismo proceso sirve para cualquier corredor: su GeoJSON y el mismo terreno global.

**Cambios en la base de datos**

- Activar la extensión PostGIS.
- `segments.geom` (LineString en `geography`) y un índice espacial.
- `reports.lat`, `reports.lng`, `reports.distance_m`, `reports.on_site`.
- Función `nearest_segment(lat, lng)` que devuelve el tramo, la distancia y si está a 150 m o menos.

## Registro y perfil

Quien quiera ganar Chorritos crea un perfil con mascota, usuario, nombre y apellido; quien no se registra sigue reportando, pero todos sus reportes son anónimos y no suman puntos.

Flujo: el botón de Chorritos o el enlace del ranking abre **Entrar** (correo y enlace mágico) y luego **Crea tu perfil**. Al terminar, la persona vuelve al ranking ya con su @usuario.

| Campo | Obligatorio | Público | Reglas |
| --- | --- | --- | --- |
| Mascota de perfil | Sí | Sí | Una de las 20 del catálogo |
| Nombre de usuario | Sí | Sí | Libre, de 3 a 20 caracteres (letras, números y guion bajo), único sin distinguir mayúsculas, con lista de palabras prohibidas y comprobación en vivo |
| Nombre | Sí | No | Privado |
| Apellido | Sí | No | Privado |
| Correo | Sí | No | Viene del enlace mágico; no se edita aquí |
| Carretera principal | Sí | No | Por defecto Los Chorros; define el ranking y las alertas que se abren primero |
| Aparecer en el ranking público | Sí | No | Activo por defecto; apagado, la persona gana puntos pero no se muestra |
| Términos, privacidad y compromiso de no reportar manejando | Sí | No | Se guarda la fecha de aceptación |

Mascotas de perfil: Torogoz, Garrobo, Tucán, Colibrí, Pupusa, Volcán, Mango, Coco, Jocote, Loroco, Iguana, Tortuga, Cusuco, Tacuacín, Zanate, Perico, Mapache, Sapo, Quesadilla y Lucero. Son figuras geométricas con cara (8 formas, 7 colores y 3 estilos de ojos y de boca) y usan colores distintos a los de estado para no confundirse con el estado de la carretera. El catálogo está en el lienzo de diseño.

Privacidad: el ranking, las historias y cualquier vista pública muestran solo @usuario y mascota. Nombre, apellido y correo solo los ve su dueño.

Pregunta abierta: ¿pedir confirmación de mayoría de edad al registrarse?

## Interfaz móvil y reporte estilo Waze

La app se diseña primero para un celular sostenido con una mano, a 390 px de ancho: ver el estado toma 2 segundos y reportar toma 2 toques.

Pantalla del corredor, de arriba hacia abajo:

1. **Barra de estado general:** nombre del corredor, peor estado actual y hora del último reporte ("Los Chorros · Detenido en tramo 3 · hace 4 min").
2. **Vista 3D** de la carretera, como protagonista: casi todo el ancho y unos 500 px de alto, con cada tramo coloreado por estado, el estado general encima y el botón Ampliar 3D.
3. **Botón de Chorritos en el encabezado, con el saldo y enlace al ranking**.
4. **Franja de tramos:** por defecto solo el tramo donde está el usuario y el siguiente (sin ubicación, los dos primeros), con una píldora "Ver más" que despliega todos, para dejarle el espacio al mapa; cada fila lleva color, personaje, nombre, la píldora "Estás aquí" si aplica y el número de reportes; tocar una fila sube a la vista 3D, hace zoom sobre ese tramo y lo resalta, y muestra sus reportes con el botón "¿Sigue ahí?".
5. **Botón flotante de reporte**, grande y fijo abajo a la derecha, como en Waze.

Flujo de reporte:

1. Tocar el botón abre una hoja inferior con 6 botones grandes (mínimo 72 px): Accidente, Tráfico, Deslave, Obra, Cierre y Despejado, cada uno con ícono y color.
2. Tocar un tipo pide el tramo: se preselecciona el más cercano si el usuario dio permiso de ubicación; si no, se elige de la lista con un toque.
3. El reporte se envía al instante, sin botón de confirmar, con un aviso "Enviado · Deshacer" durante 5 segundos.
4. Foto y nota son opcionales y aparecen después del envío, nunca antes.

Reglas de diseño:

- **Colores fijos por estado:** verde fluido, amarillo lento, naranja detenido, rojo cerrado, gris sin datos. Siempre acompañados de ícono y texto, nunca solo color.
- **Fondo crema con bloques de color saturado**: la vista 3D va sobre una tarjeta oscura para resaltar (ver Diseño visual y personajes).
- **Aviso de seguridad** la primera vez y en la hoja de reporte: "Reporta solo si no vas manejando o si va un acompañante".
- **Sin registro para reportar:** la sesión anónima se crea sola al abrir la app.
- **Compartir:** botón que copia un texto listo para WhatsApp con el estado y el enlace.

## Diseño visual y personajes

La app tiene una dirección juguetona y llamativa, lejos del típico mapa de tránsito: fondo crema, tinta casi negra, bloques de color saturado y un personaje por cada estado de la carretera. El diseño navegable está en el [lienzo de diseño](https://claude.ai/artifact/34F6rJdHj3fA5kZ2ZE7BNc).

| Estado | Color | Personaje | Significado |
| --- | --- | --- | --- |
| Fluido | Verde #2BC46B | Círculo sonriente | Sin reportes vigentes |
| Lento | Amarillo #FFC53D | Bloque ondulado aburrido | Tráfico u obras |
| Detenido | Naranja #FF6B2C | Cuadrado molesto | Accidente |
| Cerrado | Rojo #FF3B4E | Octágono asustado | Deslave o cierre |
| Sin datos | Gris #CFC8BA | Nube dormida | Nadie ha reportado |

- **Base:** crema #F7F1E3, tinta #1A1613, bordes de 2.5 px, sombra dura de 3 a 5 px y esquinas de 16 a 28 px.
- **Marca y Chorritos:** morado #6B3DF5 y lima #C8F23C.
- **Tipografía:** Bricolage Grotesque 800 para títulos y cifras; Inter para el texto.
- **Personajes:** un componente `Mascot` (SVG simple con props `status` y `size`) que se usa en el bloque principal, en cada tramo, en alertas y como marcador flotante en la vista 3D. Animaciones: rebote suave y aparición con pop.
- **Accesibilidad:** el estado nunca se comunica solo con color; siempre lleva texto y personaje. Botones de al menos 44 px y texto con contraste 4.5:1.

Pantallas en el lienzo: tablero del corredor con la carretera 3D como protagonista y el flujo de reporte funcionando, vista 3D ampliada, ranking por tramo, alertas por correo, la landing page, entrar, crear perfil, el catálogo de 20 mascotas de perfil, la historia de Instagram y la hoja de personajes. Falta la pantalla para proyectar en la demo.

## Nombre y landing page

La app se llama **Trabazón**, como se le dice en El Salvador al atasco de tráfico, y en inglés **Jammed**. Es un nombre general para cualquier ciudad; Los Chorros es el primer corredor. La raíz `/` es una landing page muy corta con el mismo estilo del diseño, que explica qué hace la app y lleva al tablero.

Secciones de la landing, en una sola pantalla larga:

1. **Portada:** nombre, lema "La carretera en vivo, contada por quien la maneja" y dos botones: "Ver Los Chorros en vivo" (`/c/los-chorros`) y "Elegir ciudad".
2. **Cómo funciona,** en 3 pasos con personaje: Mira el estado de cada tramo en 3D; Avisa en 2 toques, sin cuenta; Confirma con otros y gana Chorritos.
3. **Los personajes:** los 5 estados con su color y su significado.
4. **Ranking e historias:** ranking semanal por tramo y la historia para Instagram.
5. **Ciudades:** Los Chorros activo y las demás carreteras marcadas como "pronto".
6. **Cierre:** aviso "Nunca reportes manejando", selector ES/EN, la mención del Supabase Builder Day San Salvador y los enlaces del creador: \[LinkedIn\](https://www.linkedin.com/in/kevrodrguez/), \[Instagram\](https://www.instagram.com/kev\_rodrguez/), \[GitHub\](https://github.com/kevRodrguez) e \[itskev.app\](https://itskev.app/).

Idiomas: toda la app tiene modo español e inglés, con el idioma inicial según el navegador y un selector ES/EN. La especificación técnica está en los prompts (Prompt 0 y Prompt 8b); no requiere pantallas nuevas en el diseño.

Pendiente: la moneda "Chorritos" nace de Los Chorros. Para otras ciudades conviene decidir si se mantiene como marca o se cambia por una moneda general.

**Dominio: trabazon.lat** (ya comprado). La landing vive en `https://trabazon.lat` y el tablero de Los Chorros en `https://trabazon.lat/c/los-chorros`. El diseño de la landing está en el lienzo.

- [ ] Conectar trabazon.lat al proyecto de Vercel (registros DNS que indique Vercel).
- [ ] En Supabase Auth, poner `https://trabazon.lat` como Site URL y agregar las URLs de redirección del enlace mágico (trabazon.lat, las vistas previas de Vercel y localhost).
- [ ] Verificar trabazon.lat en Resend para enviar las alertas desde una dirección del dominio a cualquier correo.
- [ ] Usar trabazon.lat/c/los-chorros en el código QR de la demo y en la historia de Instagram.

## Vista 3D de la carretera

El objetivo principal es el modelo 3D realista descrito en Sesión, ubicación y seguimiento. Esta sección describe el respaldo: una maqueta estilizada de Los Chorros: una cinta de carretera que serpentea por un cañón, partida en tramos que cambian de color en vivo. Se hace con React Three Fiber y drei, que son Three.js en forma de componentes de React.

Cómo se construye:

- **La carretera:** cada tramo es un `TubeGeometry` (o una cinta extruida) sobre una `CatmullRomCurve3` creada con los puntos de `segments.path`. Los tramos se dibujan uno tras otro y comparten color con su estado.
- **El terreno:** dos paredes de cañón low-poly a los lados (un `PlaneGeometry` con vértices desplazados por ruido), en tonos oscuros, para que la carretera resalte.
- **Los incidentes:** un marcador flotante por cada tipo activo (cono para obra, triángulo para accidente, rocas para deslave) que rebota suave al aparecer.
- **Animación en vivo:** cuando Realtime trae un cambio, el tramo hace una transición de color de 400 ms y un pulso de luz. Es el momento clave de la demo.
- **Cámara:** `OrbitControls` con límites (sin girar bajo el suelo) y una vista inicial en diagonal. Tocar un tramo mueve la cámara hacia él y abre sus reportes.

Rendimiento en celular:

- Cargar la escena con `next/dynamic` y `ssr: false`, con la franja de tramos visible mientras carga.
- Limitar `dpr` a 1.5, usar `meshStandardMaterial` sin sombras y menos de 20 000 triángulos en total.
- Si el dispositivo no soporta WebGL, mostrar solo la franja de tramos.

De dónde salen los puntos: antes del jueves se anotan entre 6 y 10 puntos de referencia por tramo desde Google Maps u OpenStreetMap (coordenadas y altura aproximada) y se convierten a \[x, y, z\] normalizados. Es un dato del `seed.sql`, no código. Si no hay tiempo, la IA genera una curva estilizada con la cantidad correcta de tramos y la forma general del recorrido.

**Vista ampliada** (`/c/[slug]/3d`): la carretera a pantalla completa con botones de acercar, alejar y ver todo, y chips T1 a T5. Tocar un tramo hace zoom sobre él y abre abajo su personaje, su estado, los reportes vigentes con "¿Sigue ahí?" y el botón para reportar en ese tramo.

## Alertas por correo

Cada persona elige el corredor, los tramos, los tipos de incidente, los días de la semana y la franja horaria en que quiere avisos. Recibe un correo solo cuando un tramo de su interés queda confirmado o empeora dentro de ese horario.

Formulario en `/alertas`:

- Correo electrónico.
- Tramos: todos o una selección (chips).
- Tipos: por defecto accidente, deslave y cierre.
- Días: 7 chips, L M M J V S D; por defecto de lunes a viernes.
- Horario: inicio y fin, por ejemplo 05:30 a 08:30 y 16:30 a 19:30 (dos suscripciones si se quieren dos franjas).

Flujo de envío:

1. Un trigger `after update` en `segment_state` detecta que el tramo pasó a `confirmado` o a un estado más grave.
2. El trigger llama con `pg_net` a la Edge Function `send-alerts` (equivale a un Database Webhook del panel de Supabase).
3. La función busca suscripciones activas del corredor que incluyan ese tramo y ese tipo, y cuyo día y hora coincidan con la hora local según `regions.timezone` (America/El\_Salvador para Los Chorros). Debe aceptar franjas que cruzan la medianoche.
4. Descarta las que ya recibieron aviso del mismo tramo y estado en los últimos 30 minutos (`alert_deliveries`).
5. Envía con Resend un correo corto: estado, tramo, hace cuánto, personaje del estado y enlace a la app. Registra el envío.

Puntos a tener en cuenta:

- **Dominio verificado:** sin un dominio verificado en Resend, la dirección de prueba solo entrega al correo dueño de la cuenta. Se usará trabazon.lat: hay que verificarlo en Resend antes del jueves.
- **Confirmación del correo:** para la demo basta con guardar el correo junto a la sesión anónima. En producción hay que pedir confirmación (doble opt-in) y poner un enlace para darse de baja en cada correo.
- **Siguiente canal:** el mismo flujo sirve para notificaciones push o un bot de WhatsApp o Telegram más adelante.

## Ranking y Chorritos

Cada reporte útil da **Chorritos** (Ch), la moneda de la app, y cada tramo de cada ciudad tiene su propio ranking público semanal. Los puntos se ganan cuando la comunidad confirma el reporte, no por reportar mucho.

| Acción | Chorritos |
| --- | --- |
| Tu reporte queda confirmado (3 usuarios distintos coinciden) | +10 para cada uno de los que reportaron |
| Tu reporte de "despejado" lo confirma otra persona | +5 |
| Respondes "¿Sigue ahí?" | +2 |
| Nadie confirma tu reporte antes de que caduque | 0 |

Reglas del ranking:

- **Uno por tramo:** el ranking se calcula por `segment_id`, así que el Tramo 3 de Los Chorros y un tramo de la I-35 tienen rankings separados. Se reinicia cada lunes a las 00:00 hora local de la región.
- **Lo que se muestra:** top 10, tu posición y tu saldo total de Chorritos.
- **Usuario público:** es el @usuario y la mascota que la persona elige al registrarse (ver Registro y perfil). Nunca se muestra el correo ni un nombre real.
- **Sin valor monetario:** los Chorritos no se canjean ni se transfieren.

Controles contra abuso y riesgo:

- Solo dan puntos los reportes confirmados por usuarios distintos.
- Máximo 50 Ch por hora por usuario y el límite existente de un reporte cada 2 minutos por tramo.
- Solo los usuarios con sesión iniciada ganan Chorritos y aparecen en el ranking (ver Sesión, ubicación y seguimiento). Eso frena las cuentas falsas.
- El ranking no debe premiar reportar al volante. Se muestra el aviso de seguridad en la pantalla del ranking, y queda como mejora futura no dar puntos si la ubicación indica que el usuario va en movimiento.

Cambios en la base de datos:

| Tabla o vista | Columnas clave | Para qué |
| --- | --- | --- |
| `profiles` | `user_id`, `username, first_name, last_name, avatar_id, home_corridor_id, show_in_ranking, terms_accep``ted_at` | Perfil; solo username y avatar\_id son públicos |
| `points_ledger` | `id`, `user_id`, `segment_id`, `report_id`, `amount`, `reason`, `created_at` | Cada movimiento de Chorritos |
| `segment_leaderboard_weekly` (vista) | `segment_id`, `username, avatar_id`, `points`, `rank` | Ranking de la semana por tramo |

Un trigger sobre `segment_state` reparte los puntos cuando un tramo pasa a `confirmado`. `points_ledger` solo se escribe desde funciones `security definer`; la vista pública expone usuario, mascota y puntos, solo de perfiles con show\_in\_ranking activo, nunca `user_id`. Realtime sobre `points_ledger` actualiza el ranking en vivo.

**Compartir en historias de Instagram**

Desde el ranking, el botón "Presumir en mi historia" genera una imagen vertical de 1080 × 1920 px para publicarla en historias. Sirve para que quien queda en los primeros lugares lo presuma y para que la app gane visibilidad.

- **Contenido:** posición semanal (por ejemplo, "#1 en el Tramo 3"), @usuario, mascota de perfil, Chorritos de la semana, reportes confirmados, cómo se ganan Chorritos, el dominio trabazon.lat y el aviso "Nunca reportes manejando".
- **Zonas seguras:** nada importante en los 230 px de arriba ni en los 260 px de abajo, donde Instagram pone su propia interfaz.
- **Generación:** una ruta de Next.js `app/api/story/route.tsx` con `ImageResponse` de `next/og` devuelve el PNG a partir del ranking del usuario. Esa librería solo entiende un subconjunto de CSS (flexbox, sin grid), y las fuentes se cargan como archivos.
- **Compartir:** en el celular se usa la API de compartir del navegador con el archivo PNG, para que el usuario elija Instagram en el menú del sistema. Si el navegador no permite compartir archivos, la imagen se descarga y se muestra un aviso para subirla a la historia.
- **Privacidad:** solo aparecen el @usuario y la mascota, nunca el correo ni el nombre real, y solo está disponible con sesión iniciada.
- **Dominio: trabazon.lat**.

## Escalar a otras carreteras y a las 14 sedes

Primero se termina Los Chorros completo; solo después se agregan otras carreteras, y cada una es un bloque de filas en `regions`, `corridors` y `segments`. La URL `/c/[slug]` y la vista 3D ya funcionan para cualquier corredor.

Lo que se deja preparado desde el inicio:

- Ningún texto, color ni coordenada de Los Chorros escrito en componentes: todo sale de la base de datos.
- `segments.path` normalizado (cada corredor ocupa la misma caja 3D), para que la escena sirva a cualquier carretera.
- Zona horaria por región para las alertas.
- Una página `/ciudades` con la lista de corredores activos.

Ciudades sede según la [página del evento](https://supabase.com/builderday). Las carreteras son **candidatas por confirmar**: las propongo por ser corredores muy transitados o en obras, pero no las verifiqué una por una.

| Sede | Carretera candidata | Prioridad |
| --- | --- | --- |
| San Salvador, El Salvador | Los Chorros (CA-1, hacia Santa Tecla y Occidente) | Principal |
| Ciudad de México, México | Anillo Periférico | Extra 1 |
| Austin, EE. UU. | I-35, en reconstrucción por el centro | Extra 1 |
| Santiago, Chile | Autopista Central | Extra 1 |
| Manta, Ecuador | Vía Manta–Montecristi | Extra 2 |
| Rosario, Argentina | Avenida de Circunvalación | Extra 2 |
| Nueva York, EE. UU. | Cross Bronx Expressway (I-95) | Extra 2 |
| Toronto, Canadá | Highway 401 | Extra 2 |
| San Francisco, EE. UU. | US-101 | Extra 2 |
| Londres, Reino Unido | North Circular (A406) | Extra 2 |
| Seúl, Corea del Sur | Gangbyeon Expressway | Extra 2 |
| Singapur | Pan Island Expressway (PIE) | Extra 2 |
| Peshawar, Pakistán | Grand Trunk Road (N-5) | Extra 2 |
| Nuakchot, Mauritania | Por definir | Extra 2 |

Cómo encaja en la demo: con 2 o 3 corredores extra cargados (prioridad Extra 1) ya se demuestra que el producto es general. Esas carreteras llevan reportes simulados y deben mostrar un aviso visible de "datos de ejemplo"; solo Los Chorros recibe reportes reales en la sala.

## Plan de los 90 minutos

La app debe estar desplegada y votable antes del minuto 35; todo lo que viene después mejora una app que ya funciona. Cada bloque termina con un commit y un push.

| Minutos | Bloque | Prompts | Listo cuando |
| --- | --- | --- | --- |
| 0–5 | Repositorio público nuevo, Next.js, proyecto de Supabase y variables de entorno | 0, 1 | La app corre en local y conecta con Supabase |
| 5–18 | Migración SQL, RLS, triggers, Cron y datos de Los Chorros; activar Auth anónima y Realtime | 2 | Las tablas existen y `segment_state` cambia al insertar un reporte a mano |
| 18–32 | Pantalla móvil: franja de tramos, botón flotante y hoja de reporte | 3 | Se reporta desde el celular en 2 toques |
| 32–35 | Despliegue en Vercel | — | URL pública compartida para votar |
| 35–45 | Realtime: el tablero se actualiza solo | 4 | Un reporte desde otro celular cambia la pantalla sin recargar |
| 45–60 | Mapa 3D realista, ubicación y seguimiento | 5 | La cinta 3D cambia de color con los reportes |
| 60–68 | Ranking con Chorritos | 6 | Tres reportes iguales dan +10 Ch a cada autor |
| 68–78 | Alertas por correo | 7 | Llega un correo al confirmar un tramo |
| 78–84 | Landing page y modo español/inglés (otros corredores, solo si sobra tiempo) | 8b (8 si sobra) | `L`a landing explica la app y el selector ES/EN cambia todos los textos |
| 84–90 | Pulido, código QR, README y push final | 9, 10 | Repositorio público al día y demo ensayada |

Orden de recorte si se va tarde: primero otros corredores, luego el ranking, luego alertas por correo. La vista 3D se recorta al final porque es lo que diferencia el proyecto; su respaldo es la franja de tramos, que ya existe desde el minuto 32.

El resumen con IA salió del alcance: su bloque de 60 a 68 minutos lo ocupa el ranking con Chorritos (Prompt 6), que se ve en la demo y suma participación de la sala.

## Guion de la demo

La demo dura unos 2 minutos y su clímax es que la sala reporta desde sus celulares y la carretera 3D cambia de color en la pantalla proyectada.

1. **Gancho (15 s).** "Levanten la mano si este mes perdieron más de una hora en Los Chorros." Pantalla: la vista 3D con todos los tramos en verde.
2. **Problema (15 s).** Dos años de obras, accidentes y deslaves diarios; Waze dice que hay tráfico, pero no si conviene buscar otra ruta.
3. **QR (10 s).** Código QR grande en pantalla con la URL. Nadie se registra: abre y reporta.
4. **La sala reporta (40 s).** Se pide a la mitad de la sala reportar "Accidente" en el tramo 3. Primero sale "reportado", con el tercer reporte pasa a "confirmado" y el tramo se pone naranja en 3D.
5. **Alerta y ranking (20 s).** Llega el correo de alerta a tu celular y los tres que reportaron suben en el ranking del tramo con +10 Chorritos.
6. **Escala (15 s).** Abrir `/ciudades` y cambiar a otra carretera, por ejemplo la I-35 de Austin, marcada como datos de ejemplo. "Agregar una carretera es insertar filas."
7. **Cierre (5 s).** "Cualquier carretera en obras, en tiempo real, con la gente que la maneja." Y la URL para votar.

Respaldo: si el wifi de la sala falla, se dispara un script de reportes simulados desde tu laptop (modo demo, Prompt 10) y se cuenta lo mismo.

## Documentación del repositorio

La especificación entra al repositorio en el minuto 0 como archivos de texto, para que el agente de IA la lea en cada paso y el jurado entienda el proyecto sin explicación.

| Archivo | Contenido | Cuándo |
| --- | --- | --- |
| `docs/PLAN.md` | Este documento exportado a Markdown: arquitectura, esquema, lógica, ranking, alertas y demo | Minuto 0 |
| `docs/DESIGN.md` | La sección Diseño visual y personajes, con colores, tipografía y los SVG de los personajes | Minuto 0 |
| `CLAUDE.md` (o `AGENTS.md`, según la herramienta) | El Prompt 0 y la orden de leer los dos archivos anteriores antes de cada tarea | Minuto 0 |
| `README.md` | Qué es, captura o GIF, servicios de Supabase y para qué se usa cada uno, diagrama de arquitectura, cómo correrlo y cómo agregar un corredor | Minutos 84–90 |
| Descripción de la entrega | Tres frases: problema, solución y qué servicios de Supabase usa | Al enviar |

Hay que confirmar con los organizadores que subir estos documentos de planificación al inicio no rompe la regla de empezar desde cero: son especificación, no código.

## Preparación, riesgos y recortes

Antes del jueves se prepara todo lo que no es código; el código se escribe dentro de los 90 minutos.

- [ ] Cuentas listas y con sesión iniciada: GitHub, Supabase, Vercel, Resend y la herramienta de IA (Claude Code, Cursor u otra).
- [ ] Clave de API de Claude para la Edge Function y clave de Resend, guardadas en un gestor de contraseñas.
- [ ] Dominio trabazon.lat conectado a Vercel, configurado en Supabase Auth y verificado en Resend.
- [ ] Tramos reales de Los Chorros: nombres, puntos de referencia y entre 6 y 10 coordenadas por tramo.
- [ ] Datos de las carreteras extra (Extra 1) en un archivo de texto.
- [ ] Preguntar a los organizadores de San Salvador si cuentan datos y archivos preparados, y si se puede usar el MCP de Supabase.
- [ ] Ensayar los prompts una vez en un repositorio de prueba y borrarlo, para medir tiempos.
- [ ] Celular cargado, hotspot de respaldo y código QR generado con la URL de Vercel en cuanto exista.

| Riesgo | Señal | Respuesta |
| --- | --- | --- |
| La migración SQL falla | Error al aplicarla en el minuto 10 | Pegar el error en el Prompt de rescate R1; si pasa del minuto 20, quitar triggers y calcular el estado en una vista |
| La 3D no rinde en celular | Menos de 30 fps o pantalla en blanco | Bajar geometría y `dpr`; si no, mostrar 3D solo en escritorio |
| Realtime no llega | La pantalla no cambia sin recargar | Revisar la publicación `supabase_realtime` y RLS de lectura; respaldo: refrescar cada 5 s |
| El correo no llega | Nada en la bandeja tras 1 min | Revisar logs de la Edge Function; mostrar el registro en `alert_deliveries` |
| El wifi de la sala falla | La URL no abre en celulares | Hotspot propio y modo demo con reportes simulados |
