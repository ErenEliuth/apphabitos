import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z.object({
  habito_id: z.string().uuid(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completado: z.enum(['true', 'false']),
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
  const validacion = esquema.safeParse({
    habito_id: String(formData.get('habito_id') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    completado: String(formData.get('completado') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/dashboard?error=toggle`, 303);
  }

  const { habito_id, fecha } = validacion.data;
  const nuevoEstado = validacion.data.completado !== 'true';

  // Verificar pertenencia y leer la meta para guardarla como valor alcanzado
  const { data: habito, error: habitoError } = await supabase
    .from('habitos')
    .select('meta_valor')
    .eq('id', habito_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (habitoError || !habito) {
    return NextResponse.redirect(`${origin}/dashboard?error=toggle`, 303);
  }

  const { error } = await supabase.from('registros_habito').upsert(
    {
      habito_id,
      fecha,
      valor: nuevoEstado && habito.meta_valor !== null ? Number(habito.meta_valor) : null,
      completado: nuevoEstado,
    },
    { onConflict: 'habito_id,fecha' },
  );

  if (error) {
    console.error('[habits/toggle] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/dashboard?error=toggle`, 303);
  }

  return NextResponse.redirect(`${origin}/dashboard`, 303);
}
