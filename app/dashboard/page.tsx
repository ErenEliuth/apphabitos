import { redirect } from 'next/navigation';
import BottomNav from '@/components/nav/BottomNav';
import DashboardClient, { type HabitoConEstado } from '@/components/dashboard/DashboardClient';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { calcularHuecos, type DiaSemana } from '@/lib/planner';
import {
  esDiaEsperado,
  etiquetaHora,
  horaDecimal,
  hoyEnZona,
  normalizarFrecuencia,
  parseFechaISO,
  sumarDias,
} from '@/lib/stats';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createServerSupabaseClient();
  // Lectura local de la cookie (sin red): RLS valida el token en cada consulta
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    redirect('/onboarding');
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('nombre, zona_horaria, hora_despertar, hora_dormir, preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const zona = perfil?.zona_horaria ?? 'America/Bogota';
  const hoy = hoyEnZona(zona);
  const weekday = parseFechaISO(hoy).getDay() as DiaSemana;

  // Una sola ronda de consultas (RLS limita todo al usuario actual).
  // registros de hoy no depende de los ids: la RLS de la tabla ya filtra por dueno.
  const [
    { data: habitosRows },
    { data: tareas },
    { data: bloquesTodos },
    { data: consejosRows },
    { data: historial },
    { data: registros },
  ] = await Promise.all([
    supabase
      .from('habitos')
      .select('*')
      .eq('user_id', user.id)
      .eq('archivado', false)
      .order('creado_en', { ascending: true }),
    supabase
      .from('tareas')
      .select('*')
      .eq('user_id', user.id)
      .eq('fecha', hoy)
      .order('hora', { ascending: true, nullsFirst: true }),
    supabase
      .from('bloques_ocupados')
      .select('dia_semana, hora_inicio, hora_fin, tipo, etiqueta')
      .eq('user_id', user.id),
    supabase
      .from('consejos')
      .select('id, texto, categoria, disparador, fuente, libro, capitulo_dia, activo')
      .eq('activo', true),
    supabase
      .from('consejos_usuario')
      .select('consejo_id, ultima_vez_mostrado, util, ocultar')
      .eq('user_id', user.id),
    supabase.from('registros_habito').select('habito_id, completado').eq('fecha', hoy),
  ]);

  const habitosHoy = (habitosRows ?? []).filter((h) =>
    esDiaEsperado(hoy, normalizarFrecuencia(h.frecuencia)),
  );
  const bloques = (bloquesTodos ?? []).filter((b) => b.dia_semana === weekday);

  const completadosSet = new Set(
    (registros ?? []).filter((r) => r.completado).map((r) => r.habito_id),
  );

  const habitos: HabitoConEstado[] = habitosHoy.map((h) => ({
    id: h.id,
    nombre: h.nombre,
    icono: h.icono ?? '📌',
    color: h.color ?? '#10B981',
    duracionMin: h.duracion_min ?? 30,
    metaValor: h.meta_valor === null || h.meta_valor === undefined ? null : Number(h.meta_valor),
    metaUnidad: h.meta_unidad ?? null,
    horaPreferida: h.hora_preferida ?? null,
    completado: completadosSet.has(h.id),
  }));

  const tareasHoy = (tareas ?? []).map((t) => ({
    id: t.id as string,
    titulo: t.titulo as string,
    hora: (t.hora as string | null) ?? null,
    completada: Boolean(t.completada),
  }));

  // Hueco libre de hoy segun bloques ocupados y margen configurado
  const preferencias = (perfil?.preferencias ?? {}) as Record<string, unknown>;
  const consejosActivados = preferencias.consejos_activados !== false;
  const margen = typeof preferencias.margen_bloques === 'number' ? preferencias.margen_bloques : 10;
  const despertar = horaDecimal(perfil?.hora_despertar);
  const dormir = horaDecimal(perfil?.hora_dormir);

  let huecoLibre: { minutos: number; desde: string } | null = null;
  if (despertar !== null && dormir !== null && dormir > despertar) {
    const huecos = calcularHuecos(
      { horaDespertar: despertar, horaDormir: dormir, margenMin: margen },
      (bloques ?? []).map((b) => ({
        dia: weekday,
        inicio: horaDecimal(b.hora_inicio) ?? despertar,
        fin: horaDecimal(b.hora_fin) ?? dormir,
        tipo: (b.tipo === 'trabajo' ? 'trabajo' : 'estudio') as 'estudio' | 'trabajo',
        etiqueta: b.etiqueta ?? '',
      })),
    );
    const primero = huecos.find((h) => h.dia === weekday && h.duracionMin >= 15);
    if (primero) {
      huecoLibre = { minutos: primero.duracionMin, desde: etiquetaHora(primero.inicio) };
    }
  }

  // Consejos ya consultados en la ronda paralela de arriba.
  const hace14Dias = new Date();
  hace14Dias.setDate(hace14Dias.getDate() - 14);

  const historialMap = new Map((historial ?? []).map((h) => [h.consejo_id, h]));

  // Reglas de la nube: horario activo, fuera de bloques ocupados y tope diario
  const fechaEnZona = (ts: string) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zona,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(ts));
  const partesHora = new Intl.DateTimeFormat('en-GB', {
    timeZone: zona,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const horaAhora =
    Number(partesHora.find((p) => p.type === 'hour')?.value ?? 0) % 24 +
    Number(partesHora.find((p) => p.type === 'minute')?.value ?? 0) / 60;

  const frecuenciaNube =
    typeof preferencias.frecuencia_nube === 'number' ? preferencias.frecuencia_nube : 3;
  const mostradosHoy = (historial ?? []).filter(
    (h) => h.ultima_vez_mostrado && fechaEnZona(h.ultima_vez_mostrado) === hoy,
  ).length;
  const fueraDeHorario =
    despertar !== null && dormir !== null && (horaAhora < despertar || horaAhora >= dormir);
  const dentroDeBloque = (bloques ?? []).some((b) => {
    const ini = horaDecimal(b.hora_inicio);
    const fin = horaDecimal(b.hora_fin);
    return ini !== null && fin !== null && horaAhora >= ini && horaAhora < fin;
  });
  const nubePermitida = !fueraDeHorario && !dentroDeBloque && mostradosHoy < frecuenciaNube;

  const elegibles = (consejosRows ?? []).filter((c) => {
    const h = historialMap.get(c.id);
    if (h && (h.ocultar || h.util === true)) return false;
    if (h?.ultima_vez_mostrado && new Date(h.ultima_vez_mostrado) > hace14Dias) return false;
    return true;
  });

  // Primer consejo del dia: priorizar el disparador de inicio del dia
  const deInicio = elegibles.filter((c) => c.disparador === 'inicio_dia');
  const pool = !nubePermitida
    ? []
    : mostradosHoy === 0 && deInicio.length > 0
      ? deInicio
      : elegibles;

  const consejos = pool.map((c) => ({
      id: c.id,
      texto: c.texto,
      categoria: c.categoria,
      disparador: c.disparador,
      fuente: (c.fuente === 'libro' ? 'libro' : 'original') as 'original' | 'libro',
      libro: c.libro ?? null,
      capitulo_dia: c.capitulo_dia ?? null,
      activo: c.activo,
    }));

  // Semana actual (lunes a domingo) para las pildoras
  const etiquetas = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const lunes = sumarDias(hoy, -((weekday + 6) % 7));
  const diasSemana = etiquetas.map((etiqueta, i) => {
    const fecha = sumarDias(lunes, i);
    return {
      fecha,
      etiqueta,
      numero: parseFechaISO(fecha).getDate(),
      esHoy: fecha === hoy,
    };
  });

  return (
    <>
      <DashboardClient
        usuarioId={user.id}
        nombre={perfil?.nombre ?? null}
        zona={zona}
        hoy={hoy}
        habitos={habitos}
        tareasHoy={tareasHoy}
        huecoLibre={huecoLibre}
        consejos={consejos}
        consejosActivados={consejosActivados}
        diasSemana={diasSemana}
        errorToggle={error === 'toggle' ? 'No pudimos guardar ese cambio. Inténtalo de nuevo.' : undefined}
      />
      <BottomNav />
    </>
  );
}
