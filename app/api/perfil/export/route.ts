import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

export async function GET() {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const [{ data: perfil }, { data: habitos }, { data: bloques }, { data: tareas }, { data: consejosUsuario }] =
    await Promise.all([
      supabase.from('perfiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('habitos').select('*').eq('user_id', user.id),
      supabase.from('bloques_ocupados').select('*').eq('user_id', user.id),
      supabase.from('tareas').select('*').eq('user_id', user.id),
      supabase.from('consejos_usuario').select('*').eq('user_id', user.id),
    ]);

  const habitoIds = (habitos ?? []).map((h) => h.id);
  const [{ data: registros }, { data: rutina }] = habitoIds.length
    ? await Promise.all([
        supabase.from('registros_habito').select('*').in('habito_id', habitoIds),
        supabase.from('rutina_programada').select('*').in('habito_id', habitoIds),
      ])
    : [{ data: [] }, { data: [] }];

  const payload = {
    exportado_en: new Date().toISOString(),
    usuario: { id: user.id, email: user.email },
    perfil: perfil ?? null,
    habitos: habitos ?? [],
    bloques_ocupados: bloques ?? [],
    tareas: tareas ?? [],
    registros_habito: registros ?? [],
    rutina_programada: rutina ?? [],
    consejos_usuario: consejosUsuario ?? [],
  };

  return NextResponse.json(payload, {
    headers: {
      'Content-Disposition': 'attachment; filename="apphabitos-datos.json"',
    },
  });
}
