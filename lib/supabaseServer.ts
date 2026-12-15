/**
 * Cliente Supabase para servidor (Route Handlers / Server Components).
 * Usa cookies httpOnly de @supabase/ssr. Clave anon + RLS, nunca service_role.
 */
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  // Normalizar: quitar /rest/v1 o /auth/v1 si se pego la URL de REST por error
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    .trim()
    .replace(/\/(rest|auth)\/v1\/?$/, '')
    .replace(/\/+$/, '');

  return createServerClient(
    supabaseUrl,
    (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Llamado desde un Server Component: el middleware refresca la sesion.
          }
        },
      },
    },
  );
}
