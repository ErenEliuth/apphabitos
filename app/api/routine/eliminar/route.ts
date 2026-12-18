import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z.object({ id: z.string().uuid() });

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
  const validacion = esquema.safeParse({ id: String(formData.get('id') ?? '') });
  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#programadas`, 303);
  }

  // Verificar que la sesion pertenece al usuario (a traves de su habito)
  const { data: sesion } = await supabase
    .from('rutina_programada')
    .select('habito_id')
    .eq('id', validacion.data.id)
    .maybeSingle();

  if (!sesion) {
    return NextResponse.redirect(`${origin}/routine?error=validacion#programadas`, 303);
  }

  const { data: habito } = await supabase
    .from('habitos')
    .select('id')
    .eq('id', sesion.habito_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!habito) {
    return NextResponse.redirect(`${origin}/routine?error=habito#programadas`, 303);
  }

  // Borra fisicamente la sesion programada. A diferencia de "cancelar",
  // esto la quita por completo de la rutina.
  const { error } = await supabase
    .from('rutina_programada')
    .delete()
    .eq('id', validacion.data.id);

  if (error) {
    console.error('[routine/eliminar] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/routine?error=guardar#programadas`, 303);
  }

  return NextResponse.redirect(`${origin}/routine?ok=eliminada#programadas`, 303);
}
