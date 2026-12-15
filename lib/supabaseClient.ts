/**
 * Cliente Supabase para el navegador (clave anon, protegida por RLS).
 * Sesión en cookies (via @supabase/ssr), nunca en localStorage.
 * La clave service_role NUNCA va aqui: solo en GitHub Actions/local server.
 */
import { createBrowserClient } from '@supabase/ssr';

// Normalizar: quitar /rest/v1 o /auth/v1 si se pego la URL de REST por error
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  .trim()
  .replace(/\/(rest|auth)\/v1\/?$/, '')
  .replace(/\/+$/, '');
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

if (typeof window !== 'undefined') {
  if (!supabaseUrl || supabaseUrl === 'tu_proyecto_supabase_url') {
    console.warn('Falta NEXT_PUBLIC_SUPABASE_URL en .env.local');
  }
  if (!supabaseAnonKey || supabaseAnonKey === 'tu_clave_anonima_publica') {
    console.warn('Falta NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local');
  }
}

export const supabase = createBrowserClient(supabaseUrl ?? '', supabaseAnonKey ?? '');

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return session !== null;
}

export async function signOut() {
  await supabase.auth.signOut();
}
