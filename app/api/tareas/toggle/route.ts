import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z.object({
  id: z.string().uuid(),
  completada: z.enum(['true', 'false']),
  redirect_to: z.enum(['/dashboard', '/habits']).default('/dashboard'),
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
    id: String(formData.get('id') ?? ''),
    completada: String(formData.get('completada') ?? ''),
    redirect_to: String(formData.get('redirect_to') ?? '/dashboard'),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/dashboard?error=toggle`, 303);
  }

  const { id, completada, redirect_to } = validacion.data;
  const destino = redirect_to === '/habits' ? `${origin}/habits?tipo=tarea` : `${origin}/dashboard`;

  const { error } = await supabase
    .from('tareas')
    .update({ completada: completada !== 'true' })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    console.error('[tareas/toggle] error:', error.message, error.code);
    return NextResponse.redirect(`${origin}/dashboard?error=toggle`, 303);
  }

  return NextResponse.redirect(destino, 303);
}
