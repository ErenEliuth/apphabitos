# Arquitectura General de la Aplicación

## Visión general
PWA de seguimiento de hábitos con planificación automática de rutina, pensada primero para móvil.
Stack: Next.js 14 (App Router) + TypeScript + Tailwind CSS.
Base de datos y auth: Supabase (Postgres + Auth + RLS).
Despliegue: Vercel con GitHub Actions.
Cerveza/intelecto: Obsidian bóveda `/brain` como fuente de verdad.

## Decisiones clave

### 1. Stack frontend
- **Next.js 14 App Router** por rutas tipo archivo, renderizado híbrido SSG/SSR/ISR y API routes integrados.
- **TypeScript estricto** en todo el proyecto (`strict: true` en tsconfig).
- **Tailwind CSS** con configuración mobile-first (ancho ideal 360-430px).
- **PWA features**: manifest, service worker, offline básico, notificaciones.

### 2. Arquitectura de datos
- **Supabase** como BaaS: Postgres con RLS, Auth integrado, edge functions.
- **RLS activado en todas las tablas** sin excepción. Política base: `using user_id = auth.uid()` y `with check user_id`.
- `user_id` tiene default `auth.uid()` en la base de datos, nunca se envía desde el cliente.
- Tablas hijas validan pertenencia a través de claves foráneas.

### 3. Flujo Obsidian → Supabase
- **Fuente de verdad**: Bóveda `/brain` en el repositorio.
- **Sincronización**: Script en GitHub Actions (push a main) lee notas Markdown con frontmatter y actualiza Supabase.
- **No lectura en tiempo de ejecución**: La app lee siempre de Supabase, no de Obsidian directo.
- **Validación**: Script valida texto plano, evita contenido malicioso.

### 4. Estructura de carpetas
```
/brain/
  /decisiones/      # Una nota MD por decisión técnica
  /consejos-nube-flotante.md  # Tabla centralizada de consejos con frontmatter
  /esquema-supabase.sql  # Esquema SQL base

/app/
  /onboarding       # Onboarding flow (wellcome, social login, horarios)
  /habits           # CRUD hábitos y tareas
  /routine          # Planificador de huecos libres
  /cloud            # Nube flotante de consejos
  /calendar         # Calendario y estadísticas
  /profile          # Perfil y ajustes

/lib/
  /planner          # Funciones puras del planificador + tests unitarios
  /cloud            # Lógica selección de consejos por disparador
  /utils            # Utilidades: formateo fechas, validación
  /supabase         # Cliente y helpers

/components/
  /ui               # Componentes base (Button, Input, etc.)
  /habits           # HabitCard, progress circle
  /planner          # Routine suggestions grid, timeline
  /cloud            # FloatingCloud component
  /timeline         # Horizontal timeline view

/public/
  /icons            # Íconos PWA (manifest)
  /manifest.json    # Manifest PWA
  /sw.js            # Service worker

/.github/workflows/
  /sync-obsidian.yml  # GitHub Actions sync script
  /ci.yml           # CI pipeline

/supabase/
  /auth             # Providers config (Google, Apple, email)
  /migraciones/     # SQL migrations versionadas
  /políticas/       # RLS policies SQL

## Modelo de datos mínimo (tablas con RLS)

### perfiles
- id (PK), user_id (unique, default auth.uid()), nombre, avatar
- hora_despertar, hora_dormir, zona_horaria
- preferencias: frecuencia_nube, margen_bloques (default 10 min)

### bloques_ocupados
- id (PK), user_id, dia_semana (0-6), hora_inicio, hora_fin, tipo (estudio/trabajo), etiqueta

### habitos
- id (PK), user_id, nombre, icono, color, duracion_min, meta_valor, meta_unidad
- frecuencia (días semana), momento_preferido (mañana/tarde/noche), prioridad (1-5)
- archivado (boolean)

### rutina_programada
- id (PK), habito_id (FK → habitos), fecha, hora_inicio, hora_fin, estado (sugerida/aceptada/movida/rechazada)

### registros_habito
- id (PK), habito_id (FK), fecha, valor, completado (boolean)

### tareas
- id (PK), user_id, titulo, fecha, completada (boolean)

### consejos
- id (PK), texto, categoria, disparador, fuente (original/libro), libro, capitulo_dia, es_cita_textual, activo

### consejos_usuario
- id (PK), user_id, consejo_id (FK → consejos), ultima_vez_mostrado, util, ocultar

## Seguridad (validado)

### RLS
- Todas las tablas tienen RLS activado.
- Política base: solo authenticated, usando user_id.
- service_role solo en GitHub Actions secrets.

### Secretos
- `.env.local` ignorado por Git.
- `.env.example` solo nombres.
- Vercel: NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY.
- GitHub Actions: SUPABASE_SERVICE_ROLE_KEY.

### CSP
- Configurada en next.config.js.
- Estrategia: `'unsafe-inline'` inicial, migrar a nonces.
- Headers: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS, Content-Security-Policy.

### Autenticación
- Proveedores: Google, Apple, correo OAuth.
- Verificación de email obligatoria antes de acceso.
- URLs de redirección limitadas a dominios propios.

### CI/CD
- Repositorio privado, rama main protegida.
- Dependabot, secret scanning, push protection activados.
- 2FA en GitHub, Vercel, Supabase.
- CI en cada PR: npm ci, lint, tsc --noEmit, test, npm audit --audit-level=high.

## Próximos pasos (fase actual)

### Pendientes inmediatas
1. [x] Crear `/brain/decisiones/seguridad-inicial.md` ✅
2. [x] Crear `/brain/consejos-nube-flotante.md` ✅
3. [x] Crear `/brain/decisiones/arquitectura-general.md` ✅
4. [ ] Configurar proyecto Supabase (tablas, RLS, Auth providers)
5. [ ] Setup Next.js con Tailwind y configuración base
6. [ ] Crear esquema SQL base con migraciones
7. [] Implementar onboarding flow

### Decisiones por Confirmar
- **Proveedores auth inicial**: ¿Google + Apple + correo o empezar con uno solo?
- **Modo oscuro**: ¿Desde el inicio o opt-in?
- **Frecuencia consejos**: Confirmar máximo 3 al día o ajustar.
- **Margen entre bloques**: Confirmar 10 min por defecto o ajustar.

## Checklist seguridad (referencia)
- [ ] RLS en todas tablas ✅ (documentado)
- [ ] service_role solo en GitHub Actions ✅ (documentado)
- [ ] Redirecciones Auth limitadas ✅ (documentado)
- [ ] Verificación correo activada ✅ (por definir en Supabase)
- [ ] Cabeceras CSP ✅ (documentado)
- [ ] Sin claves en repositorio ✅ (documentado)
- [ ] Dependabot activado ✅ (por configurar)
- [ ] 2FA en proveedores ✅ (por configurar)
