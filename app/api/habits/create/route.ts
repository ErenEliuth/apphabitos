import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { ICONOS_HABITO } from '@/components/ui/HabitIcon';

const esquemaHora = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Hora invalida');

const esquemaHabito = z.object({
  nombre: z.string().trim().min(1).max(120),
  icono: z.string().max(60).default('target'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  duracion_min: z.coerce.number().int().min(1).max(1440),
  momento_preferido: z.enum(['mañana', 'tarde', 'noche']),
  hora_preferida: z.union([esquemaHora, z.literal('')]).optional(),
  meta_valor: z.coerce.number().min(0).nullable(),
  meta_unidad: z.string().trim().max(30).nullable(),
  prioridad: z.coerce.number().int().min(1).max(5),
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

  const metaValorRaw = String(formData.get('meta_valor') ?? '').trim();
  const metaUnidadRaw = String(formData.get('meta_unidad') ?? '').trim();

  const frecuencia = [
    ...new Set(
      formData
        .getAll('frecuencia')
        .map((v) => Number(v))
        .filter((v) => Number.isInteger(v) && v >= 0 && v <= 6),
    ),
  ].sort((a, b) => a - b);

  const iconoRaw = String(formData.get('icono') ?? 'target');
  const icono = iconoRaw in ICONOS_HABITO ? iconoRaw : 'target';

  const validacion = esquemaHabito.safeParse({
    nombre: String(formData.get('nombre') ?? ''),
    icono,
    color: String(formData.get('color') ?? '#10B981'),
    duracion_min: String(formData.get('duracion') ?? ''),
    momento_preferido: String(formData.get('momento') ?? 'mañana'),
    hora_preferida: String(formData.get('hora_preferida') ?? ''),
    meta_valor: metaValorRaw === '' ? null : Number(metaValorRaw),
    meta_unidad: metaUnidadRaw === '' ? null : metaUnidadRaw,
    prioridad: String(formData.get('prioridad') ?? '3'),
  });

  if (!validacion.success) {
    console.error('[habits/create] validacion:', validacion.error.issues[0]?.message);
    return NextResponse.redirect(`${origin}/habits?error=validacion#crear`, 303);
  }

  const d = validacion.data;
  if ((d.meta_valor === null) !== (d.meta_unidad === null)) {
    return NextResponse.redirect(`${origin}/habits?error=meta#crear`, 303);
  }

  const horaPreferida = d.hora_preferida ? d.hora_preferida.slice(0, 5) : null;
  // La hora preferida manda sobre el momento generico del formulario
  const horaNum = horaPreferida ? Number(horaPreferida.slice(0, 2)) : null;
  const momentoFinal =
    horaNum === null ? d.momento_preferido : horaNum < 12 ? 'mañana' : horaNum < 20 ? 'tarde' : 'noche';

  const filaBase = {
    user_id: user.id,
    nombre: d.nombre,
    icono: d.icono,
    color: d.color.toLowerCase(),
    duracion_min: d.duracion_min,
    meta_valor: d.meta_valor,
    meta_unidad: d.meta_unidad,
    frecuencia,
    momento_preferido: momentoFinal,
    prioridad: d.prioridad,
  };

  // Si la migracion 0001 aun no se aplico, reintentar sin hora_preferida
  const payloadConHora = { ...filaBase, hora_preferida: horaPreferida };
  let resultado = await supabase
    .from('habitos')
    .insert(horaPreferida ? (payloadConHora as typeof filaBase) : filaBase);
  if (horaPreferida && resultado.error && /hora_preferida/.test(resultado.error.message)) {
    resultado = await supabase.from('habitos').insert(filaBase);
  }

  if (resultado.error) {
    console.error('[habits/create] insert error:', resultado.error.message, resultado.error.code);
    const codigo = resultado.error.code === '42501' ? 'sesion' : 'guardar';
    return NextResponse.redirect(`${origin}/habits?error=${codigo}#crear`, 303);
  }

  return NextResponse.redirect(`${origin}/habits?creado=1#crear`, 303);
}
