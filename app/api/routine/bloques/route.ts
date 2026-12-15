import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquemaHora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/);

const esquema = z
  .object({
    dia_semana: z.coerce.number().int().min(0).max(6),
    hora_inicio: esquemaHora,
    hora_fin: esquemaHora,
    tipo: z.enum(['estudio', 'trabajo']),
    etiqueta: z.string().trim().max(80).optional(),
  })
  .refine((d) => d.hora_fin > d.hora_inicio, { message: 'hora_fin debe ser posterior' });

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
    dia_semana: String(formData.get('dia_semana') ?? ''),
    hora_inicio: String(formData.get('hora_inicio') ?? ''),
    hora_fin: String(formData.get('hora_fin') ?? ''),
    tipo: String(formData.get('tipo') ?? ''),
    etiqueta: String(formData.get('etiqueta') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/routine?error=bloque#bloques`, 303);
  }

  const d = validacion.data;
  const { error } = await supabase.from('bloques_ocupados').insert({
    user_id: user.id,
    dia_semana: d.dia_semana,
    hora_inicio: d.hora_inicio.slice(0, 5),
    hora_fin: d.hora_fin.slice(0, 5),
    tipo: d.tipo,
    etiqueta: d.etiqueta?.trim() ? d.etiqueta.trim() : null,
  });

  if (error) {
    console.error('[routine/bloques] insert error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/routine?error=guardar#bloques`, 303);
  }

  return NextResponse.redirect(`${origin}/routine?ok=bloque#bloques`, 303);
}
