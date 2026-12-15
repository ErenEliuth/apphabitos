import {
  Book,
  BookOpen,
  CodeXml,
  Droplets,
  Dumbbell,
  Flower2,
  Footprints,
  Moon,
  Sparkles,
  Sun,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

/**
 * Iconos disponibles para habitos. El valor guardado en BD es la clave
 * (ej. "book-open"); si el valor no esta en el mapa (datos antiguos con
 * emoji) se renderiza como texto.
 */
export const ICONOS_HABITO: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  book: Book,
  dumbbell: Dumbbell,
  footprints: Footprints,
  droplets: Droplets,
  flower: Flower2,
  code: CodeXml,
  moon: Moon,
  sun: Sun,
  target: Target,
  trophy: Trophy,
  sparkles: Sparkles,
};

export function HabitIcon({
  icono,
  size = 20,
}: {
  icono?: string | null;
  size?: number;
}) {
  const Icon = icono ? ICONOS_HABITO[icono] : undefined;
  if (Icon) {
    return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
  }
  return (
    <span aria-hidden="true" className="text-base leading-none">
      {icono || '📌'}
    </span>
  );
}
