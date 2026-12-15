import { redirect } from 'next/navigation';
import { Flame } from 'lucide-react';
import { HabitIcon } from '@/components/ui/HabitIcon';
import Link from 'next/link';
import BottomNav from '@/components/nav/BottomNav';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import {
  diasEsperados,
  hoyEnZona,
  mejorRacha,
  normalizarFrecuencia,
  porcentaje,
  rachaActual,
  sumarDias,
} from '@/lib/stats';

export default async function EstadisticasPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { periodo } = await searchParams;
  const esMes = periodo === 'mes';

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/onboarding');
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('zona_horaria')
    .eq('id', user.id)
    .maybeSingle();

  const hoy = hoyEnZona(perfil?.zona_horaria ?? 'America/Bogota');
  const desde = sumarDias(hoy, esMes ? -29 : -6);

  const [{ data: habitosRows }, { data: registrosRango }, { data: registrosTodo }, { data: tareasRango }] =
    await Promise.all([
      supabase
        .from('habitos')
        .select('id, nombre, icono, frecuencia')
        .eq('user_id', user.id)
        .eq('archivado', false)
        .order('creado_en', { ascending: true }),
      supabase
        .from('registros_habito')
        .select('habito_id, fecha, completado')
        .gte('fecha', desde)
        .lte('fecha', hoy)
        .limit(2000),
      supabase
        .from('registros_habito')
        .select('habito_id, fecha')
        .eq('completado', true)
        .limit(2000),
      supabase
        .from('tareas')
        .select('completada')
        .eq('user_id', user.id)
        .gte('fecha', desde)
        .lte('fecha', hoy),
    ]);

  // Los registros devueltos pueden incluir habitos archivados o ajenos; se filtran por los propios
  const habitos = habitosRows ?? [];
  const idsPropios = new Set(habitos.map((h) => h.id));

  const completadasPorHabito = new Map<string, Set<string>>();
  for (const r of registrosTodo ?? []) {
    if (!idsPropios.has(r.habito_id)) continue;
    if (!completadasPorHabito.has(r.habito_id)) completadasPorHabito.set(r.habito_id, new Set());
    completadasPorHabito.get(r.habito_id)?.add(r.fecha);
  }

  const filas = habitos.map((h) => {
    const frecuencia = normalizarFrecuencia(h.frecuencia);
    const esperados = diasEsperados(frecuencia, desde, hoy);
    const completados = (registrosRango ?? []).filter(
      (r) => r.habito_id === h.id && r.completado,
    ).length;
    const historial = completadasPorHabito.get(h.id) ?? new Set<string>();
    return {
      id: h.id,
      nombre: h.nombre,
      icono: h.icono ?? '📌',
      esperados,
      completados,
      porcentaje: porcentaje(completados, esperados),
      racha: rachaActual(historial, frecuencia, hoy),
      mejor: mejorRacha(historial, frecuencia, hoy),
    };
  });

  const totalEsperados = filas.reduce((acc, f) => acc + f.esperados, 0);
  const totalCompletados = filas.reduce((acc, f) => acc + f.completados, 0);
  const porcentajeGlobal = porcentaje(totalCompletados, totalEsperados);
  const mejorRachaGlobal = filas.reduce((acc, f) => Math.max(acc, f.mejor), 0);
  const tareasTotal = tareasRango?.length ?? 0;
  const tareasCompletadas = (tareasRango ?? []).filter((t) => t.completada).length;

  // Calendario ultimos 30 dias: dia con al menos un habito completado
  // Para el mes, el rango ya cubre 30 dias; para la semana se amplian los 30 dias
  const calendarioDesde = sumarDias(hoy, -29);
  const { data: registros30 } =
    esMes
      ? { data: registrosRango }
      : await supabase
          .from('registros_habito')
          .select('habito_id, fecha, completado')
          .gte('fecha', calendarioDesde)
          .lte('fecha', hoy)
          .limit(2000);
  const dias30 = new Set(
    (registros30 ?? [])
      .filter((r) => r.completado && idsPropios.has(r.habito_id))
      .map((r) => r.fecha),
  );
  const celdas29 = Array.from({ length: 30 }, (_, i) => {
    const fecha = sumarDias(calendarioDesde, i);
    return { fecha, hecho: dias30.has(fecha), esHoy: fecha === hoy };
  });

  return (
    <main className="min-h-screen animate-rise pb-32 pt-8">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">
        Estadísticas
      </h1>

      <div className="mt-5 flex animate-rise gap-2 [animation-delay:60ms]" role="tablist" aria-label="Periodo">
        <Link
          href="/estadisticas?periodo=semana"
          role="tab"
          aria-selected={!esMes}
          className={`rounded-full px-5 py-2.5 text-[15px] font-semibold transition active:scale-95 ${
            !esMes ? 'bg-ink text-white' : 'border border-line bg-white text-muted hover:text-ink'
          }`}
        >
          Semana
        </Link>
        <Link
          href="/estadisticas?periodo=mes"
          role="tab"
          aria-selected={esMes}
          className={`rounded-full px-5 py-2.5 text-[15px] font-semibold transition active:scale-95 ${
            esMes ? 'bg-ink text-white' : 'border border-line bg-white text-muted hover:text-ink'
          }`}
        >
          Mes
        </Link>
      </div>

      <section className="mt-8 animate-rise [animation-delay:120ms]" aria-label="Resumen del periodo">
        <p className="text-[13px] text-muted">{esMes ? 'Este mes' : 'Esta semana'}</p>
        <p className="mt-1 text-[52px] font-semibold leading-none tracking-[-0.03em] text-ink">
          {porcentajeGlobal} %
        </p>
        <p className="mt-2 text-[15px] text-muted">de lo planificado, completado</p>

        <div className="mt-6 grid grid-cols-3 divide-x divide-line border-y border-line py-4">
          <div className="pr-3">
            <p className="text-[20px] font-semibold text-ink">
              {totalCompletados}
              <span className="text-[15px] font-normal text-muted">/{totalEsperados}</span>
            </p>
            <p className="mt-0.5 text-[12px] leading-snug text-muted">hábitos completados</p>
          </div>
          <div className="px-3">
            <p className="text-[20px] font-semibold text-ink">
              {tareasCompletadas}
              <span className="text-[15px] font-normal text-muted">/{tareasTotal}</span>
            </p>
            <p className="mt-0.5 text-[12px] leading-snug text-muted">tareas completadas</p>
          </div>
          <div className="pl-3">
            <p className="text-[20px] font-semibold text-ink">{mejorRachaGlobal}</p>
            <p className="mt-0.5 text-[12px] leading-snug text-muted">días de mejor racha</p>
          </div>
        </div>
      </section>

      <section className="mt-8 animate-rise [animation-delay:200ms]" aria-label="Progreso por hábito">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Por hábito</h2>

        {filas.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-line p-4">
            <p className="text-[15px] text-ink">Aún no tienes hábitos registrados.</p>
            <p className="mt-1 text-sm text-muted">
              Crea tu primer hábito y marca avances en Inicio; aquí verás tu seguimiento.
            </p>
            <Link
              href="/habits#crear"
              className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-primary-dark underline"
            >
              Crear mi primer hábito
            </Link>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {filas.map((f) => (
              <li key={f.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate text-[15px] font-medium text-ink">
                    <span className="mr-2 inline-flex align-[-3px] text-muted">
                      <HabitIcon icono={f.icono} size={16} />
                    </span>
                    {f.nombre}
                  </p>
                  <p className="shrink-0 text-[13px] text-muted">
                    {f.completados} de {f.esperados}
                  </p>
                </div>
                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line"
                  role="progressbar"
                  aria-valuenow={f.porcentaje}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${f.nombre}: ${f.porcentaje} por ciento`}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
                    style={{ width: `${f.porcentaje}%` }}
                  />
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
                  {f.racha > 0 && (
                    <Flame size={13} className="text-primary" aria-hidden="true" />
                  )}
                  {f.racha > 0
                    ? `Racha de ${f.racha} ${f.racha === 1 ? 'día' : 'días'}`
                    : 'Sin racha todavía'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 animate-rise [animation-delay:280ms]" aria-label="Últimos 30 días">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Últimos 30 días</h2>
          <p className="text-[13px] text-muted">Por encender</p>
        </div>

        <div className="mt-4 grid grid-cols-6 gap-y-3" aria-hidden="true">
          {celdas29.map((celda) => (
            <span key={celda.fecha} className="flex justify-center">
              {celda.esHoy ? (
                <span className="h-3.5 w-3.5 rounded-full border-2 border-ink bg-white" />
              ) : celda.hecho ? (
                <span className="h-3.5 w-3.5 rounded-full bg-primary" />
              ) : (
                <span className="h-3.5 w-3.5 rounded-full border border-line bg-white" />
              )}
            </span>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-primary" aria-hidden="true" /> Completado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-line bg-white" aria-hidden="true" /> Por encender
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-ink bg-white" aria-hidden="true" /> Hoy
          </span>
        </div>
        <p className="mt-2 text-[13px] text-muted">
          Un día se marca completado cuando al menos un hábito de ese día quedó registrado.
        </p>
      </section>

      <BottomNav />
    </main>
  );
}
