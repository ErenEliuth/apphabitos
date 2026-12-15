import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { calcularHuecos, type DiaSemana } from '@/lib/planner';
import { horaDecimal, parseFechaISO } from '@/lib/stats';

const esquema = z.object({
  habito_id: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora_inicio: z.coerce.number().min(0).max(24),
  accion: z.enum(['aceptar', 'mover', 'rechazar']),
  hora_nueva: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .optional(),
});

function decimalATiempo(decimal: number): string {
  const h = Math.floor(decimal);
  const m = Math.round((decimal - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/onboarding`, 303);
  }

  const formData = await request.formData();
  const validacion = esquema.safeParse({
    habito_id: String(formData.get('habito_id') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    hora_inicio: String(formData.get('hora_inicio') ?? ''),
    accion: String(formData.get('accion') ?? ''),
    hora_nueva: formData.get('hora_nueva') ? String(formData.get('hora_nueva')) : undefined,
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#propuestas`, 303);
  }

  const { habito_id, fecha, accion } = validacion.data;

  const { data: habito } = await supabase
    .from('habitos')
    .select('duracion_min')
    .eq('id', habito_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!habito) {
    return NextResponse.redirect(`${origin}/routine?error=habito#propuestas`, 303);
  }

  const duracionHoras = (habito.duracion_min ?? 30) / 60;
  let inicio = validacion.data.hora_inicio;
  if (accion === 'mover') {
    const nueva = horaDecimal(validacion.data.hora_nueva ?? null);
    if (nueva === null) {
      return NextResponse.redirect(`${origin}/routine?error=validacion#propuestas`, 303);
    }
    inicio = nueva;
  }
  const fin = inicio + duracionHoras;

  if (accion === 'rechazar') {
    const { error } = await supabase.from('rutina_programada').insert({
      habito_id,
      fecha,
      hora_inicio: decimalATiempo(inicio),
      hora_fin: decimalATiempo(fin),
      estado: 'rechazada',
    });
    if (error) {
      console.error('[routine/programar] rechazar error:', error.message, error.code);
      return NextResponse.redirect(`${origin}/routine?error=guardar#propuestas`, 303);
    }
    return NextResponse.redirect(`${origin}/routine?ok=rechazada#propuestas`, 303);
  }

  // Validar que el intervalo cabe en un hueco libre de ese dia
  const { data: perfil } = await supabase
    .from('perfiles')
    .select('hora_despertar, hora_dormir, preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const despertar = horaDecimal(perfil?.hora_despertar);
  const dormir = horaDecimal(perfil?.hora_dormir);
  if (despertar === null || dormir === null || dormir <= despertar) {
    return NextResponse.redirect(`${origin}/routine?error=no_cabe#propuestas`, 303);
  }

  const preferencias = (perfil?.preferencias ?? {}) as Record<string, unknown>;
  const margen = typeof preferencias.margen_bloques === 'number' ? preferencias.margen_bloques : 10;
  const weekday = parseFechaISO(fecha).getDay() as DiaSemana;

  const { data: bloques } = await supabase
    .from('bloques_ocupados')
    .select('hora_inicio, hora_fin, tipo, etiqueta')
    .eq('user_id', user.id)
    .eq('dia_semana', weekday);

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

  const cabe = huecos.some(
    (h) => h.dia === weekday && inicio >= h.inicio - 1e-9 && fin <= h.fin + 1e-9,
  );
  if (!cabe) {
    return NextResponse.redirect(`${origin}/routine?error=no_cabe#propuestas`, 303);
  }

  // Sin solapar otra sesion ya programada ese dia
  const { data: ocupados } = await supabase
    .from('rutina_programada')
    .select('hora_inicio, hora_fin')
    .eq('fecha', fecha)
    .in('estado', ['aceptada', 'movida']);

  const solapa = (ocupados ?? []).some((o) => {
    const oi = horaDecimal(o.hora_inicio);
    const of = horaDecimal(o.hora_fin);
    return oi !== null && of !== null && inicio < of && fin > oi;
  });
  if (solapa) {
    return NextResponse.redirect(`${origin}/routine?error=solapa#propuestas`, 303);
  }

  const { error } = await supabase.from('rutina_programada').insert({
    habito_id,
    fecha,
    hora_inicio: decimalATiempo(inicio),
    hora_fin: decimalATiempo(fin),
    estado: accion === 'mover' ? 'movida' : 'aceptada',
  });

  if (error) {
    console.error('[routine/programar] insert error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/routine?error=guardar#propuestas`, 303);
  }

  return NextResponse.redirect(`${origin}/routine?ok=programada#programadas`, 303);
}
