import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

import { Book, BookOpen, CodeXml, Dumbbell, Flower2 } from 'lucide-react';

const habitOptions = [
  { id: 'estudio', name: 'Estudio', Icon: BookOpen },
  { id: 'deportes', name: 'Deportes', Icon: Dumbbell },
  { id: 'lectura', name: 'Lectura', Icon: Book },
  { id: 'meditacion', name: 'Meditación', Icon: Flower2 },
  { id: 'programacion', name: 'Programación', Icon: CodeXml },
];

const inputHoraClasses =
  'block w-full rounded-md border-gray-300 shadow-sm py-2 px-3 text-base dark:bg-gray-700 dark:text-white';

export default async function BienvenidaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createServerSupabaseClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    redirect('/onboarding');
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('nombre, hora_despertar, hora_dormir')
    .eq('id', user.id)
    .maybeSingle();

  const nombreInicial =
    perfil?.nombre ??
    (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '') ??
    '';

  return (
    <main className="min-h-screen animate-rise">
      <div className="pt-10">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Elige tus hábitos iniciales
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Puedes cambiarlos cuando quieras.
        </p>

        <form action="/api/auth/setup" method="post">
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
            defaultValue={nombreInicial}
          />

          <h2 className="mt-8 text-[15px] font-semibold tracking-[-0.01em] text-ink">
            Hábitos iniciales (opcional)
          </h2>
          <div className="mb-6 divide-y divide-line">
            {habitOptions.map((habit) => (
              <label
                key={habit.id}
                className="flex min-h-[52px] w-full cursor-pointer items-center py-1 text-left text-[15px] text-ink transition hover:bg-neutral-50"
              >
                <input
                  type="checkbox"
                  name="habitos"
                  value={habit.id}
                  className="mr-3 h-5 w-5 accent-emerald-500"
                />
                <habit.Icon size={20} strokeWidth={1.8} aria-hidden="true" className="mr-3 text-muted" />
                <span className="ml-3">{habit.name}</span>
              </label>
            ))}
          </div>

          <h2 className="mb-2 text-[15px] font-semibold tracking-[-0.01em] text-ink">Tus horarios</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="hora_despertar" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Hora de despertar
              </label>
              <input
                id="hora_despertar"
                name="hora_despertar"
                type="time"
                required
                defaultValue={perfil?.hora_despertar?.slice(0, 5) ?? '07:00'}
                className={inputHoraClasses}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="hora_dormir" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Hora de dormir
              </label>
              <input
                id="hora_dormir"
                name="hora_dormir"
                type="time"
                required
                defaultValue={perfil?.hora_dormir?.slice(0, 5) ?? '23:00'}
                className={inputHoraClasses}
              />
            </div>
          </div>

          {error && (
            <p
              className="mt-4 rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300"
              role="alert"
            >
              {error === 'validacion'
                ? 'Revisa tu nombre y los horarios (formato de hora).'
                : 'No pudimos guardar tus datos. Inténtalo de nuevo.'}
            </p>
          )}

          <Button variant="primary" size="lg" type="submit" className="mt-6 w-full">
            Empezar
          </Button>
        </form>

        <Link
          href="/dashboard"
          className="mt-3 flex w-full items-center justify-center text-sm text-gray-500 underline min-h-[44px]"
        >
          Omitir por ahora
        </Link>
      </div>
    </main>
  );
}
