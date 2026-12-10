# Sistema de diseño · Trabazón

> Fuente: `Design System & Context/diseno.md` + lienzo de diseño. Las pantallas de referencia (HTML con estilos inline, plantillas con `{{variables}}`) están en `docs/design/`:
> `00-landing`, `01-tablero`, `02-personajes`, `03-ranking`, `04-alertas`, `05-mascot-componente`, `06-historia-instagram`, `07-vista-3d`, `08-entrar`, `09-crear-perfil`, `10-avatar-componente`, `11-catalogo-mascotas`.
> Ábrelas con Read y copia medidas, colores, radios y textos. Los SVG ya están implementados en `components/Mascot.tsx` y `components/Avatar.tsx`.

## Tokens implementados (app/globals.css)
- Colores Tailwind: `bg-cream`, `text-ink`, `text-ink-soft`, `bg-purple`, `bg-lime`, `bg-blue`, `bg-fluido`, `bg-lento`, `bg-detenido`, `bg-cerrado`, `bg-sin-datos`, `bg-map` (tarjeta oscura de la 3D).
- Clases: `.sticker` (borde 2.5px tinta + sombra dura 4px), `.sticker-sm` (3px), `.sticker-lg` (5px), `.press` (baja al presionar), `.display` (Bricolage 800), `.label` (mayúsculas 11px 0.08em), `.animate-pop`, `.animate-bob`.
- Fuentes: `font-display` (Bricolage Grotesque 800) y `font-sans` (Inter).
- Estado → color/fondo: `lib/status.ts` (`STATUS_COLOR`, `STATUS_BG`, `TYPE_STATUS`, `TYPE_EMOJI`, `worstStatus`).
- Decisiones del dueño: fondo crema claro (no modo oscuro), áreas táctiles mínimo 44px, SVG exactos del lienzo, mapa MapLibre con terreno real.

# Sstema de diseño

Diseña con el sistema visual de "Trabazón" (Jammed en inglés): una app móvil

y comunitaria que muestra en tiempo real el estado de las carreteras. El tono

es juguetón, disruptivo y sin aspecto corporativo. Se siente como un sticker

pegado sobre papel crema, no como un dashboard.

## Principios

- Neo-brutalismo amable: bordes gruesos, sombras duras sin desenfoque y colores saturados.
- Cada estado de la carretera tiene un personaje con cara. Los estados se

  comunican con color, mascota y texto a la vez, nunca solo con color.

- Todo se ve como "pegatina": contenedor con borde de tinta y sombra desplazada.
- Español primero (tuteo, informal salvadoreño-neutro). Todo debe tener

  contraparte en inglés (ES/EN) en los textos de la UI.

## Color

- Fondo: crema #F7F1E3. Tinta (texto, bordes, sombras): #1A1613. Superficies: blanco.
- Marca: morado #6B3DF5 (acción principal) y lima #C8F23C (acento, cuenta, logros).
- Estados de carretera:
  - fluido: verde #2BC46B
  - lento: amarillo #FFC53D
  - detenido: naranja #FF6B2C
  - cerrado: rojo #FF3B4E
  - sin datos: gris #CFC8BA
- No uses degradados ni sombras difusas. Los fondos son planos.

  Usa blanco solo sobre morado o rojo.

## Tipografía

- Títulos y números: Bricolage Grotesque, peso 800, interlineado apretado,

  letter-spacing -0.02em en titulares grandes. Hero: clamp(44px, 7vw, 84px).

  Secciones: 34–56px.

- Cuerpo y UI: Inter 600–700. Escala móvil: 11 / 12 / 13 / 14 / 16 / 22 / 28px.

  14px es el tamaño base.

- Etiquetas pequeñas en MAYÚSCULAS con letter-spacing 0.08em.

## Forma, bordes y sombras

- Borde estándar: 2.5px sólido tinta.
- Sombra "dura": offset vertical sin blur, 0 3px 0 / 0 4px 0 / 0 5px 0 en color tinta

  (más grande = más importante). Sombras de color (p. ej. naranja) solo para

  énfasis de alerta.

- Radios: botones y chips en píldora (999px); tarjetas 16–22px; hojas y paneles

  grandes 24–28px; sheets inferiores con 32px solo arriba.

- Interacción: al presionar, el elemento baja (translateY) y la sombra se

  reduce. Se siente como un botón físico.

## Componentes

- Píldoras de estado: "Estás aquí / No estás aquí", "Tú: Tramo 3", chips de

  tramo T1–T5, chips de tipo de reporte. Fondo del color del estado, borde tinta.

- Botones: primario morado con texto blanco; secundario blanco con borde; cuenta

  en lima. En el header: Chorritos, Alertas y un tercer botón que es "cuenta"

  (lima, ícono de persona) sin sesión y "compartir" con sesión.

- Tarjeta de tramo: nombre, estado con mascota, tiempo estimado y "hace X min".

  La lista muestra solo 2 tramos (el del usuario primero) y una píldora

  "Ver más / Ver menos".

- Hoja de reporte (bottom sheet): 6 tipos (accidente, tráfico, deslave, obra,

  cierre, despejado), luego elegir tramo. Después del envío hay un toast con

  "Deshacer" de 5 segundos.

- Podio y ranking: top 3 con avatar, @usuario y Chorritos. Pestañas por tramo.

  El ranking es semanal.

- Toast, tabs y toggles con el mismo borde y sombra dura.

## El mapa es la estrella

- Hero: carretera en 3D (isométrica, \~500px de alto en móvil), segmentada por

  tramos coloreados según su estado, con el pin del usuario.

- Al tocar un tramo, la vista hace zoom y el tramo brilla con un halo, y el

  resto baja de intensidad.

- Vista completa /3d con zoom +/−, reset y "Seguirme".

## Personajes

- Mascota de estado (5): blob/vehículo con cara y expresión por estado:

  feliz (fluido), preocupado (lento), sudando (detenido), tachado/X en los ojos

  (cerrado), dormido (sin datos). Mismo borde y sombra que el resto.

- Avatares de perfil (20, sin relación con el estado): Torogoz, Garrobo, Tucán,

  Colibrí, Pupusa, Volcán, Mango, Coco, Jocote, Loroco, Iguana, Tortuga, Cusuco,

  Tacuacín, Zanate, Perico, Mapache, Sapo, Quesadilla, Lucero. Se construyen

  con 8 formas × 7 colores × estilos de ojos y boca, todos con borde de tinta.

## Moneda y gamificación

- Moneda propia: "Chorritos" (ícono/gota con cara). Se ganan por reportes

  confirmados. Se muestra siempre con número en Bricolage 800.

## Pantallas del sistema

Landing (hero, cómo funciona en 3 pasos, 5 estados, ranking, ciudades),

Main (dashboard con mapa), Carretera 3D, Ranking, Alertas (correo, días,

horario, tipos), Login, Registro (avatar, @usuario, nombre y apellido privados),

Historia de Instagram (1080×1920 con posición, Chorritos y dominio).

## Reglas de contenido y seguridad

- Pie de página: "Nunca reportes manejando". Dominio: trabazon.lat.
- Textos cortos, verbos en imperativo, sin tecnicismos.
- Contraste mínimo AA: texto tinta sobre claros, blanco sobre morado y rojo.

  Áreas táctiles de al menos 44px.
