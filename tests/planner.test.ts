import { describe, expect, it } from 'vitest';
import {
  calcularHuecos,
  obtenerProximaFecha,
  obtenerProximaFechaParaDia,
  proponerHorario,
  type DatosHabito,
  type Hueco,
} from '../lib/planner';

// 2026-01-05 es lunes
const lunes = new Date(2026, 0, 5);

const habitoBase: DatosHabito = {
  nombre: 'Leer',
  duracionMin: 60,
  frecuencia: [1],
  momentoPreferido: 'mañana',
  prioridad: 3,
};

describe('calcularHuecos', () => {
  it('resta el bloque ocupado y aplica el margen entre bloques', () => {
    const huecos = calcularHuecos(
      { horaDespertar: 7, horaDormir: 23, margenMin: 10 },
      [{ dia: 1, inicio: 9, fin: 17, tipo: 'estudio', etiqueta: 'Estudio' }],
    );
    const delLunes = huecos.filter((h) => h.dia === 1);
    expect(delLunes).toHaveLength(2);
    expect(delLunes[0]).toMatchObject({ inicio: 7, duracionMin: 110 });
    expect(delLunes[1]).toMatchObject({ inicio: 17, fin: 23, duracionMin: 360 });
  });

  it('sin bloques ocupados devuelve un solo hueco hasta la hora de dormir', () => {
    const huecos = calcularHuecos({ horaDespertar: 7, horaDormir: 23, margenMin: 10 }, []);
    const delMartes = huecos.filter((h) => h.dia === 2);
    expect(delMartes).toEqual([{ dia: 2, inicio: 7, fin: 23, duracionMin: 960 }]);
  });
});

describe('proponerHorario', () => {
  it('nunca propone fuera del hueco aunque el momento preferido empuje el inicio', () => {
    // Regresion: hueco 12:00-13:00, habito de tarde de 60 min. Antes proponia 13:00-14:00 (sobre el bloque siguiente).
    const huecos: Hueco[] = [{ dia: 1, inicio: 12, fin: 13, duracionMin: 60 }];
    const propuesta = proponerHorario(
      { ...habitoBase, momentoPreferido: 'tarde' },
      huecos,
      lunes,
    );
    expect(propuesta).not.toBeNull();
    expect(propuesta!.horaInicio).toBeGreaterThanOrEqual(12);
    expect(propuesta!.horaFin).toBeLessThanOrEqual(13);
  });

  it('devuelve null cuando ningun hueco alcanza la duracion', () => {
    const huecos: Hueco[] = [{ dia: 1, inicio: 12, fin: 12.5, duracionMin: 30 }];
    expect(proponerHorario(habitoBase, huecos, lunes)).toBeNull();
  });

  it('la fecha propuesta cae en el mismo dia de semana que el hueco elegido', () => {
    // Regresion: frecuencia Lun/Mie, hueco solo el miercoles; la fecha debe ser miercoles.
    const huecos: Hueco[] = [{ dia: 3, inicio: 8, fin: 10, duracionMin: 120 }];
    const propuesta = proponerHorario(
      { ...habitoBase, frecuencia: [1, 3] },
      huecos,
      lunes,
    );
    expect(propuesta).not.toBeNull();
    const [y, m, d] = propuesta!.fecha.split('-').map(Number);
    expect(new Date(y!, m! - 1, d!).getDay()).toBe(3);
  });

  it('acota el inicio al hueco cuando el momento preferido no cabe', () => {
    const huecos: Hueco[] = [{ dia: 1, inicio: 5, fin: 6, duracionMin: 60 }];
    const propuesta = proponerHorario(habitoBase, huecos, lunes);
    expect(propuesta).toMatchObject({ horaInicio: 5, horaFin: 6 });
  });

  it('respeta la hora preferida cuando cabe en el hueco', () => {
    const huecos: Hueco[] = [{ dia: 1, inicio: 6, fin: 12, duracionMin: 360 }];
    const propuesta = proponerHorario({ ...habitoBase, horaPreferida: 8 }, huecos, lunes);
    expect(propuesta).toMatchObject({ horaInicio: 8, horaFin: 9 });
  });

  it('con hora preferida fuera del hueco, propone el borde mas cercano dentro del hueco', () => {
    const huecos: Hueco[] = [{ dia: 1, inicio: 18, fin: 20, duracionMin: 120 }];
    const propuesta = proponerHorario({ ...habitoBase, horaPreferida: 8 }, huecos, lunes);
    expect(propuesta).toMatchObject({ horaInicio: 18, horaFin: 19 });
    expect(propuesta!.horaFin).toBeLessThanOrEqual(20);
  });

  it('no muta el arreglo de huecos recibido', () => {
    const huecos: Hueco[] = [
      { dia: 1, inicio: 18, fin: 20, duracionMin: 120 },
      { dia: 1, inicio: 8, fin: 9, duracionMin: 60 },
    ];
    const copia = [...huecos];
    proponerHorario(habitoBase, huecos, lunes);
    expect(huecos).toEqual(copia);
  });
});

describe('obtenerProximaFechaParaDia', () => {
  it('busca desde manana el dia exacto pedido', () => {
    // Desde el lunes 2026-01-05, el proximo lunes es 2026-01-12
    expect(obtenerProximaFechaParaDia(1, lunes)).toBe('2026-01-12');
    expect(obtenerProximaFechaParaDia(3, lunes)).toBe('2026-01-07');
  });

  it('obtenerProximaFecha con frecuencia vacia devuelve manana respecto a la fecha dada', () => {
    const fecha = obtenerProximaFecha([], lunes);
    const [y, m, d] = fecha.split('-').map(Number);
    const esperada = new Date(lunes);
    esperada.setDate(lunes.getDate() + 1);
    expect(new Date(y!, m! - 1, d!).getTime()).toBe(esperada.getTime());
  });
});
