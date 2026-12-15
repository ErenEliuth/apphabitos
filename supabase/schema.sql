-- ============================================================
-- AppHabitos - Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar COMPLETO una sola vez en: Supabase > SQL Editor > New query > Run
--
-- ATENCION: es un script de INSTALACION INICIAL, NO una migracion.
-- Borra y recrea las 8 tablas propias de la app (auth.* y storage.* no se tocan).
-- NUNCA reejecutarlo sobre una base con datos reales: perderia usuarios,
-- habitos y registros. Para cambios posteriores usar supabase/migrations/*.
-- ============================================================

-- ------------------------------------------------------------
-- 0. Limpieza de intentos anteriores (solo tablas de esta app)
-- ------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop function if exists public.set_updated_at();
drop function if exists public.handle_updated_at();
drop function if exists public.handle_created_at();

drop table if exists public.consejos_usuario cascade;
drop table if exists public.consejos cascade;
drop table if exists public.registros_habito cascade;
drop table if exists public.rutina_programada cascade;
drop table if exists public.tareas cascade;
drop table if exists public.habitos cascade;
drop table if exists public.bloques_ocupados cascade;
drop table if exists public.perfiles cascade;

-- ============================================================
-- 1. PERFILES
-- ============================================================
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  avatar text,
  hora_despertar time not null default '07:00:00',
  hora_dormir time not null default '23:00:00',
  zona_horaria text not null default 'America/Bogota',
  preferencias jsonb not null default '{"frecuencia_nube": 3, "margen_bloques": 10}'::jsonb
    check (jsonb_typeof(preferencias) = 'object'),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.perfiles is 'Perfil extendido del usuario con horarios y preferencias';
comment on column public.perfiles.hora_despertar is 'Hora de despertar (HH:MM)';
comment on column public.perfiles.hora_dormir is 'Hora de dormir (HH:MM)';
comment on column public.perfiles.preferencias is 'frecuencia_nube (max consejos/dia) y margen_bloques (min)';

alter table public.perfiles enable row level security;

drop policy if exists perfiles_select_own on public.perfiles;
create policy perfiles_select_own on public.perfiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists perfiles_insert_own on public.perfiles;
create policy perfiles_insert_own on public.perfiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists perfiles_update_own on public.perfiles;
create policy perfiles_update_own on public.perfiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists perfiles_delete_own on public.perfiles;
create policy perfiles_delete_own on public.perfiles
  for delete to authenticated
  using (id = auth.uid());

-- ============================================================
-- 2. BLOQUES OCUPADOS (estudio/trabajo)
-- ============================================================
create table public.bloques_ocupados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  hora_inicio time not null,
  hora_fin time not null check (hora_fin > hora_inicio),
  tipo text not null check (tipo in ('estudio', 'trabajo')),
  etiqueta text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.bloques_ocupados is 'Bloques ocupados de estudio/trabajo por dia de semana (0=domingo ... 6=sabado)';

alter table public.bloques_ocupados enable row level security;

drop policy if exists bloques_select_own on public.bloques_ocupados;
create policy bloques_select_own on public.bloques_ocupados
  for select to authenticated using (user_id = auth.uid());

drop policy if exists bloques_insert_own on public.bloques_ocupados;
create policy bloques_insert_own on public.bloques_ocupados
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists bloques_update_own on public.bloques_ocupados;
create policy bloques_update_own on public.bloques_ocupados
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists bloques_delete_own on public.bloques_ocupados;
create policy bloques_delete_own on public.bloques_ocupados
  for delete to authenticated using (user_id = auth.uid());

create index bloques_ocupados_user_dia_idx
  on public.bloques_ocupados (user_id, dia_semana);

-- ============================================================
-- 3. HABITOS
-- ============================================================
create table public.habitos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(btrim(nombre)) between 1 and 120),
  icono text not null default '📌',
  color text not null default '#10B981'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  duracion_min integer not null default 30
    check (duracion_min between 1 and 1440),
  meta_valor numeric check (meta_valor is null or meta_valor >= 0),
  meta_unidad text check (length(coalesce(meta_unidad, '')) <= 30),
  frecuencia jsonb not null default '[]'::jsonb
    check (jsonb_typeof(frecuencia) = 'array'),
  momento_preferido text not null default 'mañana'
    check (momento_preferido in ('mañana', 'tarde', 'noche')),
  hora_preferida time,
  prioridad smallint not null default 3 check (prioridad between 1 and 5),
  archivado boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check ((meta_valor is null) = (meta_unidad is null))
);

comment on table public.habitos is 'Habitos recurrentes del usuario';
comment on column public.habitos.frecuencia is 'Array JSON de dias de semana 0..6 en que se repite el habito';
comment on column public.habitos.meta_valor is 'Meta numerica opcional (ej. 5000 en pasos, 3 en vasos). Nula junto con meta_unidad si no hay meta';

alter table public.habitos enable row level security;

drop policy if exists habitos_select_own on public.habitos;
create policy habitos_select_own on public.habitos
  for select to authenticated using (user_id = auth.uid());

drop policy if exists habitos_insert_own on public.habitos;
create policy habitos_insert_own on public.habitos
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists habitos_update_own on public.habitos;
create policy habitos_update_own on public.habitos
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists habitos_delete_own on public.habitos;
create policy habitos_delete_own on public.habitos
  for delete to authenticated using (user_id = auth.uid());

create index habitos_user_activos_idx
  on public.habitos (user_id, archivado);

-- ============================================================
-- 4. RUTINA PROGRAMADA (sugerencias del planificador)
-- ============================================================
create table public.rutina_programada (
  id uuid primary key default gen_random_uuid(),
  habito_id uuid not null references public.habitos (id) on delete cascade,
  fecha date not null default current_date,
  hora_inicio time not null,
  hora_fin time not null check (hora_fin > hora_inicio),
  estado text not null default 'sugerida'
    check (estado in ('sugerida', 'aceptada', 'movida', 'rechazada')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.rutina_programada is 'Propuestas de horario por habito y fecha. La pertenencia se valida via habitos.user_id en RLS';

alter table public.rutina_programada enable row level security;

drop policy if exists rutina_select_own on public.rutina_programada;
create policy rutina_select_own on public.rutina_programada
  for select to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = rutina_programada.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists rutina_insert_own on public.rutina_programada;
create policy rutina_insert_own on public.rutina_programada
  for insert to authenticated
  with check (exists (
    select 1 from public.habitos h
    where h.id = rutina_programada.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists rutina_update_own on public.rutina_programada;
create policy rutina_update_own on public.rutina_programada
  for update to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = rutina_programada.habito_id and h.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.habitos h
    where h.id = rutina_programada.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists rutina_delete_own on public.rutina_programada;
create policy rutina_delete_own on public.rutina_programada
  for delete to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = rutina_programada.habito_id and h.user_id = auth.uid()
  ));

create index rutina_programada_habito_fecha_idx
  on public.rutina_programada (habito_id, fecha);

-- ============================================================
-- 5. REGISTROS DE HABITO (seguimiento diario)
-- ============================================================
create table public.registros_habito (
  id uuid primary key default gen_random_uuid(),
  habito_id uuid not null references public.habitos (id) on delete cascade,
  fecha date not null default current_date,
  valor numeric check (valor is null or valor >= 0),
  completado boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (habito_id, fecha)
);

comment on table public.registros_habito is 'Registro diario por habito (uno por dia). valor = cantidad lograda (min, pasos, vasos)';
comment on column public.registros_habito.valor is 'Cantidad numerica lograda ese dia; null si solo se marco completado';

alter table public.registros_habito enable row level security;

drop policy if exists registros_select_own on public.registros_habito;
create policy registros_select_own on public.registros_habito
  for select to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = registros_habito.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists registros_insert_own on public.registros_habito;
create policy registros_insert_own on public.registros_habito
  for insert to authenticated
  with check (exists (
    select 1 from public.habitos h
    where h.id = registros_habito.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists registros_update_own on public.registros_habito;
create policy registros_update_own on public.registros_habito
  for update to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = registros_habito.habito_id and h.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.habitos h
    where h.id = registros_habito.habito_id and h.user_id = auth.uid()
  ));

drop policy if exists registros_delete_own on public.registros_habito;
create policy registros_delete_own on public.registros_habito
  for delete to authenticated
  using (exists (
    select 1 from public.habitos h
    where h.id = registros_habito.habito_id and h.user_id = auth.uid()
  ));

-- ============================================================
-- 6. TAREAS (puntuales, no recurrentes)
-- ============================================================
create table public.tareas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 1 and 200),
  fecha date not null default current_date,
  hora time,
  completada boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.tareas is 'Tareas puntuales del usuario';

alter table public.tareas enable row level security;

drop policy if exists tareas_select_own on public.tareas;
create policy tareas_select_own on public.tareas
  for select to authenticated using (user_id = auth.uid());

drop policy if exists tareas_insert_own on public.tareas;
create policy tareas_insert_own on public.tareas
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists tareas_update_own on public.tareas;
create policy tareas_update_own on public.tareas
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists tareas_delete_own on public.tareas;
create policy tareas_delete_own on public.tareas
  for delete to authenticated using (user_id = auth.uid());

create index tareas_user_fecha_idx on public.tareas (user_id, fecha);

-- ============================================================
-- 7. CONSEJOS (nube flotante) - id de texto estable (01..14)
--    Lo escribe SOLO el script de sync con service_role.
-- ============================================================
create table public.consejos (
  id text primary key check (length(btrim(id)) between 1 and 60),
  texto text not null check (length(btrim(texto)) between 1 and 500),
  categoria text not null default 'general',
  disparador text not null default 'aleatorio',
  fuente text not null default 'original' check (fuente in ('original', 'libro')),
  libro text,
  capitulo_dia text,
  es_cita_textual boolean not null default false,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (fuente = 'original' or libro is not null)
);

comment on table public.consejos is 'Banco de consejos de la nube flotante. fuente=libro solo con libro/capitulo_dia y es_cita_textual=false';

alter table public.consejos enable row level security;

drop policy if exists consejos_select_activos on public.consejos;
create policy consejos_select_activos on public.consejos
  for select to authenticated using (activo = true);

create index consejos_activo_disparador_idx
  on public.consejos (disparador) where activo;

-- Semilla inicial: mismos 14 consejos de brain/consejos-nube-flotante.md
-- (el sync de Obsidian los puede actualizar despues con service_role)
insert into public.consejos
  (id, texto, categoria, disparador, fuente, libro, capitulo_dia, es_cita_textual, activo)
values
  ('01', 'Empieza con algo pequeño y aumenta poco a poco', 'mañana', 'inicio_dia', 'original', null, null, false, true),
  ('02', 'La consistencia supera a la intensidad', 'mañana', 'inicio_dia', 'original', null, null, false, true),
  ('03', 'Los pequeños pasos todos los días superan a los grandes a la semana', 'mañana', 'inicio_dia', 'original', null, null, false, true),
  ('04', 'La disciplina es hacer lo necesario incluso cuando no quieres', 'tarde', 'baja_motivacion', 'original', null, null, false, true),
  ('05', 'Cada día que completas un hábito, estás construyendo tu carácter', 'tarde', 'avance', 'original', null, null, false, true),
  ('06', 'No te castigues si fallas; vuelve a intentarlo mañana', 'tarde', 'racha_rota', 'original', null, null, false, true),
  ('07', 'Un día fallado no es un fracaso, es parte del proceso', 'noche', 'revision_semanal', 'original', null, null, false, true),
  ('08', 'Acomódate al cambio, no luches contra él', 'noche', 'hueco_libre', 'original', null, null, false, true),
  ('09', 'Celebra los pequeños logros; son el combustible de la motivación', 'cualquier', 'avance', 'original', null, null, false, true),
  ('10', 'Tu futuro yo te agradecerá la versión de ti mismo que estás construyendo hoy', 'cualquier', 'avance', 'original', null, null, false, true),
  ('11', 'La autodisciplina no es privación, es libertad', 'cualquier', 'aleatorio', 'libro', 'La autodisciplina en diez días', 'Día 1', false, true),
  ('12', 'Los hábitos son la arquitectura de tu vida', 'cualquier', 'aleatorio', 'libro', 'La autodisciplina en diez días', 'Día 2', false, true),
  ('13', 'No necesitas ser perfecto, solo constante', 'cualquier', 'aleatorio', 'libro', 'La autodisciplina en diez días', 'Día 3', false, true),
  ('14', 'Empieza hoy. No mañana, no el próximo lunes. Empieza ahora mismo', 'cualquier', 'nuevo_habito', 'original', null, null, false, true)
on conflict (id) do update set
  texto = excluded.texto,
  categoria = excluded.categoria,
  disparador = excluded.disparador,
  fuente = excluded.fuente,
  libro = excluded.libro,
  capitulo_dia = excluded.capitulo_dia,
  es_cita_textual = excluded.es_cita_textual,
  activo = excluded.activo;

-- ============================================================
-- 8. CONSEJOS POR USUARIO (historial, util, ocultar)
-- ============================================================
create table public.consejos_usuario (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  consejo_id text not null references public.consejos (id) on delete cascade,
  ultima_vez_mostrado timestamptz,
  util boolean,
  ocultar boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (user_id, consejo_id)
);

comment on table public.consejos_usuario is 'Historial de consejos mostrados por usuario (no repetir en 14 dias se valida en la app)';

alter table public.consejos_usuario enable row level security;

drop policy if exists consejos_usuario_select_own on public.consejos_usuario;
create policy consejos_usuario_select_own on public.consejos_usuario
  for select to authenticated using (user_id = auth.uid());

drop policy if exists consejos_usuario_insert_own on public.consejos_usuario;
create policy consejos_usuario_insert_own on public.consejos_usuario
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists consejos_usuario_update_own on public.consejos_usuario;
create policy consejos_usuario_update_own on public.consejos_usuario
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists consejos_usuario_delete_own on public.consejos_usuario;
create policy consejos_usuario_delete_own on public.consejos_usuario
  for delete to authenticated using (user_id = auth.uid());

-- ============================================================
-- 9. PRIVILEGIOS (la seguridad fina sigue siendo RLS)
-- ============================================================
revoke all on public.perfiles, public.bloques_ocupados, public.habitos,
  public.rutina_programada, public.registros_habito, public.tareas,
  public.consejos, public.consejos_usuario
  from anon;

grant select, insert, update, delete
  on public.perfiles, public.bloques_ocupados, public.habitos,
     public.rutina_programada, public.registros_habito, public.tareas,
     public.consejos_usuario
  to authenticated;

grant select on public.consejos to authenticated;

-- ============================================================
-- 10. TRIGGERS
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.actualizado_en = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists trg_perfiles_updated_at on public.perfiles;
create trigger trg_perfiles_updated_at
  before update on public.perfiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bloques_updated_at on public.bloques_ocupados;
create trigger trg_bloques_updated_at
  before update on public.bloques_ocupados
  for each row execute function public.set_updated_at();

drop trigger if exists trg_habitos_updated_at on public.habitos;
create trigger trg_habitos_updated_at
  before update on public.habitos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_rutina_updated_at on public.rutina_programada;
create trigger trg_rutina_updated_at
  before update on public.rutina_programada
  for each row execute function public.set_updated_at();

drop trigger if exists trg_registros_updated_at on public.registros_habito;
create trigger trg_registros_updated_at
  before update on public.registros_habito
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tareas_updated_at on public.tareas;
create trigger trg_tareas_updated_at
  before update on public.tareas
  for each row execute function public.set_updated_at();

drop trigger if exists trg_consejos_updated_at on public.consejos;
create trigger trg_consejos_updated_at
  before update on public.consejos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_consejos_usuario_updated_at on public.consejos_usuario;
create trigger trg_consejos_usuario_updated_at
  before update on public.consejos_usuario
  for each row execute function public.set_updated_at();

-- Crear perfil automaticamente cuando se registra un usuario
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, avatar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfiles para usuarios que ya existian antes de este script
insert into public.perfiles (id, nombre, avatar)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- ============================================================
-- 11. VERIFICACION FINAL
-- ============================================================
select '✅ Esquema cargado correctamente' as estado;

select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'perfiles', 'bloques_ocupados', 'habitos', 'rutina_programada',
    'registros_habito', 'tareas', 'consejos', 'consejos_usuario'
  )
order by table_name;
