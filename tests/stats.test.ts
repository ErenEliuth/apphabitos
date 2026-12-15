import { describe, expect, it } from 'vitest';
import {
  diasEsperados,
  esDiaEsperado,
  hoyEnZona,
  mejorRacha,
  normalizarFrecuencia,
  porcentaje,
  rachaActual,
} from '../lib/stats';

describe('stats', () => {
  it('normalizarFrecuencia filtra valores invalidos', () => {
    expect(normalizarFrecuencia([1, 'x', 9, 2.5, 3])).toEqual([1, 3]);
    expect(normalizarFrecuencia('nope')).toEqual([]);
    expect(normalizarFrecuencia(null)).toEqual([]);
  });

  it('frecuencia vacia cuenta como diario', () => {
    expect(esDiaEsperado('2026-01-11', [])).toBe(true); // domingo
    expect(diasEsperados([], '2026-01-05', '2026-01-11')).toBe(7);
  });

  it('cuenta solo los dias de la frecuencia en el rango', () => {
    // Lun/Mie/Vie entre lun 2026-01-05 y dom 2026-01-11 = 3
    expect(diasEsperados([1, 3, 5], '2026-01-05', '2026-01-11')).toBe(3);
  });

  it('porcentaje acota a 0-100 y evita division por cero', () => {
    expect(porcentaje(0, 0)).toBe(0);
    expect(porcentaje(5, 10)).toBe(50);
    expect(porcentaje(20, 10)).toBe(100);
  });

  it('rachaActual no se rompe por el propio dia aun pendiente', () => {
    const completadas = new Set(['2026-01-05', '2026-01-06']);
    expect(rachaActual(completadas, [], '2026-01-07')).toBe(2);
    expect(rachaActual(completadas, [], '2026-01-06')).toBe(2);
  });

  it('rachaActual se corta en el primer dia esperado faltante', () => {
    const completadas = new Set(['2026-01-05']);
    expect(rachaActual(completadas, [], '2026-01-07')).toBe(0);
  });

  it('mejorRacha encuentra la mejor secuencia historica', () => {
    const completadas = new Set([
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
      '2026-01-09',
      '2026-01-10',
    ]);
    expect(mejorRacha(completadas, [], '2026-01-10')).toBe(3);
  });

  it('hoyEnZona devuelve una fecha ISO valida', () => {
    expect(hoyEnZona('America/Bogota')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(hoyEnZona('zona-invalida')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
