import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const esquema = z.object({
  titulo: z.string().trim().min(1).max(200),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .optional()
    .or(z.literal('')),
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
    titulo: String(formData.get('titulo') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    hora: String(formData.get('hora') ?? ''),
  });

  if (!validacion.success) {
    return NextResponse.redirect(`${origin}/habits?tipo=tarea&error=validacion#crear`, 303);
  }

  const d = validacion.data;
  const hora = d.hora ? d.hora.slice(0, 5) : null;

  const filaBase = {
    user_id: user.id,
    titulo: d.titulo,
    fecha: d.fecha,
    completada: false,
  };

  // Si la migracion 0002 aun no se aplico, reintentar sin hora
  const payloadConHora = { ...filaBase, hora };
  let resultado = await supabase
    .from('tareas')
    .insert(hora ? (payloadConHora as typeof filaBase) : filaBase);
  if (hora && resultado.error && /hora/.test(resultado.error.message)) {
    resultado = await supabase.from('tareas').insert(filaBase);
  }

  if (resultado.error) {
    console.error('[tareas/create] insert error:', resultado.error.message, resultado.error.code);
    const codigo = resultado.error.code === '42501' ? 'sesion' : 'guardar';
    return NextResponse.redirect(`${origin}/habits?tipo=tarea&error=${codigo}#crear`, 303);
  }

  return NextResponse.redirect(`${origin}/habits?tipo=tarea&creado=1#crear`, 303);
}
