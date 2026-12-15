import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquemaLogin = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const formData = await request.formData();

  const validacion = esquemaLogin.safeParse({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/onboarding?error=validacion`, 303);
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: validacion.data.email,
    password: validacion.data.password,
  });

  if (error) {
    console.error('[login] signIn error:', {
      mensaje: error.message,
      codigo: (error as { code?: string }).code,
      estado: (error as { status?: number }).status,
    });
    return NextResponse.redirect(`${origin}/onboarding?error=credenciales`, 303);
  }

  return NextResponse.redirect(`${origin}/dashboard`, 303);
}
