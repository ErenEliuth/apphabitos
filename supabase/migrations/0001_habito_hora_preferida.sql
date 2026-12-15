-- Migracion 0001: hora preferida opcional por habito.
-- Ejecutar UNA vez en Supabase > SQL Editor. No destructiva.
alter table public.habitos add column if not exists hora_preferida time;

comment on column public.habitos.hora_preferida is 'Hora preferida opcional (HH:MM) para ubicar el habito en la rutina';
