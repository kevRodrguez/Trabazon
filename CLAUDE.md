# Trabazón (Jammed) — instrucciones para agentes

App web móvil: estado en tiempo real de carreteras por tramos (primer corredor: Los Chorros, El Salvador), con reportes de la comunidad al estilo Waze. Supabase Builder Day.

**Antes de cada tarea lee:** `docs/PLAN.md` (técnico), `docs/DESIGN.md` (visual) y la pantalla correspondiente en `docs/design/`. Si un prompt de `docs/PROMPTS.md` contradice esos archivos: lo visual lo manda DESIGN.md, lo técnico PLAN.md.

## Stack real (no el de los prompts)
- **Next.js 16.5** (App Router, TS, Tailwind v4). NO es el Next que conoces: lee `node_modules/next/dist/docs/` antes de usar APIs. `proxy.ts` reemplaza a `middleware.ts`. `params`, `cookies()` y `headers()` son async. `LayoutProps<"/">` / `PageProps<"/c/[slug]">` son tipos globales.
- `@supabase/ssr`: `lib/supabase/client.ts` (navegador, singleton) y `lib/supabase/server.ts` (async). Tipos: `lib/database.types.ts`. Sesión anónima: `hooks/useAnonSession.ts`.
- Mapa: `maplibre-gl` (OpenFreeMap + AWS Terrain Tiles, sin clave). Respaldo: three / @react-three/fiber / drei.
- Supabase proyecto `dnptpsvjntgabgteruuc` (MCP de Supabase disponible). Migraciones en `supabase/migrations/NNNN_nombre.sql`; aplícalas con el MCP `apply_migration` y guarda el mismo SQL en el archivo.

## Reglas
- **i18n:** ningún texto de UI en componentes. Server: `const { t } = await getT()` (`lib/i18n/server.ts`). Client: `const { t } = useT()` (`lib/i18n/client.tsx`). Claves `"<modulo>.<clave>"`. Cada módulo tiene su archivo `messages/{es,en}/<modulo>.json`; edita SOLO el de tu módulo (`common` es compartido: no lo cambies, pide al orquestador).
- Mobile first 390px, fondo crema, `.sticker`, tokens de `globals.css`. Estado = color + personaje (`<Mascot status>`) + texto, nunca solo color. Áreas táctiles ≥ 44px.
- Ningún dato de Los Chorros en componentes: todo de la base.
- Nunca claves secretas en el cliente: solo `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Si algo es ambiguo, elige lo más simple que funcione y dilo.

## Git (trazabilidad)
- Ramas: `main` (desplegable) ← `dev` (integración) ← `feature/<modulo>`.
- Trabaja en tu rama `feature/<modulo>`. **Commit y push por fase** (cada pieza que funciona: migración, componente, página, i18n…), mensajes tipo `feat(ranking): vista leaderboard semanal`. Nunca un solo commit al final.
- Antes de cada push: `npm run build` debe pasar. Push: `git push -u origin feature/<modulo>`.
- No hagas merge a `dev` ni a `main`: lo hace el orquestador.
- No toques archivos de otros módulos; si necesitas algo compartido, avisa.
