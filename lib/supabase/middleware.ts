import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Refresca la sesion de Supabase en cada request del proxy (Next 16):
 * si el access token expiro, lo renueva con el refresh token y persiste
 * las cookies nuevas en la respuesta.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // Normalizar: quitar /rest/v1 o /auth/v1 si se pego la URL de REST por error
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    .trim()
    .replace(/\/(rest|auth)\/v1\/?$/, '')
    .replace(/\/+$/, '');

  const supabase = createServerClient(
    supabaseUrl,
    (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Importante: el resultado se descarta; lo valioso es el refresco de cookies.
  // getSession lee la cookie local y solo toca la red si el token expiro y hay
  // refresh token: evita una llamada de autenticacion por cada navegacion.
  // La validacion fuerte (getUser) la hacen las paginas/route handlers.
  await supabase.auth.getSession();

  return supabaseResponse;
}
