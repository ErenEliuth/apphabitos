'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, MoveRight, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { HabitIcon } from '@/components/ui/HabitIcon';
import {
  calcularHuecos,
  proponerHorario,
  type DatosHabito,
  type DiaSemana,
} from '@/lib/planner';
import { etiquetaHora, horaDecimal, parseFechaISO } from '@/lib/stats';

export interface BloqueFila {
  id: string;
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  tipo: string;
  etiqueta: string | null;
}

export interface HabitoFila {
  id: string;
  nombre: string;
  icono: string;
  color: string;
  duracionMin: number;
  frecuencia: number[];
  momentoPreferido: string;
  prioridad: number;
  horaPreferida: string | null;
}

export interface ProgramadaFila {
  id: string;
  habitoId: string;
  habitoNombre: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: string;
}

export interface RechazadaFila {
  habitoId: string;
  fecha: string;
}

interface RoutineClientProps {
  hoy: string;
  despertar: number | null;
  dormir: number | null;
  margen: number;
  bloques: BloqueFila[];
  habitos: HabitoFila[];
  programadas: ProgramadaFila[];
  rechazadas: RechazadaFila[];
  mensajeExito?: string;
  mensajeError?: string;
}

const DIAS_NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_CORTO = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export default function RoutineClient({
  hoy,
  despertar,
  dormir,
  margen,
  bloques,
  habitos,
  programadas,
  rechazadas,
  mensajeExito,
  mensajeError,
}: RoutineClientProps) {
  const propuestas = useMemo(() => {
    if (despertar === null || dormir === null || dormir <= despertar) return [];

    const huecos = calcularHuecos(
      { horaDespertar: despertar, horaDormir: dormir, margenMin: margen },
      bloques.map((b) => ({
        dia: b.diaSemana as DiaSemana,
        inicio: horaDecimal(b.horaInicio) ?? despertar,
        fin: horaDecimal(b.horaFin) ?? dormir,
        tipo: (b.tipo === 'trabajo' ? 'trabajo' : 'estudio') as 'estudio' | 'trabajo',
        etiqueta: b.etiqueta ?? '',
      })),
    );

    const base = parseFechaISO(hoy);
    const clavesProgramadas = new Set(
      programadas.map(
        (p) => `${p.habitoId}|${p.fecha}|${(horaDecimal(p.horaInicio) ?? -1).toFixed(2)}`,
      ),
    );

    const clavesRechazadas = new Set(rechazadas.map((r) => `${r.habitoId}|${r.fecha}`));

    return habitos.flatMap((habito) => {
      const datos: DatosHabito = {
        nombre: habito.nombre,
        duracionMin: habito.duracionMin,
        frecuencia: habito.frecuencia as DiaSemana[],
        momentoPreferido:
          habito.momentoPreferido === 'tarde' || habito.momentoPreferido === 'noche'
            ? habito.momentoPreferido
            : 'mañana',
        prioridad: habito.prioridad,
        horaPreferida: horaDecimal(habito.horaPreferida),
      };
      const propuesta = proponerHorario(datos, huecos, base);
      if (!propuesta) return [];
      const clave = `${habito.id}|${propuesta.fecha}|${propuesta.horaInicio.toFixed(2)}`;
      if (clavesProgramadas.has(clave)) return [];
      if (clavesRechazadas.has(`${habito.id}|${propuesta.fecha}`)) return [];
      return [{ habito, propuesta }];
    });
  }, [bloques, habitos, despertar, dormir, margen, hoy, programadas, rechazadas]);

  const [diaSeleccionado, setDiaSeleccionado] = useState(
    parseFechaISO(hoy).getDay() as DiaSemana,
  );

  const inputSelectClasses =
    'block h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25';

  const programadasDia = programadas.filter(
    (p) => parseFechaISO(p.fecha).getDay() === diaSeleccionado,
  );

  const nombreDia = DIAS_NOMBRES[diaSeleccionado];
  const esHoy = diaSeleccionado === parseFechaISO(hoy).getDay();

  // Copia visual del mensaje dentro de cada seccion (oculta para lectores de
  // pantalla): al redirigir a #bloques/#propuestas el aviso queda visible junto
  // a la accion, no solo arriba de la pagina.
  const feedbackEnSeccion = (mensaje?: string, esError?: boolean) =>
    mensaje ? (
      <p
        aria-hidden="true"
        className={`mb-3 rounded-xl border px-3 py-2 text-sm ${
          esError
            ? 'border-red-200 bg-red-50 text-red-700'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        {mensaje}
      </p>
    ) : null;

  return (
    <div>
      {mensajeExito && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          {mensajeExito}
        </p>
      )}
      {mensajeError && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {mensajeError}
        </p>
      )}

      <header className="mt-6 mb-2">
        <h1 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Rutina
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          {nombreDia}{esHoy ? ' — hoy' : ''}. Tus hábitos en los huecos que sí tienes libres.
        </p>
      </header>

      {/* Semana: navegacion de dias (el calendario como elemento central) */}
      <section aria-label="Semana" className="mt-6 mb-6">
        <div className="flex justify-center gap-1 px-2 overflow-x-auto scrollbar-hide">
          {DIAS_CORTO.map((corto, i) => {
            const esSeleccionado = i === diaSeleccionado;
            const fechaDia = sumarDias(parseFechaISO(hoy), i - parseFechaISO(hoy).getDay());
            return (
              <button
                key={corto}
                type="button"
                onClick={() => setDiaSeleccionado(i as DiaSemana)}
                aria-pressed={esSeleccionado}
                className={`flex flex-col items-center justify-center min-w-[56px] rounded-xl border px-3 py-2 text-[13px] transition ${
                  esSeleccionado
                    ? 'border-primary bg-accent/40 text-primary-dark font-semibold shadow-sm'
                    : 'border-line text-muted hover:border-muted hover:bg-white'
                }`}
              >
                <span className="text-[11px] font-medium uppercase tracking-wider">
                  {corto}
                </span>
                <span
                  className={`mt-0.5 text-[15px] font-semibold ${
                    esSeleccionado ? 'text-primary-dark' : 'text-ink'
                  }`}
                >
                  {fechaDia.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bloques ocupados del dia seleccionado */}
      <section id="bloques" className="mb-8 scroll-mt-12" aria-label="Bloques ocupados">
        {feedbackEnSeccion(mensajeError, true)}
        {feedbackEnSeccion(mensajeExito)}
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
            Bloques de {nombreDia}
          </h2>
          <Link
            href="/perfil"
            className="shrink-0 text-[13px] font-medium text-muted underline"
            aria-label="Ajustar horarios de sueño y despierto"
          >
            Horarios de sueño
          </Link>
        </div>

        {bloques.length === 0 ? (
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-[15px] text-ink">
              Sin bloques el {nombreDia.toLowerCase()}: todo tu día está libre para hábitos.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {bloques.map((bloque) => (
              <li key={bloque.id} className="rounded-xl border border-line bg-white p-4 flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-accent/40 text-primary-dark"
                >
                  {bloque.tipo === 'trabajo' ? '💼' : '📚'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-ink">
                    {bloque.etiqueta || (bloque.tipo === 'trabajo' ? 'Trabajo' : 'Estudio')}
                  </span>
                  <span className="block text-[13px] text-muted">
                    {bloque.horaInicio.slice(0, 5)}–{bloque.horaFin.slice(0, 5)}
                  </span>
                </span>
                <form action="/api/routine/bloques/delete" method="post">
                  <input type="hidden" name="id" value={bloque.id} />
                  <button
                    type="submit"
                    aria-label={`Quitar bloque ${bloque.etiqueta ?? ''}`}
                    className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-medium text-muted underline transition hover:text-ink"
                  >
                    <Trash2 size={14} aria-hidden="true" /> Quitar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}

        <form
          action="/api/routine/bloques"
          method="post"
          className="mt-6 rounded-xl border border-line bg-white p-5 space-y-3"
        >
          <h3 className="text-[14px] font-semibold text-ink">Agregar bloque</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="dia_semana" className="text-[13px] font-medium text-muted">
                Día
              </label>
              <select
                id="dia_semana"
                name="dia_semana"
                defaultValue={diaSeleccionado}
                className={inputSelectClasses}
              >
                {DIAS_NOMBRES.map((nombre, i) => (
                  <option key={nombre} value={i}>
                    {nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tipo" className="text-[13px] font-medium text-muted">
                Tipo
              </label>
              <select id="tipo" name="tipo" defaultValue="estudio" className={inputSelectClasses}>
                <option value="estudio">Estudio</option>
                <option value="trabajo">Trabajo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input id="hora_inicio" name="hora_inicio" label="Desde" type="time" required />
            <Input id="hora_fin" name="hora_fin" label="Hasta" type="time" required />
          </div>

          <Input
            id="etiqueta"
            name="etiqueta"
            label="Etiqueta (opcional)"
            placeholder="Ej: Universidad"
            maxLength={80}
          />

          <Button variant="primary" size="sm" type="submit" className="gap-1.5">
            <Plus size={15} aria-hidden="true" /> Agregar bloque
          </Button>
        </form>
      </section>

      {/* Propuestas de rutina para el dia seleccionado */}
      <section id="propuestas" className="mb-8 scroll-mt-12" aria-label="Propuestas de rutina">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink mb-3">
          Propuestas para el {nombreDia.toLowerCase()}
        </h2>

        {propuestas.length === 0 ? (
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-[15px] text-ink">
              {habitos.length === 0
                ? 'Crea un hábito primero y aquí verás dónde ubicarlo según tus huecos libres.'
                : 'No hay propuestas para este día. Prueba otro día o ajusta tus bloques.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {propuestas
              .filter(
                ({ propuesta }) =>
                  parseFechaISO(propuesta.fecha).getDay() === diaSeleccionado,
              )
              .map(({ habito, propuesta }) => {
                return (
                  <div
                    key={habito.id}
                    className="rounded-xl border border-line bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-accent/40 text-primary-dark"
                      >
                        <HabitIcon icono={habito.icono} size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium text-ink">
                          {habito.nombre}
                        </span>
                        <span className="block text-[13px] text-muted">
                          {etiquetaHora(propuesta.horaInicio)}–{etiquetaHora(
                            propuesta.horaFin,
                          )} · {habito.duracionMin} min
                        </span>
                      </span>
                    </div>

                    <div className="mt-4 space-y-2">
                      <form
                        action="/api/routine/programar"
                        method="post"
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="habito_id" value={habito.id} />
                        <input type="hidden" name="fecha" value={propuesta.fecha} />
                        <input type="hidden" name="hora_inicio" value={String(propuesta.horaInicio)} />
                        <input
                          type="time"
                          name="hora_nueva"
                          aria-label={`Nueva hora para ${habito.nombre}`}
                          defaultValue={etiquetaHora(propuesta.horaInicio)}
                          required
                          className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                        />
                        <Button variant="secondary" size="sm" type="submit" className="shrink-0 gap-1.5">
                          <MoveRight size={15} aria-hidden="true" /> Mover
                        </Button>
                      </form>

                      <div className="grid grid-cols-2 gap-2">
                        <form action="/api/routine/programar" method="post">
                          <input type="hidden" name="habito_id" value={habito.id} />
                          <input type="hidden" name="fecha" value={propuesta.fecha} />
                          <input type="hidden" name="hora_inicio" value={String(propuesta.horaInicio)} />
                          <input type="hidden" name="accion" value="aceptar" />
                          <Button variant="primary" size="sm" type="submit" className="w-full gap-1.5">
                            <Check size={15} aria-hidden="true" /> Aceptar
                          </Button>
                        </form>

                        <form action="/api/routine/programar" method="post">
                          <input type="hidden" name="habito_id" value={habito.id} />
                          <input type="hidden" name="fecha" value={propuesta.fecha} />
                          <input type="hidden" name="hora_inicio" value={String(propuesta.horaInicio)} />
                          <input type="hidden" name="accion" value="rechazar" />
                          <Button variant="secondary" size="sm" type="submit" className="w-full gap-1.5">
                            <X size={15} aria-hidden="true" /> Rechazar
                          </Button>
                        </form>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>

      {/* Programadas del dia seleccionado */}
      <section id="programadas" className="scroll-mt-12" aria-label="Rutina programada">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink mb-3">
          Programado el {nombreDia.toLowerCase()}
        </h2>
        {programadasDia.length === 0 ? (
          <p className="text-[15px] text-muted">
            Aún no hay sesiones programadas para este día.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {programadasDia.map((p) => (
              <li key={p.id} className="rounded-xl border border-line bg-white p-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block truncate text-[15px] font-medium text-ink">
                    {p.habitoNombre}
                  </span>
                  <span className="block text-[13px] text-muted">
                    {p.horaInicio.slice(0, 5)}–{p.horaFin.slice(0, 5)}
                  </span>
                </span>
                <form action="/api/routine/reprogramar" method="post" className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={p.id} />
                  <input
                    type="time"
                    name="hora_nueva"
                    aria-label={`Nueva hora para ${p.habitoNombre} el ${p.fecha}`}
                    defaultValue={p.horaInicio.slice(0, 5)}
                    required
                    className="h-10 w-[104px] rounded-lg border border-line bg-white px-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <Button variant="secondary" size="sm" type="submit" className="shrink-0 gap-1.5">
                    <MoveRight size={15} aria-hidden="true" /> Mover
                  </Button>
                </form>
                <form action="/api/routine/cancelar" method="post">
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    type="submit"
                    className="min-h-[44px] shrink-0 text-[13px] font-medium text-muted underline transition hover:text-ink"
                  >
                    Cancelar
                  </button>
                </form>
                <form action="/api/routine/eliminar" method="post">
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    type="submit"
                    className="min-h-[44px] shrink-0 text-[13px] font-medium text-red-600 underline transition hover:text-red-800"
                  >
                    Eliminar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function sumarDias(fecha: string | Date, dias: number): Date {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}
