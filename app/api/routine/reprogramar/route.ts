import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { calcularHuecos, type DiaSemana } from '@/lib/planner';
import { horaDecimal, parseFechaISO } from '@/lib/stats';

const esquema = z.object({
  id: z.string().uuid(),
  hora_nueva: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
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
    id: String(formData.get('id') ?? ''),
    hora_nueva: String(formData.get('hora_nueva') ?? ''),
  });
  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#programadas`, 303);
  }

  const { data: sesion } = await supabase
    .from('rutina_programada')
    .select('habito_id, fecha, estado')
    .eq('id', validacion.data.id)
    .maybeSingle();

  if (!sesion || (sesion.estado !== 'aceptada' && sesion.estado !== 'movida')) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#programadas`, 303);
  }

  const { data: habito } = await supabase
    .from('habitos')
    .select('duracion_min')
    .eq('id', sesion.habito_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!habito) {
    return NextResponse.redirect(`${origin}/routine?error=habito#programadas`, 303);
  }

  const inicio = horaDecimal(validacion.data.hora_nueva);
  if (inicio === null) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#programadas`, 303);
  }
  const fin = inicio + (habito.duracion_min ?? 30) / 60;
  const fecha = sesion.fecha as string;

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('hora_despertar, hora_dormir, preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const despertar = horaDecimal(perfil?.hora_despertar);
  const dormir = horaDecimal(perfil?.hora_dormir);
  if (despertar === null || dormir === null || dormir <= despertar) {
    return NextResponse.redirect(`${origin}/routine?error=no_cabe#programadas`, 303);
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
    return NextResponse.redirect(`${origin}/routine?error=no_cabe#programadas`, 303);
  }

  const { data: ocupados } = await supabase
    .from('rutina_programada')
    .select('id, hora_inicio, hora_fin')
    .eq('fecha', fecha)
    .in('estado', ['aceptada', 'movida'])
    .neq('id', validacion.data.id);

  const solapa = (ocupados ?? []).some((o) => {
    const oi = horaDecimal(o.hora_inicio);
    const of = horaDecimal(o.hora_fin);
    return oi !== null && of !== null && inicio < of && fin > oi;
  });
  if (solapa) {
    return NextResponse.redirect(`${origin}/routine?error=solapa#programadas`, 303);
  }

  const { error } = await supabase
    .from('rutina_programada')
    .update({
      hora_inicio: decimalATiempo(inicio),
      hora_fin: decimalATiempo(fin),
      estado: 'movida',
    })
    .eq('id', validacion.data.id);

  if (error) {
    console.error('[routine/reprogramar] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/routine?error=guardar#programadas`, 303);
  }

  return NextResponse.redirect(`${origin}/routine?ok=reprogramada#programadas`, 303);
}
