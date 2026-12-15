import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const MENSAJES_ERROR: Record<string, string> = {
  nombre: 'Escribe tu nombre (mínimo 2 caracteres).',
  password_corta: 'La contraseña debe tener mínimo 12 caracteres.',
  validacion: 'Escribe un correo válido y una contraseña de mínimo 12 caracteres.',
  correo_en_uso: 'Este correo ya tiene una cuenta. Inicia sesión en su lugar.',
  generico: 'No pudimos crear tu cuenta. Revisa tu conexión e inténtalo de nuevo.',
};

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; aviso?: string }>;
}) {
  const { error, aviso } = await searchParams;
  const mensajeError = error ? (MENSAJES_ERROR[error] ?? MENSAJES_ERROR.generico) : '';

  return (
    <main className="min-h-screen animate-rise">
      <div className="pt-12">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Crea tu cuenta
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Un minuto y empiezas a construir tus hábitos.
        </p>

        <section className="card p-4 space-y-4" aria-label="Crear cuenta">
          <form action="/api/auth/register" method="post" className="space-y-3">
            <Input
              id="nombre"
              name="nombre"
              label="Tu nombre"
              placeholder="Ej: Ana Pérez"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
            />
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
              label="Contraseña (mínimo 12 caracteres)"
              placeholder="••••••••••••"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
            />

            {mensajeError && (
              <p
                className="rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300"
                role="alert"
              >
                {mensajeError}
              </p>
            )}
            {aviso === 'cuenta_eliminada' && (
              <p
                className="rounded-md bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-200"
                role="status"
              >
                Tu cuenta fue eliminada. Puedes crear una nueva cuando quieras.
              </p>
            )}
            {aviso === 'confirma' && (
              <p
                className="rounded-md bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-200"
                role="status"
              >
                Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta; luego podrás iniciar sesión.
              </p>
            )}

            <Button variant="primary" size="lg" type="submit" className="w-full">
              Crear cuenta
            </Button>
          </form>
        </section>

        <a
          href="/api/auth/google"
          className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-[15px] font-semibold text-ink transition hover:bg-neutral-50 active:scale-[0.98]"
        >
          <span aria-hidden="true" className="text-base font-bold text-[#4285F4]">G</span>
          Continuar con Google
        </a>

        <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-300">
          ¿Ya tienes cuenta?{' '}
          <Link href="/onboarding" className="font-semibold text-emerald-600 underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
