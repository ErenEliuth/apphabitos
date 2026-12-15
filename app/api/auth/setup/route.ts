import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquemaHora = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora invalida');

const esquemaSetup = z.object({
  nombre: z.string().trim().min(2).max(80),
  hora_despertar: esquemaHora,
  hora_dormir: esquemaHora,
});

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
  const validacion = esquemaSetup.safeParse({
    nombre: String(formData.get('nombre') ?? ''),
    hora_despertar: String(formData.get('hora_despertar') ?? ''),
    hora_dormir: String(formData.get('hora_dormir') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/bienvenida?error=validacion`, 303);
  }

  const { error } = await supabase
    .from('perfiles')
    .upsert(
      {
        id: user.id,
        nombre: validacion.data.nombre,
        hora_despertar: validacion.data.hora_despertar,
        hora_dormir: validacion.data.hora_dormir,
      },
      { onConflict: 'id' },
    );

  if (error) {
    console.error('[setup] upsert perfiles error:', error.message);
    return NextResponse.redirect(`${origin}/bienvenida?error=guardar`, 303);
  }

  const habitos = formData.getAll('habitos').map(String);

  // Crear los habitos iniciales elegidos, solo si aun no tiene ninguno
  const CATALOGO: Record<string, { nombre: string; icono: string; color: string }> = {
    estudio: { nombre: 'Estudio', icono: 'book-open', color: '#10B981' },
    deportes: { nombre: 'Deportes', icono: 'dumbbell', color: '#EC4899' },
    lectura: { nombre: 'Lectura', icono: 'book', color: '#F59E0B' },
    meditacion: { nombre: 'Meditación', icono: 'flower', color: '#3B82F6' },
    programacion: { nombre: 'Programación', icono: 'code', color: '#8B5CF6' },
  };

  if (habitos.length > 0) {
    const { count } = await supabase
      .from('habitos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (!count) {
      const filas = habitos
        .filter((slug) => CATALOGO[slug])
        .map((slug) => ({
          user_id: user.id,
          nombre: CATALOGO[slug].nombre,
          icono: CATALOGO[slug].icono,
          color: CATALOGO[slug].color,
          duracion_min: 30,
          frecuencia: [1, 2, 3, 4, 5],
          momento_preferido: 'mañana',
          prioridad: 3,
        }));
      if (filas.length > 0) {
        const { error: habitosError } = await supabase.from('habitos').insert(filas);
        if (habitosError) {
          console.error('[setup] insert habitos iniciales error:', habitosError.message);
        }
      }
    }
  }

  const respuesta = NextResponse.redirect(`${origin}/dashboard`, 303);
  respuesta.cookies.set('appHabitosSetup', '1', { path: '/', maxAge: 60 * 60 * 24 * 365 });
  if (habitos.length > 0) {
    respuesta.cookies.set('habitos_iniciales', JSON.stringify(habitos), {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return respuesta;
}
