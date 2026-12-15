-- Migracion 0002: hora opcional en tareas puntuales.
-- Ejecutar UNA vez en Supabase > SQL Editor. No destructiva.
alter table public.tareas add column if not exists hora time;

comment on column public.tareas.hora is 'Hora opcional de la tarea puntual; null = sin hora especifica';
