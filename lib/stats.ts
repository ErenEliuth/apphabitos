/**
 * Helpers puros de estadisticas (sin dependencias de red ni de fecha del sistema
 * salvo las fechas ISO que recibe como parametro).
 * Formato de fecha: "YYYY-MM-DD" (dia calendario en la zona del usuario).
 */

export function parseFechaISO(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function formatoISO(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sumarDias(fechaISO: string, dias: number): string {
  const f = parseFechaISO(fechaISO);
  f.setDate(f.getDate() + dias);
  return formatoISO(f);
}

/** Hoy (YYYY-MM-DD) en la zona horaria indicada; si falla, usa UTC. */
export function hoyEnZona(zona?: string | null): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: zona || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/** Normaliza la frecuencia JSONB ([0..6]) a un arreglo valido de dias. */
export function normalizarFrecuencia(valor: unknown): number[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map((v) => Number(v))
    .filter((v) => Number.isInteger(v) && v >= 0 && v <= 6);
}

/** Un dia es esperado si la frecuencia lo incluye; frecuencia vacia = diario. */
export function esDiaEsperado(fechaISO: string, frecuencia: number[]): boolean {
  if (frecuencia.length === 0) return true;
  return frecuencia.includes(parseFechaISO(fechaISO).getDay());
}

/** Cantidad de dias esperados en el rango inclusivo [desde, hasta]. */
export function diasEsperados(frecuencia: number[], desde: string, hasta: string): number {
  let total = 0;
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    if (esDiaEsperado(f, frecuencia)) total += 1;
  }
  return total;
}

export function porcentaje(completados: number, esperados: number): number {
  if (esperados <= 0) return 0;
  return Math.min(100, Math.round((completados / esperados) * 100));
}

/**
 * Racha actual: dias esperados consecutivos completados hacia atras desde hoy.
 * Si hoy es esperado y aun no se completa, la racha no se rompe hoy: cuenta desde ayer.
 */
export function rachaActual(
  completadas: Set<string>,
  frecuencia: number[],
  hoy: string,
): number {
  let racha = 0;
  let fecha = hoy;

  if (esDiaEsperado(fecha, frecuencia) && !completadas.has(fecha)) {
    fecha = sumarDias(fecha, -1);
  }

  // Tope de seguridad para no caminar infinito
  for (let i = 0; i < 3660; i += 1) {
    if (esDiaEsperado(fecha, frecuencia)) {
      if (!completadas.has(fecha)) break;
      racha += 1;
    }
    fecha = sumarDias(fecha, -1);
  }
  return racha;
}

/** Mejor racha historica contando solo dias esperados completados seguidos. */
export function mejorRacha(
  completadas: Set<string>,
  frecuencia: number[],
  hoy: string,
): number {
  if (completadas.size === 0) return 0;
  const ordenadas = [...completadas].sort();
  let fecha = ordenadas[0] ?? hoy;
  let mejor = 0;
  let actual = 0;

  for (let i = 0; i < 3660 && fecha <= hoy; i += 1) {
    if (esDiaEsperado(fecha, frecuencia)) {
      if (completadas.has(fecha)) {
        actual += 1;
        mejor = Math.max(mejor, actual);
      } else {
        actual = 0;
      }
    }
    fecha = sumarDias(fecha, 1);
  }
  return mejor;
}

export function horaDecimal(hora: string | null | undefined): number | null {
  if (!hora) return null;
  const [h, m] = hora.split(':').map(Number);
  if (!Number.isFinite(h)) return null;
  return (h ?? 0) + (m ?? 0) / 60;
}

export function etiquetaHora(decimal: number): string {
  const h = Math.floor(decimal);
  const m = Math.round((decimal - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
