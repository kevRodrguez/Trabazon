# Trabazón:  Plan para Supabase Builder Day

Dec 6, 2026 · @Teffi

## Veredicto

Construir un tablero en tiempo real del estado de la carretera Los Chorros, en El Salvador, es mejor idea que una versión genérica de "Alerta Barrio". Los reportes de la comunidad serían la fuente de datos. El riesgo no está en la idea sino en cómo se presenta: si parece otro mapa de reportes, la comparación con Waze la debilita.

El evento es el jueves 10 de diciembre de 2026: cada ciudad tiene 90 minutos para construir, la gente vota y los 3 mejores de cada ciudad pasan a la final global ([Supabase Builder Day](https://supabase.com/builderday)). Por eso el proyecto debe entenderse en segundos, poder probarse desde el celular y funcionar en vivo.

## Lo que juega a favor

El problema es conocido por todos los asistentes locales, la demo puede involucrar a la sala y el alcance cabe en 90 minutos.

- **Conocimiento compartido.** Nadie tiene que imaginarse el caso de uso: Los Chorros lleva cerca de 2 años en remodelación y ampliación, con accidentes, tráfico y deslaves frecuentes. La gente vota por lo que le duele.
- **Demo con la sala.** Se pide a los asistentes que reporten "accidente" o "tráfico" desde el celular y el estado del tramo cambia en la pantalla proyectada.
- **Alcance acotado.** Una sola carretera con tramos fijos es mucho más fácil de terminar que un mapa abierto de toda una ciudad.

## El riesgo: la comparación con Waze

Waze ya muestra reportes de tráfico, pero es genérico y sus reportes son sueltos. El producto debe ser un **tablero de estado de la carretera**, no otro mapa de reportes.

- **Estado por tramo.** "Tramo A: fluido. Tramo B: lento. Tramo C: cerrado por deslave". Funciona como el estado de una línea de metro y se entiende en 2 segundos.
- **Confianza por corroboración.** Si 3 personas reportan lo mismo en 10 minutos, el aviso pasa de "reportado" a "confirmado". Eso responde al problema de los reportes falsos.
- **Reportes que caducan.** Un accidente reportado hace 2 horas deja de contar. Un Cron o una consulta con ventana de tiempo basta.
- **Resumen en español claro.** Una Edge Function con IA convierte los reportes en una frase, por ejemplo: "Hace 8 min, 3 reportes de choque en el tramo B. Demora estimada alta".
- **Fácil de compartir por WhatsApp.** La información de tránsito circula por WhatsApp y Facebook; una tarjeta o enlace con el estado actual, listo para pegar en un grupo, puede ser lo que más se comparta.

## Diseño sugerido

La pantalla principal debe ser una franja vertical con los tramos de la carretera, no un mapa. Cada tramo se colorea según su estado y debajo va la lista de reportes recientes. Se construye en una fracción del tiempo que toma integrar un mapa, se ve distinta a Waze y se lee de un vistazo en el celular. Un mapa pequeño de apoyo queda como extra si sobra tiempo.

- **Reportar cuesta un toque.** Botones grandes: Accidente, Tráfico, Deslave, Obra, Despejado. Sin formularios y sin escribir.
- **Seguridad.** Incluir un aviso breve: "Reporta solo si no vas manejando". La app no debe incentivar el uso del celular al volante.

## Lo general para la final global

El modelo de datos debe ser genérico y los datos, específicos de Los Chorros. En concreto: una tabla `corridors` y una tabla `segments`, con Los Chorros como primer registro.

Así el mismo producto sostiene dos discursos:

- **Para el público local:** "¿Cómo está Los Chorros hoy?"
- **Para el jurado internacional:** estado en tiempo real de cualquier corredor en obras o con riesgo de deslaves; agregar otra carretera es insertar una fila.

No hace falta construir la parte general durante los 90 minutos, solo diseñar las tablas para que quepa.

## Servicios de Supabase: qué usar y qué recortar

Realtime, Auth anónima y la Edge Function con IA son imprescindibles; pgvector es lo primero que se recorta.

| Servicio | Uso en el proyecto | Prioridad |
| --- | --- | --- |
| Realtime | El tablero se actualiza solo cuando llega un reporte | Obligatorio |
| Auth anónima | Reportar sin crear cuenta; un identificador por dispositivo permite limitar abusos, por ejemplo un reporte del mismo tipo cada pocos minutos | Obligatorio |
| Edge Function con IA | Resumen en lenguaje natural del estado de cada tramo | Obligatorio |
| Cron | Expirar reportes y calcular el estado de cada tramo | Alta |
| Storage | Foto adjunta al reporte; sirve para la demo, pero no debe ser obligatoria | Opcional |
| pgvector | "Incidentes parecidos anteriores" (por ejemplo, cuánto tardó en abrirse un tramo tras un deslave anterior); requiere datos históricos | Recortable |

Para deduplicar reportes, agrupar por tramo, tipo y ventana de tiempo es más simple y funciona mejor que usar embeddings. Si se usa pgvector con datos históricos simulados para la demo, hay que rotularlos en pantalla como "datos de ejemplo".

## Pendientes y siguiente paso

Faltan dos datos que solo el autor del proyecto puede aportar, y definir el nombre.

- [ ] **Tramos reales.** Cuántos tramos y con qué nombres los usa la gente (puntos de referencia, kilómetros, retornos). Los nombres de uso cotidiano valen más que cualquier división técnica.
- [ ] **Rutas alternas.** Incluir solo las que se conocen y se confirman a mano. La IA no debe inventar rutas: una mala sugerencia en una carretera con deslaves es un riesgo real.
- [ ] **Nombre.** Opciones: "¿Cómo está Los Chorros?", "Chorros en Vivo", "PasaYa", "Ruta Libre" (la última escala mejor a otras carreteras).
- [ ] **Siguiente paso.** Esquema de base de datos (corredores, tramos y reportes, con RLS y la lógica de confianza por corroboración) y plan de los 90 minutos.

Plan técnico completo: Implementación · Prompts para construir: Prompts
