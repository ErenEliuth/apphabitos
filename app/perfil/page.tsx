import { redirect } from 'next/navigation';
import { Download, Trash2 } from 'lucide-react';
import BottomNav from '@/components/nav/BottomNav';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

const ZONAS = [
  'America/Bogota',
  'America/Mexico_City',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
];

const inputSelectClasses =
  'block h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25';

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;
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
    .select('nombre, hora_despertar, hora_dormir, zona_horaria, preferencias')
    .eq('id', user.id)
    .maybeSingle();

  const preferencias = (perfil?.preferencias ?? {}) as Record<string, unknown>;
  const frecuenciaNube = typeof preferencias.frecuencia_nube === 'number' ? preferencias.frecuencia_nube : 3;
  const margenBloques = typeof preferencias.margen_bloques === 'number' ? preferencias.margen_bloques : 10;
  const consejosActivados = preferencias.consejos_activados !== false;

  return (
    <main className="min-h-screen animate-rise pb-32 pt-8">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">Perfil</h1>
      <p className="mb-6 mt-1 text-[15px] text-muted">{user.email}</p>

      {ok && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          Cambios guardados.
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error === 'validacion'
            ? 'Revisa los datos: la hora de despertar debe ser anterior a la de dormir.'
            : error === 'confirmacion'
              ? 'Marca la casilla de confirmación para eliminar tu cuenta.'
              : error === 'delete_parcial'
                ? 'Tus datos se borraron, pero tu acceso debe eliminarse también desde Supabase → Authentication → Users.'
                : 'No pudimos guardar los cambios. Inténtalo de nuevo.'}
        </p>
      )}

      <form action="/api/perfil/update" method="post" className="space-y-3">
        <Input
          id="nombre"
          name="nombre"
          label="Tu nombre"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          defaultValue={perfil?.nombre ?? ''}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="hora_despertar"
            name="hora_despertar"
            label="Hora de despertar"
            type="time"
            required
            defaultValue={perfil?.hora_despertar?.slice(0, 5) ?? '07:00'}
          />
          <Input
            id="hora_dormir"
            name="hora_dormir"
            label="Hora de dormir"
            type="time"
            required
            defaultValue={perfil?.hora_dormir?.slice(0, 5) ?? '23:00'}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="zona_horaria" className="text-[13px] font-medium text-muted">
            Zona horaria
          </label>
          <select id="zona_horaria" name="zona_horaria" defaultValue={perfil?.zona_horaria ?? 'America/Bogota'} className={inputSelectClasses}>
            {ZONAS.map((zona) => (
              <option key={zona} value={zona}>
                {zona.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="frecuencia_nube"
            name="frecuencia_nube"
            label="Consejos al día (máx.)"
            type="number"
            min={0}
            max={10}
            defaultValue={frecuenciaNube}
          />
          <Input
            id="margen_bloques"
            name="margen_bloques"
            label="Margen entre bloques (min)"
            type="number"
            min={0}
            max={60}
            defaultValue={margenBloques}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="consejos_activados" className="text-[13px] font-medium text-muted">
            Recibir consejos diarios
          </label>
          <input
            id="consejos_activados"
            name="consejos_activados"
            type="checkbox"
            defaultChecked={consejosActivados}
            className="h-5 w-5 accent-primary"
          />
        </div>

        <Button variant="primary" size="lg" type="submit" className="w-full">
          Guardar cambios
        </Button>
      </form>

      <section className="mt-10 border-t border-line pt-6" aria-label="Tus datos">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Tus datos</h2>
        <a
          href="/api/perfil/export"
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[15px] font-semibold text-ink transition hover:bg-neutral-50 active:scale-[0.98]"
        >
          <Download size={17} aria-hidden="true" /> Exportar mis datos (JSON)
        </a>

        <form action="/api/perfil/delete" method="post" className="mt-8 rounded-2xl border border-red-200 bg-red-50/50 p-4">
          <h3 className="text-[15px] font-semibold text-red-800">Eliminar cuenta</h3>
          <p className="mt-1 text-sm text-red-700/90">
            Borra tu usuario y todos tus datos. Esta acción no se puede deshacer.
          </p>
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="confirm" value="si" required className="h-5 w-5 accent-red-600" />
            Entiendo que se eliminará mi cuenta y mis datos
          </label>
          <button
            type="submit"
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-[15px] font-semibold text-white transition hover:bg-red-700 active:scale-[0.98]"
          >
            <Trash2 size={17} aria-hidden="true" /> Eliminar mi cuenta
          </button>
        </form>
      </section>

      <BottomNav />
    </main>
  );
}
