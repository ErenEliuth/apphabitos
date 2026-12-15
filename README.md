# AppHabitos

PWA de seguimiento de hábitos con planificación automática de rutina, pensada primero para móvil (360–430 px).

La app deduce tus huecos libres (despertar → dormir menos estudio/trabajo y un margen) y propone dónde ubicar cada hábito. Una nube flotante muestra consejos de autodisciplina según disparadores, sin culpa.

## Stack

- **Frontend:** Next.js (App Router) + TypeScript estricto + Tailwind CSS
- **Datos/Auth:** Supabase (Postgres + Auth + Row Level Security)
- **Despliegue:** Vercel (automático desde GitHub)
- **Contenido:** bóveda Obsidian en `/brain` (fuente de verdad de consejos y decisiones); GitHub Actions sincroniza los consejos a Supabase en cada push

## Correr en local

Requisitos: Node 22.

```powershell
npm ci
Copy-Item .env.example .env.local   # luego llena los valores (abajo)
npm run dev                          # http://localhost:3000
```

### Variables de entorno (`.env.local`)

| Variable | Dónde obtenerla | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → **Project URL** (`https://<ref>.supabase.co`, **sin** `/rest/v1/`) | Cliente público (anon, protegido por RLS) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → `anon public` | Cliente público |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → `service_role` | **Solo servidor**: secreto en GitHub Actions y variable de servidor en Vercel. Nunca en el cliente ni en commits. Habilita borrar la cuenta completa desde Perfil |

En Vercel define solo las dos `NEXT_PUBLIC_*` (y, si quieres borrado completo de cuenta, la `service_role` como variable de servidor). En GitHub: `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` como *repository secrets* para el workflow de sincronización.

### Base de datos (una vez)

1. Crea el proyecto en Supabase.
2. En **SQL Editor**, ejecuta completo `supabase/schema.sql` (**instalación inicial destructiva**: no reejecutarlo sobre datos reales).
3. Ejecuta `supabase/migrations/0001_habito_hora_preferida.sql` (agrega la columna opcional de hora por hábito; también es seguro ejecutarlo más de una vez).
4. En **Authentication → URL Configuration**: Site URL `http://localhost:3000` y Redirect URLs `http://localhost:3000/**` (agrega tu dominio de Vercel después).
5. En **Authentication → Providers**: activa Email (y Google cuando tengas el OAuth de Google Cloud; deja la URL de callback `https://<ref>.supabase.co/auth/v1/callback` allá).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (webpack) |
| `npm run build` | Build de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest: unitarias del planificador y de estadísticas (`tests/`) |
| `npm run lint` | ESLint (config flat de Next 16) |

## Estructura

```
app/            Rutas (onboarding, registro, bienvenida, dashboard, habits, routine, estadisticas, perfil)
components/     UI reutilizable (nav inferior, HabitCard, nube de consejos, PWA)
lib/            planner.ts (funciones puras), stats.ts, clientes Supabase (browser/servidor/middleware)
brain/          Especificaciones, decisiones y consejos (fuente de verdad de contenido)
supabase/       schema.sql (instalación) y migrations/
public/         manifest.json, sw.js (solo estáticos), offline.html, icons/
.github/workflows/  ci.yml (PRs) y sync-obsidian.yml (consejos → Supabase)
```

## Seguridad (resumen)

RLS activado en todas las tablas (`user_id = auth.uid()`, `user_id` con default `auth.uid()`); sesión en cookies vía `@supabase/ssr` con refresco en `proxy.ts`; cabeceras CSP/HSTS en `next.config.js`; service worker que **nunca** cachea respuestas autenticadas; secretos solo en `.env.local` (ignorado) y en secretos de GitHub/Vercel. Detalle completo en `brain/decisiones/seguridad-inicial.md`. Antes de publicar: prueba de RLS con dos usuarios (A no puede leer/editar/borrar datos de B).

## Despliegue en Vercel

1. Importa el repo en Vercel (framework Next.js detectado automáticamente).
2. Agrega las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Production y Preview).
3. En Supabase, suma tu dominio a *Redirect URLs* (`https://<dominio>/**`).
4. Cada push a la rama principal despliega solo.
