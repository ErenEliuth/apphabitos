import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const MENSAJES_ERROR: Record<string, string> = {
  credenciales: 'Correo o contraseña incorrectos. Revisa tus datos e inténtalo de nuevo.',
  validacion: 'Escribe un correo válido y tu contraseña.',
  confirmacion: 'No pudimos confirmar tu sesión desde el enlace. Inicia sesión con tu correo.',
  google: 'Google aún no está disponible. Configura el proveedor de Google en Supabase o usa tu correo.',
  cuenta_borrada: 'Tus datos se borraron y cerramos tu sesión. El acceso también debe eliminarse en Supabase → Authentication → Users.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const mensajeError = error ? (MENSAJES_ERROR[error] ?? MENSAJES_ERROR.credenciales) : '';

  return (
    <main className="min-h-screen animate-rise">
      <div className="pt-12">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Bienvenido a AppHabitos
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Inicia sesión para continuar con tus hábitos.
        </p>

        <section className="card p-4 space-y-4" aria-label="Iniciar sesión">
          <form action="/api/auth/login" method="post" className="space-y-3">
            <Input
              id="email"
              name="email"
              label="Correo electrónico"
              placeholder="tu@correo.com"
              type="email"
              autoComplete="email"
              required
            />
            <Input
              id="password"
              name="password"
              label="Contraseña"
              placeholder="••••••••••••"
              type="password"
              autoComplete="current-password"
              required
            />

            {mensajeError && (
              <p
                className="rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300"
                role="alert"
              >
                {mensajeError}
              </p>
            )}

            <Button variant="primary" size="lg" type="submit" className="w-full">
              Iniciar sesión
            </Button>
          </form>

          <a
            href="/api/auth/google"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-[15px] font-semibold text-ink transition hover:bg-neutral-50 active:scale-[0.98]"
          >
            <span aria-hidden="true" className="text-base font-bold text-[#4285F4]">G</span>
            Continuar con Google
          </a>

          <p className="text-xs text-muted text-center">
            Apple llegará en la siguiente fase.
          </p>
        </section>

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-gray-600 dark:text-gray-300">¿Aún no tienes cuenta?</p>
          <Link
            href="/registro"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-line bg-white text-[15px] font-semibold text-ink transition hover:bg-neutral-50 active:scale-[0.98] motion-reduce:transition-none"
          >
            Crear cuenta
          </Link>
        </div>
      </div>
    </main>
  );
}
