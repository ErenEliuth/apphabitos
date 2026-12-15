import { redirect } from 'next/navigation';
import { Archive } from 'lucide-react';
import BottomNav from '@/components/nav/BottomNav';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { HabitIcon, ICONOS_HABITO } from '@/components/ui/HabitIcon';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { normalizarFrecuencia } from '@/lib/stats';

const DIAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const DIAS_NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const MENSAJES_ERROR: Record<string, string> = {
  validacion: 'Revisa los datos: nombre, duración (1 a 1440 min) y hora válida si la pusiste.',
  meta: 'La meta lleva valor y unidad (por ejemplo 5000 y pasos), o déjala vacía.',
  sesion: 'Tu sesión expiró. Inicia sesión de nuevo.',
  guardar: 'No pudimos guardar el hábito. Inténtalo de nuevo.',
};

function etiquetaFrecuencia(frecuencia: number[]): string {
  if (frecuencia.length === 0) return 'Todos los días';
  return frecuencia
    .slice()
    .sort((a, b) => a - b)
    .map((d) => DIAS[d])
    .join(' · ');
}

const inputSelectClasses =
  'block h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25';

export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ creado?: string; error?: string }>;
}) {
  const { creado, error } = await searchParams;
  const supabase = await createServerSupabaseClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    redirect('/onboarding');
  }

  const { data: rows } = await supabase
    .from('habitos')
    .select('*')
    .eq('user_id', user.id)
    .eq('archivado', false)
    .order('creado_en', { ascending: true });

  const habitos = (rows ?? []).map((h) => ({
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

  return (
    <>
    <main className="min-h-screen animate-rise pb-32 pt-8">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">Hábitos</h1>
      <p className="mb-6 mt-1 text-[15px] text-muted">Los que sigues cada semana, en un solo lugar.</p>

      <section
        id="crear"
        className="card scroll-mt-6 animate-rise space-y-3 [animation-delay:80ms]"
        aria-label="Crear nuevo hábito"
      >
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Crear nuevo hábito</h2>

        <form action="/api/habits/create" method="post" className="space-y-3">
          <Input
            id="nombre"
            name="nombre"
            label="Nombre del hábito"
            placeholder="Ej: Ejercicio"
            required
            maxLength={120}
          />

          <div className="flex items-start justify-between gap-3">
            <fieldset>
              <legend className="text-[13px] font-medium text-muted">Ícono</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {Object.entries(ICONOS_HABITO).map(([clave, Icon]) => (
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
            <div className="space-y-1.5">
              <label htmlFor="momento" className="text-[13px] font-medium text-muted">
                Momento preferido
              </label>
              <select id="momento" name="momento" defaultValue="mañana" className={inputSelectClasses}>
                <option value="mañana">Mañana</option>
                <option value="tarde">Tarde</option>
                <option value="noche">Noche</option>
              </select>
            </div>
          </div>

          <Input id="hora_preferida" name="hora_preferida" label="Hora preferida (opcional)" type="time" />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="meta_valor"
              name="meta_valor"
              label="Meta (opcional)"
              type="number"
              min={0}
              step="any"
              placeholder="Ej: 5000"
            />
            <Input
              id="meta_unidad"
              name="meta_unidad"
              label="Unidad de la meta"
              placeholder="Ej: pasos"
              maxLength={30}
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

          <div className="space-y-1.5">
            <label htmlFor="prioridad" className="text-[13px] font-medium text-muted">
              Prioridad
            </label>
            <select id="prioridad" name="prioridad" defaultValue="3" className={inputSelectClasses}>
              <option value="1">1 · Baja</option>
              <option value="2">2</option>
              <option value="3">3 · Media</option>
              <option value="4">4</option>
              <option value="5">5 · Alta</option>
            </select>
          </div>

          {creado && (
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              role="status"
            >
              Hábito creado. Ya aparece en tu lista y en Inicio los días elegidos.
            </p>
          )}
          {error && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              role="alert"
            >
              {MENSAJES_ERROR[error] ?? MENSAJES_ERROR.guardar}
            </p>
          )}

          <Button variant="primary" size="lg" type="submit" className="w-full">
            Agregar hábito
          </Button>
        </form>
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
                    {habito.duracionMin} min · {etiquetaFrecuencia(habito.frecuencia)} ·{' '}
                    {habito.momentoPreferido}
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

    </main>
      <BottomNav />
    </>
  );
}
