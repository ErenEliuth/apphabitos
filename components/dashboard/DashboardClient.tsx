'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Clock, LogOut, Settings } from 'lucide-react';
import { FloatingCloud } from '@/components/cloud/FloatingCloud';
import { HabitCard } from '@/components/habits/HabitCard';
import { supabase } from '@/lib/supabaseClient';

export interface HabitoConEstado {
  id: string;
  nombre: string;
  icono: string;
  color: string;
  duracionMin: number;
  metaValor: number | null;
  metaUnidad: string | null;
  horaPreferida: string | null;
  completado: boolean;
}

export interface ConsejoDisponible {
  id: string;
  texto: string;
  categoria: string;
  disparador: string;
  fuente: 'original' | 'libro';
  libro: string | null;
  capitulo_dia: string | null;
  activo: boolean;
}

export interface TareaHoy {
  id: string;
  titulo: string;
  hora: string | null;
  completada: boolean;
}

interface DashboardClientProps {
  usuarioId: string;
  nombre: string | null;
  zona: string;
  hoy: string;
  habitos: HabitoConEstado[];
  tareasHoy: TareaHoy[];
  huecoLibre: { minutos: number; desde: string } | null;
  consejos: ConsejoDisponible[];
  diasSemana: { fecha: string; etiqueta: string; numero: number; esHoy: boolean }[];
  errorToggle?: string;
}

export default function DashboardClient({
  usuarioId,
  nombre,
  hoy,
  habitos: habitosIniciales,
  tareasHoy: tareasIniciales,
  huecoLibre,
  consejos,
  diasSemana,
  errorToggle,
}: DashboardClientProps) {
  const router = useRouter();
  // Overrides optimistas: valor local mientras el servidor aun muestra el anterior.
  // Guardan el valor base del servidor; cuando el servidor confirma (prop cambia), expiran solos.
  const [optimistas, setOptimistas] = useState<
    Record<string, { valor: boolean; base: boolean }>
  >({});
  const [montado, setMontado] = useState(false);
  const [errorLocal, setErrorLocal] = useState('');

  const habitos = habitosIniciales.map((h) => {
    const override = optimistas[h.id];
    return override && override.base === h.completado
      ? { ...h, completado: override.valor }
      : h;
  });

  const [optimistasTareas, setOptimistasTareas] = useState<
    Record<string, { valor: boolean; base: boolean }>
  >({});
  const tareasHoy = tareasIniciales.map((t) => {
    const override = optimistasTareas[t.id];
    return override && override.base === t.completada
      ? { ...t, completada: override.valor }
      : t;
  });

  useEffect(() => {
    const t = setTimeout(() => setMontado(true), 60);
    return () => clearTimeout(t);
  }, []);

  const hora = new Date().getHours();
  const saludo = hora >= 20 || hora < 6 ? 'Buenas noches' : hora >= 12 ? 'Buenas tardes' : 'Buenos días';
  const primerNombre = nombre?.trim().split(/\s+/)[0] ?? null;

  const habitosCompletados = habitos.filter((h) => h.completado).length;
  const tareasCompletadas = tareasHoy.filter((t) => t.completada).length;
  const totalHoy = habitos.length + tareasHoy.length;
  const hechosHoy = habitosCompletados + tareasCompletadas;
  const porcentaje = totalHoy > 0 ? Math.round((hechosHoy / totalHoy) * 100) : 0;
  const circunferencia = 2 * Math.PI * 52;

  // Toggle optimista: marca al instante, guarda en el servidor y reconcilia con datos frescos.
  // Si JavaScript no corre, el mismo formulario envia el POST nativo y recarga la pagina.
  async function handleToggleSubmit(e: React.FormEvent<HTMLFormElement>, habito: HabitoConEstado) {
    e.preventDefault();
    setErrorLocal('');

    const estadoPrevio = habito.completado;
    const nuevoEstado = !estadoPrevio;
    setOptimistas((prev) => ({
      ...prev,
      [habito.id]: { valor: nuevoEstado, base: estadoPrevio },
    }));

    try {
      const respuesta = await fetch('/api/habits/toggle', {
        method: 'POST',
        body: new FormData(e.currentTarget),
      });
      if (!respuesta.ok && respuesta.status !== 303) {
        throw new Error(`HTTP ${respuesta.status}`);
      }
      if (respuesta.url.includes('error=toggle')) {
        throw new Error('El servidor rechazo el cambio');
      }
      // Refresca el RSC del servidor para que el anillo y los conteos queden sincronizados
      router.refresh();
    } catch {
      setOptimistas((prev) => {
        const copia = { ...prev };
        delete copia[habito.id];
        return copia;
      });
      setErrorLocal('No pudimos guardar ese cambio. Inténtalo de nuevo.');
    }
  }

  async function handleToggleTarea(e: React.FormEvent<HTMLFormElement>, tarea: TareaHoy) {
    e.preventDefault();
    setErrorLocal('');

    const estadoPrevio = tarea.completada;
    const nuevoEstado = !estadoPrevio;
    setOptimistasTareas((prev) => ({
      ...prev,
      [tarea.id]: { valor: nuevoEstado, base: estadoPrevio },
    }));

    try {
      const respuesta = await fetch('/api/tareas/toggle', {
        method: 'POST',
        body: new FormData(e.currentTarget),
      });
      if (!respuesta.ok && respuesta.status !== 303) {
        throw new Error(`HTTP ${respuesta.status}`);
      }
      if (respuesta.url.includes('error=toggle')) {
        throw new Error('El servidor rechazo el cambio');
      }
      router.refresh();
    } catch {
      setOptimistasTareas((prev) => {
        const copia = { ...prev };
        delete copia[tarea.id];
        return copia;
      });
      setErrorLocal('No pudimos guardar ese cambio. Inténtalo de nuevo.');
    }
  }

  async function persistirConsejo(consejoId: string, util?: boolean) {
    await supabase.from('consejos_usuario').upsert(
      {
        user_id: usuarioId,
        consejo_id: consejoId,
        ultima_vez_mostrado: new Date().toISOString(),
        ...(util === undefined ? {} : { util }),
      },
      { onConflict: 'user_id,consejo_id' },
    );
  }

  return (
    <>
    <main className="min-h-screen animate-rise pb-32">
      <header className="flex items-start justify-between gap-3 pt-8">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">
            {new Date(`${hoy}T12:00:00`).toLocaleDateString('es-ES', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h1 className="mt-1 truncate text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            {saludo}
            {primerNombre ? `, ${primerNombre}` : ''}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/perfil"
            aria-label="Perfil y ajustes"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition hover:text-ink"
          >
            <Settings size={20} aria-hidden="true" />
          </Link>
          <form action="/api/auth/signout" method="post">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-muted underline transition hover:text-ink"
            >
              <LogOut size={14} aria-hidden="true" /> Salir
            </button>
          </form>
        </div>
      </header>

      {/* Semana actual */}
      <div className="mt-5 flex animate-rise justify-between [animation-delay:60ms]" aria-label="Semana actual">
        {diasSemana.map((dia) => (
          <div
            key={dia.fecha}
            className={`flex w-[42px] flex-col items-center rounded-full py-2 ${
              dia.esHoy ? 'bg-ink text-white' : 'text-ink'
            }`}
          >
            <span className={`text-[11px] font-medium ${dia.esHoy ? 'text-white/70' : 'text-muted'}`}>
              {dia.etiqueta}
            </span>
            <span className="text-[15px] font-semibold leading-tight">{dia.numero}</span>
          </div>
        ))}
      </div>

      {/* Progreso del dia */}
      <section
        className="mt-7 flex animate-rise items-center gap-5 [animation-delay:120ms]"
        aria-label={`Progreso de hoy: ${porcentaje} por ciento`}
      >
        <div className="relative h-[118px] w-[118px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#E8E9E7" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#10B981"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circunferencia}
              strokeDashoffset={montado ? circunferencia * (1 - porcentaje / 100) : circunferencia}
              className="transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[22px] font-semibold tracking-[-0.02em] text-ink">{porcentaje}%</span>
          </div>
        </div>
        <div>
          <p className="text-[13px] text-muted">Progreso de hoy</p>
          <p className="mt-1 text-[15px] text-ink">
            <span className="font-semibold">
              {hechosHoy} de {totalHoy}
            </span>{' '}
            hábitos y tareas
          </p>
          {huecoLibre && (
            <p className="mt-1 text-[13px] text-muted">
              Hueco libre de {huecoLibre.minutos} min desde las {huecoLibre.desde}
            </p>
          )}
          {porcentaje >= 100 && totalHoy > 0 && (
            <p className="mt-1 text-[13px] font-medium text-primary-dark">Día completo. Buen trabajo.</p>
          )}
        </div>
      </section>

      {(errorToggle || errorLocal) && (
        <p
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {errorToggle || errorLocal}
        </p>
      )}

      {/* Habitos de hoy */}
      <section className="mt-7 animate-rise [animation-delay:200ms]" aria-label="Hábitos de hoy">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Hoy</h2>
          <p className="text-[13px] text-muted">
            {habitos.length - habitosCompletados} por completar
          </p>
        </div>

        {habitos.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-line p-4">
            <p className="text-[15px] text-ink">Aún no hay hábitos para hoy.</p>
            <p className="mt-1 text-sm text-muted">
              Crea tu primer hábito con el botón + y aparecerá aquí cada día que toque.
            </p>
          </div>
        ) : (
          <div className="mt-2 divide-y divide-line">
            {habitos.map((habito) => (
              <form
                key={habito.id}
                action="/api/habits/toggle"
                method="post"
                onSubmit={(e) => handleToggleSubmit(e, habito)}
              >
                <input type="hidden" name="habito_id" value={habito.id} />
                <input type="hidden" name="fecha" value={hoy} />
                <input type="hidden" name="completado" value={String(habito.completado)} />
                <HabitCard
                  name={habito.nombre}
                  icon={habito.icono}
                  color={habito.color}
                  estimatedDuration={habito.duracionMin}
                  isCompleted={habito.completado}
                  submit
                />
                {(habito.metaValor !== null && habito.metaUnidad) || habito.horaPreferida ? (
                  <p className="pb-2 pl-[52px] text-[13px] text-muted">
                    {[
                      habito.metaValor !== null && habito.metaUnidad
                        ? `Meta: ${habito.metaValor} ${habito.metaUnidad}`
                        : null,
                      habito.horaPreferida ? `Desde las ${habito.horaPreferida.slice(0, 5)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </form>
            ))}
          </div>
        )}
      </section>

      {/* Tareas puntuales de hoy */}
      {tareasHoy.length > 0 && (
        <section className="mt-8 animate-rise [animation-delay:280ms]" aria-label="Tareas de hoy">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Tareas de hoy</h2>
            <p className="text-[13px] text-muted">
              {tareasCompletadas} de {tareasHoy.length}
            </p>
          </div>
          <div className="mt-2 divide-y divide-line">
            {tareasHoy.map((tarea) => (
              <form
                key={tarea.id}
                action="/api/tareas/toggle"
                method="post"
                onSubmit={(e) => handleToggleTarea(e, tarea)}
                className="flex items-center gap-3 py-1"
              >
                <input type="hidden" name="id" value={tarea.id} />
                <input type="hidden" name="completada" value={String(tarea.completada)} />
                <input type="hidden" name="redirect_to" value="/dashboard" />
                <button
                  type="submit"
                  aria-pressed={tarea.completada}
                  aria-label={`${tarea.titulo}${tarea.completada ? ', completada' : ''}`}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${
                    tarea.completada
                      ? 'animate-pop border-primary bg-primary text-white'
                      : 'border-line bg-white text-transparent hover:border-muted/50'
                  }`}
                >
                  <Check size={16} strokeWidth={3} aria-hidden="true" />
                </button>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-[15px] font-medium ${
                      tarea.completada ? 'text-muted' : 'text-ink'
                    }`}
                  >
                    {tarea.titulo}
                  </span>
                  <span className="flex items-center gap-1 text-[13px] text-muted">
                    <Clock size={12} aria-hidden="true" />
                    {tarea.hora ? tarea.hora.slice(0, 5) : 'Sin hora'}
                  </span>
                </span>
              </form>
            ))}
          </div>
        </section>
      )}

      {/* Consejo del dia, en flujo al final (no tapa la lista ni la barra) */}
      <section className="mt-8 animate-rise [animation-delay:340ms]" aria-label="Consejo para hoy">
        <FloatingCloud
          consejos={consejos.map((c) => ({
            ...c,
            libro: c.libro ?? undefined,
            capitulo_dia: c.capitulo_dia ?? undefined,
          }))}
          usuarioId={usuarioId}
          onMostrar={(id) => void persistirConsejo(id)}
          onUtil={(id) => void persistirConsejo(id, true)}
        />
      </section>

    </main>
    </>
  );
}
