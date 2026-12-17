import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Archive, Check, Trash2 } from 'lucide-react';
import BottomNav from '@/components/nav/BottomNav';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { HabitIcon, ICONOS_HABITO } from '@/components/ui/HabitIcon';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { hoyEnZona, normalizarFrecuencia } from '@/lib/stats';

const ICONOS_FRECUENTES = ['target', 'dumbbell', 'book-open', 'footprints', 'droplets', 'sun', 'moon', 'trophy'];
const DIAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const DIAS_NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const MENSAJES_ERROR: Record<string, string> = {
  validacion: 'Revisa los datos e inténtalo de nuevo.',
  meta: 'La meta lleva valor y unidad (por ejemplo 5000 y pasos), o déjala vacía.',
  sesion: 'Tu sesión expiró. Inicia sesión de nuevo.',
  guardar: 'No pudimos guardar. Inténtalo de nuevo.',
};

function etiquetaFrecuencia(frecuencia: number[]): string {
  if (frecuencia.length === 0) return 'Todos los días';
  return frecuencia
    .slice()
    .sort((a, b) => a - b)
    .map((d) => DIAS[d])
    .join(' · ');
}

export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; creado?: string; error?: string }>;
}) {
  const { tipo, creado, error } = await searchParams;
  const esTarea = tipo === 'tarea';

  const supabase = await createServerSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    redirect('/onboarding');
  }

  const [{ data: perfil }, { data: habitosRows }, { data: tareasRows }] = await Promise.all([
    supabase.from('perfiles').select('zona_horaria').eq('id', user.id).maybeSingle(),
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
      .order('fecha', { ascending: true })
      .order('hora', { ascending: true, nullsFirst: true })
      .limit(50),
  ]);

  const hoy = hoyEnZona(perfil?.zona_horaria ?? 'America/Bogota');

  const habitos = (habitosRows ?? []).map((h) => ({
    id: h.id as string,
    nombre: h.nombre as string,
    icono: (h.icono as string | null) ?? '📌',
    color: (h.color as string | null) ?? '#10B981',
    duracionMin: (h.duracion_min as number | null) ?? 30,
    metaValor: h.meta_valor === null || h.meta_valor === undefined ? null : Number(h.meta_valor),
    metaUnidad: (h.meta_unidad as string | null) ?? null,
    frecuencia: normalizarFrecuencia(h.frecuencia),
    momentoPreferido: (h.momento_preferido as string | null) ?? 'mañana',
    horaPreferida: (h.hora_preferida as string | null) ?? null,
  }));

  const tareas = (tareasRows ?? []).map((t) => ({
    id: t.id as string,
    titulo: t.titulo as string,
    fecha: t.fecha as string,
    hora: (t.hora as string | null) ?? null,
    completada: Boolean(t.completada),
  }));

  const tabClasses = (activo: boolean) =>
    `flex-1 rounded-full px-4 py-2.5 text-center text-[15px] font-semibold transition active:scale-95 ${
      activo
        ? 'bg-ink text-white'
        : 'text-muted hover:text-ink'
    }`;

  return (
    <>
      <main className="min-h-screen animate-rise pb-32 pt-8">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">Hábitos</h1>
        <p className="mb-6 mt-1 text-[15px] text-muted">Lo recurrente y lo puntual, en un solo lugar.</p>

        {/* Tipo: habito recurrente o tarea puntual */}
        <div className="flex animate-rise gap-1 rounded-full border border-line bg-white p-1 [animation-delay:40ms]" role="tablist" aria-label="Tipo de elemento">
          <Link href="/habits#crear" role="tab" aria-selected={!esTarea} className={tabClasses(!esTarea)}>
            Hábito
          </Link>
          <Link href="/habits?tipo=tarea#crear" role="tab" aria-selected={esTarea} className={tabClasses(esTarea)}>
            Tarea
          </Link>
        </div>

        <section
          id="crear"
          className="card mt-5 scroll-mt-6 animate-rise space-y-3 [animation-delay:80ms]"
          aria-label={esTarea ? 'Crear nueva tarea' : 'Crear nuevo hábito'}
        >
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
            {esTarea ? 'Nueva tarea' : 'Nuevo hábito'}
          </h2>
          <p className="text-[13px] leading-snug text-muted">
            {esTarea
              ? 'Algo puntual, un día concreto. La hora es opcional.'
              : 'Algo que se repite. Elige días y, si quieres, una hora preferida.'}
          </p>

          {creado && (
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              role="status"
            >
              {esTarea ? 'Tarea creada. La verás en Inicio el día que toque.' : 'Hábito creado. Ya aparece en tu lista y en Inicio los días elegidos.'}
            </p>
          )}
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {MENSAJES_ERROR[error] ?? MENSAJES_ERROR.guardar}
            </p>
          )}

          {esTarea ? (
            <form action="/api/tareas/create" method="post" className="space-y-3">
              <Input
                id="titulo"
                name="titulo"
                label="¿Qué tienes que hacer?"
                placeholder="Ej: Escribirle a Ana"
                required
                maxLength={200}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input id="fecha" name="fecha" label="Día" type="date" required defaultValue={hoy} />
                <Input id="hora" name="hora" label="Hora (opcional)" type="time" />
              </div>
              <Button variant="primary" size="lg" type="submit" className="w-full">
                Crear tarea
              </Button>
            </form>
          ) : (
            <form action="/api/habits/create" method="post" className="space-y-3">
              <Input
                id="nombre"
                name="nombre"
                label="Nombre del hábito"
                placeholder="Ej: Ir al gimnasio"
                required
                maxLength={120}
              />

              <div className="flex items-start justify-between gap-3">
                <fieldset>
                  <legend className="text-[13px] font-medium text-muted">Ícono</legend>
                  <div className="mt-1.5 grid w-[204px] grid-cols-4 gap-2">
                    {Object.entries(ICONOS_HABITO)
                      .filter(([clave]) => ICONOS_FRECUENTES.includes(clave))
                      .map(([clave, Icon]) => (
                      <label key={clave} className="cursor-pointer">
                        <input
                          type="radio"
                          name="icono"
                          value={clave}
                          defaultChecked={clave === 'target'}
                          className="peer sr-only"
                        />
                        <span
                          title={clave}
                          aria-hidden="true"
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-muted transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
                        >
                          <Icon size={20} strokeWidth={1.8} />
                        </span>
                        <span className="sr-only">Usar icono {clave}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="shrink-0 space-y-1.5">
                  <label htmlFor="color" className="text-[13px] font-medium text-muted">
                    Color
                  </label>
                  <input
                    id="color"
                    name="color"
                    type="color"
                    defaultValue="#10B981"
                    className="h-12 w-14 cursor-pointer rounded-xl border border-line bg-white p-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="duracion"
                  name="duracion"
                  label="Duración (minutos)"
                  type="number"
                  min={1}
                  max={1440}
                  required
                  defaultValue={30}
                />
                <Input
                  id="hora_preferida"
                  name="hora_preferida"
                  label="Hora preferida (opcional)"
                  type="time"
                />
              </div>

              <fieldset>
                <legend className="text-[13px] font-medium text-muted">Días de la semana</legend>
                <div className="mt-1.5 flex justify-between">
                  {DIAS.map((etiqueta, dia) => (
                    <label key={dia} className="cursor-pointer">
                      <input
                        type="checkbox"
                        name="frecuencia"
                        value={dia}
                        defaultChecked
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-sm font-semibold text-muted transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
                      >
                        {etiqueta}
                      </span>
                      <span className="sr-only">Día {DIAS_NOMBRES[dia]}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-1 text-[12px] text-muted">Si quitas todos los días, se entiende diario.</p>
              </fieldset>

              <details className="rounded-xl border border-line bg-white">
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-3 text-[14px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  Agregar meta (opcional)
                  <span aria-hidden="true" className="text-lg leading-none text-muted">+</span>
                </summary>
                <div className="grid grid-cols-2 gap-3 px-3 pb-3">
                  <Input
                    id="meta_valor"
                    name="meta_valor"
                    label="Valor de la meta"
                    type="number"
                    min={0}
                    step="any"
                    placeholder="Ej: 5000"
                  />
                  <Input
                    id="meta_unidad"
                    name="meta_unidad"
                    label="Unidad"
                    placeholder="Ej: pasos"
                    maxLength={30}
                  />
                </div>
              </details>

              <Button variant="primary" size="lg" type="submit" className="w-full">
                Crear hábito
              </Button>
            </form>
          )}
        </section>

        <section className="mt-8 animate-rise [animation-delay:160ms]" aria-label="Tus hábitos">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Tus hábitos</h2>
          {habitos.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              Todavía no tienes hábitos. Crea el primero arriba y aparecerá en tu Inicio los días que elijas.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {habitos.map((habito) => (
                <li key={habito.id} className="flex items-center gap-3 py-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
                    style={{ backgroundColor: `${habito.color}1A` }}
                  >
                    <HabitIcon icono={habito.icono} size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-ink">{habito.nombre}</span>
                    <span className="block text-[13px] text-muted">
                      {habito.duracionMin} min · {etiquetaFrecuencia(habito.frecuencia)}
                      {habito.horaPreferida ? ` · ${habito.horaPreferida.slice(0, 5)}` : ''}
                      {habito.metaValor !== null && habito.metaUnidad
                        ? ` · meta ${habito.metaValor} ${habito.metaUnidad}`
                        : ''}
                    </span>
                  </span>
                  <form action="/api/habits/archive" method="post">
                    <input type="hidden" name="id" value={habito.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-[13px] font-medium text-muted underline transition hover:text-ink"
                    >
                      <Archive size={14} aria-hidden="true" /> Archivar
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="tareas" className="mt-8 scroll-mt-6 animate-rise [animation-delay:220ms]" aria-label="Tus tareas">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Tus tareas</h2>
          {tareas.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              Sin tareas por ahora. Cuando crees una puntual, aparecerá aquí y en tu Inicio el día que toque.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {tareas.map((tarea) => (
                <li key={tarea.id} className="flex items-center gap-3 py-3">
                  <form action="/api/tareas/toggle" method="post">
                    <input type="hidden" name="id" value={tarea.id} />
                    <input type="hidden" name="completada" value={String(tarea.completada)} />
                    <input type="hidden" name="redirect_to" value="/habits" />
                    <button
                      type="submit"
                      aria-pressed={tarea.completada}
                      aria-label={`${tarea.titulo}${tarea.completada ? ', completada' : ''}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-95 ${
                        tarea.completada
                          ? 'animate-pop border-primary bg-primary text-white'
                          : 'border-line bg-white text-transparent hover:border-muted/50'
                      }`}
                    >
                      <Check size={16} strokeWidth={3} aria-hidden="true" />
                    </button>
                  </form>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-[15px] font-medium ${
                        tarea.completada ? 'text-muted' : 'text-ink'
                      }`}
                    >
                      {tarea.titulo}
                    </span>
                    <span className="block text-[13px] text-muted">
                      {tarea.fecha}
                      {tarea.hora ? ` · ${tarea.hora.slice(0, 5)}` : ' · Sin hora'}
                    </span>
                  </span>
                  <form action="/api/tareas/delete" method="post">
                    <input type="hidden" name="id" value={tarea.id} />
                    <button
                      type="submit"
                      aria-label={`Borrar tarea ${tarea.titulo}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center text-muted transition hover:text-ink"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <BottomNav />
    </>
  );
}
