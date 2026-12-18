import { redirect } from 'next/navigation';
import BottomNav from '@/components/nav/BottomNav';
import RoutineClient, {
  type BloqueFila,
  type HabitoFila,
  type ProgramadaFila,
} from '@/components/routine/RoutineClient';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { horaDecimal, hoyEnZona, normalizarFrecuencia } from '@/lib/stats';

const MENSAJES_ERROR: Record<string, string> = {
  bloque: 'Revisa el bloque: la hora final debe ser posterior a la inicial.',
  validacion: 'Revisa los datos e inténtalo de nuevo.',
  habito: 'Ese hábito ya no existe.',
  no_cabe: 'Ese horario no cabe en tus huecos libres. Elige otra hora o libera un bloque.',
  solapa: 'Ese horario se solapa con otra sesión ya programada.',
  guardar: 'No pudimos guardar el cambio. Inténtalo de nuevo.',
};

const MENSAJES_OK: Record<string, string> = {
  bloque: 'Bloque guardado. Las propuestas se recalculan con tus horarios reales.',
  programada: 'Programado en tu rutina.',
  rechazada: 'Propuesta rechazada. No volverá a aparecer para ese día.',
  cancelada: 'Sesión cancelada. La propuesta no volverá a aparecer para ese día.',
  eliminada: 'Sesión eliminada de tu rutina.',
  bloque_quitado: 'Bloque eliminado.',
  reprogramada: 'Hora actualizada en tu rutina.',
};

export default async function RoutinePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;
  const supabase = await createServerSupabaseClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    redirect('/onboarding');
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('hora_despertar, hora_dormir, zona_horaria, preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const zona = perfil?.zona_horaria ?? 'America/Bogota';
  const hoy = hoyEnZona(zona);
  const preferencias = (perfil?.preferencias ?? {}) as Record<string, unknown>;
  const margen = typeof preferencias.margen_bloques === 'number' ? preferencias.margen_bloques : 10;

  const [{ data: bloquesRows }, { data: habitosRows }, { data: rutinaRows }] = await Promise.all([
    supabase
      .from('bloques_ocupados')
      .select('*')
      .eq('user_id', user.id)
      .order('dia_semana', { ascending: true })
      .order('hora_inicio', { ascending: true }),
    supabase
      .from('habitos')
      .select('*')
      .eq('user_id', user.id)
      .eq('archivado', false)
      .order('creado_en', { ascending: true }),
    supabase
      .from('rutina_programada')
      .select('id, habito_id, fecha, hora_inicio, hora_fin, estado, habitos(nombre)')
      .gte('fecha', hoy)
      .order('fecha', { ascending: true })
      .order('hora_inicio', { ascending: true })
      .limit(100),
  ]);

  const bloques: BloqueFila[] = (bloquesRows ?? []).map((b) => ({
    id: b.id,
    diaSemana: b.dia_semana,
    horaInicio: b.hora_inicio as string,
    horaFin: b.hora_fin as string,
    tipo: b.tipo as string,
    etiqueta: (b.etiqueta as string | null) ?? null,
  }));

  const habitos: HabitoFila[] = (habitosRows ?? []).map((h) => ({
    id: h.id,
    nombre: h.nombre,
    icono: (h.icono as string | null) ?? '📌',
    color: (h.color as string | null) ?? '#10B981',
    duracionMin: h.duracion_min ?? 30,
    frecuencia: normalizarFrecuencia(h.frecuencia),
    momentoPreferido: (h.momento_preferido as string | null) ?? 'mañana',
    prioridad: h.prioridad ?? 3,
    horaPreferida: (h.hora_preferida as string | null) ?? null,
  }));

  // Propuestas rechazadas o sesiones canceladas: se suprimen para ese habito y fecha
  const rechazadas = (rutinaRows ?? [])
    .filter((r) => r.estado === 'rechazada')
    .map((r) => ({
      habitoId: r.habito_id as string,
      fecha: r.fecha as string,
    }));

  const programadas: ProgramadaFila[] = (rutinaRows ?? [])
    .filter((r) => r.estado === 'aceptada' || r.estado === 'movida')
    .map((r) => ({
      id: r.id,
      habitoId: r.habito_id,
      habitoNombre: (r.habitos as { nombre?: string } | null)?.nombre ?? 'Hábito',
      fecha: r.fecha as string,
      horaInicio: r.hora_inicio as string,
      horaFin: r.hora_fin as string,
      estado: r.estado as string,
    }));

  return (
    <>
    <main className="min-h-screen animate-rise pb-32 pt-8">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">Rutina</h1>
      <p className="mb-6 mt-1 text-[15px] text-muted">
        Tus hábitos, ubicados en los huecos que sí tienes libres.
      </p>

      <RoutineClient
        hoy={hoy}
        despertar={horaDecimal(perfil?.hora_despertar)}
        dormir={horaDecimal(perfil?.hora_dormir)}
        margen={margen}
        bloques={bloques}
        habitos={habitos}
        programadas={programadas}
        rechazadas={rechazadas}
        mensajeExito={ok ? MENSAJES_OK[ok] : undefined}
        mensajeError={error ? (MENSAJES_ERROR[error] ?? MENSAJES_ERROR.guardar) : undefined}
      />

    </main>
      <BottomNav />
    </>
  );
}
