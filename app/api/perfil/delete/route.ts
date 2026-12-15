import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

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
  if (String(formData.get('confirm') ?? '') !== 'si') {
    return NextResponse.redirect(`${origin}/perfil?error=confirmacion`, 303);
  }

  const urlBase = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    .trim()
    .replace(/\/(rest|auth)\/v1\/?$/, '')
    .replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (serviceKey) {
    // Camino completo: borra el usuario de Auth (y todo en cascada) con la clave de servicio del servidor
    const admin = createClient(urlBase, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error('[perfil/delete] admin error:', error.message);
      return NextResponse.redirect(`${origin}/perfil?error=guardar`, 303);
    }
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/registro?aviso=cuenta_eliminada`, 303);
  }

  // Sin clave de servicio en el servidor: se borran los datos y se cierra sesion.
  // El acceso en Supabase Auth debe eliminarse desde Authentication > Users.
  await supabase.from('habitos').delete().eq('user_id', user.id);
  await supabase.from('bloques_ocupados').delete().eq('user_id', user.id);
  await supabase.from('tareas').delete().eq('user_id', user.id);
  await supabase.from('consejos_usuario').delete().eq('user_id', user.id);
  await supabase.from('perfiles').delete().eq('id', user.id);
  await supabase.auth.signOut();

  return NextResponse.redirect(`${origin}/onboarding?error=cuenta_borrada`, 303);
}
