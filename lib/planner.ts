/**
 * Motor de planificador de rutina
 * Calcula huecos libres y propone horarios para hábitos
 * 
 * Todas las funciones son puras (sin efectos secundarios)
 * y no dependen de variables de entorno ni estado global.
 */

/** Día de la semana: 0 = Domingo, 1 = Lunes, ..., 6 = Sábado */
type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Hora en formato decimal (0-23.99) */
type Hora = number;

/** Bloque ocupado (estudio/trabajo) */
interface BloqueOcupado {
  dia: DiaSemana;
  inicio: Hora;
  fin: Hora;
  tipo: 'estudio' | 'trabajo';
  etiqueta: string;
}

/** Configuración de horarios */
interface Horarios {
  horaDespertar: Hora;
  horaDormir: Hora;
  margenMin: number; // margen entre bloques por defecto 10 min
}

/** Información de un hueco libre */
interface Hueco {
  dia: DiaSemana;
  inicio: Hora;
  fin: Hora;
  duracionMin: number;
}

/** Datos de un hábito a programar */
interface DatosHabito {
  nombre: string;
  duracionMin: number;
  frecuencia: DiaSemana[]; // días en que se repite
  momentoPreferido: 'mañana' | 'tarde' | 'noche';
  prioridad: number; // 1-5, 5 es más alta
  /** Hora preferida en decimal (0-23.99). Si existe, manda sobre el momento. */
  horaPreferida?: number | null;
}

/** Propuesta de horario */
interface Propuesta {
  fecha: string; // YYYY-MM-DD
  horaInicio: Hora;
  horaFin: Hora;
  exito: boolean; // ¿Se aceptó o necesita moverse?
}

/**
 * Calcula los huecos libres dado un horario de sueño y bloques ocupados
 * @param horarios - hora de despertar, hora de dormir, margen opcional
 * @param bloques - bloques ocupados por día de la semana
 * @returns arreglo de huecos por día de la semana
 */
function calcularHuecos(
  horarios: Horarios,
  bloques: BloqueOcupado[]
): Hueco[] {
  const huecos: Hueco[] = [];
  const DIAS_SEMANA: DiaSemana[] = [0, 1, 2, 3, 4, 5, 6];

  const despertar = horarios.horaDespertar;
  const dormir = horarios.horaDormir;
  const margenHoras = Math.max(0, horarios.margenMin) / 60;

  if (dormir <= despertar) {
    return huecos;
  }

  // Para cada día de la semana: caminar con un cursor desde despertar hasta dormir
  for (const dia of DIAS_SEMANA) {
    const bloquesDia = bloques
      .filter((b) => b.dia === dia)
      .sort((a, b) => a.inicio - b.inicio);

    let cursor = despertar;

    for (const bloque of bloquesDia) {
      // Recortar el bloque a la ventana [despertar, dormir]
      const inicioBloque = Math.max(bloque.inicio, despertar);
      const finBloque = Math.min(bloque.fin, dormir);
      if (finBloque <= inicioBloque) {
        continue;
      }

      // Hueco antes del bloque, descontando el margen previo al bloque
      const finHueco = inicioBloque - margenHoras;
      if (finHueco > cursor) {
        huecos.push({
          dia,
          inicio: cursor,
          fin: finHueco,
          duracionMin: Math.round((finHueco - cursor) * 60),
        });
      }

      cursor = Math.max(cursor, finBloque);
    }

    // Hueco final hasta la hora de dormir (sin margen)
    if (dormir > cursor) {
      huecos.push({
        dia,
        inicio: cursor,
        fin: dormir,
        duracionMin: Math.round((dormir - cursor) * 60),
      });
    }
  }

  return huecos;
}

/**
 * Propara un horario para un hábito dado los huecos disponibles
 * @param habito - datos del hábito a programar
 * @param huecos - huecos libres calculados
 * @param diaActual - día actual (para no proponer fechas pasadas)
 * @returns propuesta o null si no cabe
 */
function proponerHorario(
  habito: DatosHabito,
  huecos: Hueco[],
  diaActual: Date
): Propuesta | null {
  // Filtrar huecos por días de frecuencia del hábito
  const huecosCompatibles = huecos.filter(h =>
    habito.frecuencia.includes(h.dia)
  );

  if (huecosCompatibles.length === 0) {
    return null;
  }

  // Ordenar una copia (no mutar el arreglo del llamador): hueco mas ajustado primero
  const ordenados = [...huecosCompatibles].sort((a, b) => a.duracionMin - b.duracionMin);

  // Buscar el primer hueco que quepa el hábito SIN invadir el bloque siguiente
  for (const hueco of ordenados) {
    const duracionHoras = habito.duracionMin / 60;
    const limiteInicio = hueco.fin - duracionHoras;
    if (limiteInicio < hueco.inicio) {
      continue;
    }

    // Hora preferida exacta si cabe; si no, el borde mas cercano del hueco.
    // Sin hora preferida, el momento del dia como cota inferior suave.
    let preferidoMin: Hora;
    if (habito.horaPreferida !== null && habito.horaPreferida !== undefined) {
      preferidoMin = habito.horaPreferida;
    } else {
      switch (habito.momentoPreferido) {
        case 'mañana':
          preferidoMin = 6;
          break;
        case 'tarde':
          preferidoMin = 13;
          break;
        case 'noche':
          preferidoMin = 19;
          break;
        default:
          preferidoMin = hueco.inicio;
      }
    }

    const horaInicio = Math.min(Math.max(hueco.inicio, preferidoMin), limiteInicio);
    const horaFin = horaInicio + duracionHoras;

    if (horaFin <= hueco.fin + 1e-9) {
      // La fecha debe ser del mismo dia de semana que el hueco elegido
      const fecha = obtenerProximaFechaParaDia(hueco.dia, diaActual);

      return {
        fecha,
        horaInicio: Math.round(horaInicio * 100) / 100,
        horaFin: Math.round(horaFin * 100) / 100,
        exito: true,
      };
    }
  }

  return null;
}

/**
 * Obtiene la próxima fecha que coincide con uno de los días de frecuencia
 * @param frecuencia - días de la semana en que ocurre el hábito
 * @param fechaActual - fecha actual
 * @returns fecha formateada YYYY-MM-DD
 */
function formatearFecha(fecha: Date): string {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function obtenerProximaFecha(
  frecuencia: DiaSemana[],
  fechaActual: Date
): string {
  if (frecuencia.length === 0) {
    const manana = new Date(fechaActual);
    manana.setDate(fechaActual.getDate() + 1);
    return formatearFecha(manana);
  }

  // Empezar desde mañana, relativo a fechaActual (no al reloj del sistema)
  const proxima = new Date(fechaActual);
  proxima.setDate(fechaActual.getDate() + 1);

  for (let i = 0; i < 30; i++) {
    const diaSemana = proxima.getDay() as DiaSemana;
    if (frecuencia.includes(diaSemana)) {
      return formatearFecha(proxima);
    }
    proxima.setDate(proxima.getDate() + 1);
  }

  return formatearFecha(proxima);
}

/**
 * Proxima fecha (desde manana) cuyo dia de semana es exactamente `dia`.
 * Se usa para que la fecha propuesta coincida con el dia del hueco elegido.
 */
function obtenerProximaFechaParaDia(dia: DiaSemana, desde: Date): string {
  const proxima = new Date(desde);
  proxima.setDate(desde.getDate() + 1);
  for (let i = 0; i < 7; i++) {
    if ((proxima.getDay() as DiaSemana) === dia) {
      return formatearFecha(proxima);
    }
    proxima.setDate(proxima.getDate() + 1);
  }
  return formatearFecha(proxima);
}

/**
 * Calcula la prioridad visual (color) basado en el nivel de prioridad
 * @param prioridad - número 1-5
 * @returns clase de color Tailwind
 */
function obtenerColorPrioridad(prioridad: number): string {
  const colores = ['gray', 'green', 'yellow', 'orange', 'red'];
  return colores[prioridad - 1] || 'gray';
}

export type {
  Hora,
  DiaSemana,
  BloqueOcupado,
  Horarios,
  Hueco,
  DatosHabito,
  Propuesta,
};

export {
  calcularHuecos,
  proponerHorario,
  obtenerProximaFecha,
  obtenerProximaFechaParaDia,
  obtenerColorPrioridad,
};
