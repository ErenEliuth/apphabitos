import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquemaRegistro = z.object({
  nombre: z.string().trim().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(12).max(72),
});

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const formData = await request.formData();

  const nombre = String(formData.get('nombre') ?? '');
  const password = String(formData.get('password') ?? '');
  const validacion = esquemaRegistro.safeParse({
    nombre,
    email: String(formData.get('email') ?? ''),
    password,
  });

  if (!validacion.success) {
    const campo = validacion.error.issues[0]?.path[0];
    const codigo = campo === 'nombre'
      ? 'nombre'
      : (password.length > 0 && password.length < 12 ? 'password_corta' : 'validacion');
    return NextResponse.redirect(`${origin}/registro?error=${codigo}`, 303);
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email: validacion.data.email,
    password: validacion.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        full_name: validacion.data.nombre,
        name: validacion.data.nombre,
      },
    },
  });

  if (error) {
    console.error('[register] signUp error:', {
      nombre: error.name,
      mensaje: error.message,
      codigo: (error as { code?: string }).code,
      estado: (error as { status?: number }).status,
    });
    const codigo = /already registered|already exists/i.test(error.message)
      ? 'correo_en_uso'
      : 'generico';
    return NextResponse.redirect(`${origin}/registro?error=${codigo}`, 303);
  }

  if (data.session) {
    return NextResponse.redirect(`${origin}/bienvenida`, 303);
  }

  return NextResponse.redirect(`${origin}/registro?aviso=confirma`, 303);
}
