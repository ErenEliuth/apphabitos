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
    return NextResponse.redirect(`${origin}/routine?error=bloque#bloques`, 303);
  }

  const { error } = await supabase
    .from('bloques_ocupados')
    .delete()
    .eq('id', validacion.data.id)
    .eq('user_id', user.id);

  if (error) {
    console.error('[routine/bloques/delete] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/routine?error=guardar#bloques`, 303);
  }

  return NextResponse.redirect(`${origin}/routine?ok=bloque_quitado#bloques`, 303);
}
