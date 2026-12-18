import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z
  .object({
    nombre: z.string().trim().min(2).max(80),
    hora_despertar: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    hora_dormir: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    zona_horaria: z.string().min(1).max(60),
    frecuencia_nube: z.coerce.number().int().min(0).max(10),
    margen_bloques: z.coerce.number().int().min(0).max(60),
    consejos_activados: z.coerce.boolean(),
  })
  .refine((d) => d.hora_despertar.slice(0, 5) < d.hora_dormir.slice(0, 5), {
    message: 'hora_despertar debe ser anterior a hora_dormir',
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
    nombre: String(formData.get('nombre') ?? ''),
    hora_despertar: String(formData.get('hora_despertar') ?? ''),
    hora_dormir: String(formData.get('hora_dormir') ?? ''),
    zona_horaria: String(formData.get('zona_horaria') ?? ''),
    frecuencia_nube: String(formData.get('frecuencia_nube') ?? ''),
    margen_bloques: String(formData.get('margen_bloques') ?? ''),
    consejos_activados: String(formData.get('consejos_activados') ?? ''),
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
      nombre: d.nombre,
      hora_despertar: d.hora_despertar.slice(0, 5),
      hora_dormir: d.hora_dormir.slice(0, 5),
      zona_horaria: d.zona_horaria,
      preferencias: {
        ...preferenciasPrevias,
        frecuencia_nube: d.frecuencia_nube,
        margen_bloques: d.margen_bloques,
      },
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('[perfil/update] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/perfil?error=guardar`, 303);
  }

  return NextResponse.redirect(`${origin}/perfil?ok=1`, 303);
}
