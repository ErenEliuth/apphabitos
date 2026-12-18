import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z.object({
  activado: z.coerce.boolean(),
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
    activado: String(formData.get('activado') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/perfil?error=validacion`, 303);
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const preferenciasPrevias = (perfil?.preferencias ?? {}) as Record<string, unknown>;
  const d = validacion.data;

  const { error } = await supabase.from('perfiles').upsert(
    {
      id: user.id,
      preferencias: {
        ...preferenciasPrevias,
        consejos_activados: d.activado,
      },
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('[perfil/consejos] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/perfil?error=guardar`, 303);
  }

  return NextResponse.redirect(`${origin}/dashboard`, 303);
}
