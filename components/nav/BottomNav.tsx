'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChartColumn,
  Clock,
  House,
  ListChecks,
  Plus,
  type LucideIcon,
} from 'lucide-react';

interface Item {
  href: string;
  label: string;
  Icon: LucideIcon;
}

const items: Item[] = [
  { href: '/dashboard', label: 'Inicio', Icon: House },
  { href: '/habits', label: 'Hábitos', Icon: ListChecks },
  { href: '/estadisticas', label: 'Estadísticas', Icon: ChartColumn },
  { href: '/routine', label: 'Rutina', Icon: Clock },
];

export default function BottomNav() {
  const pathname = usePathname();
  // Destino tocado pero aun no confirmado por el router: feedback inmediato
  const [pendiente, setPendiente] = useState<string | null>(null);

  // Patron oficial de React: ajustar estado durante el render cuando cambia la prop
  const [pathnamePrevio, setPathnamePrevio] = useState(pathname);
  if (pathname !== pathnamePrevio) {
    setPathnamePrevio(pathname);
    if (pendiente === pathname) {
      setPendiente(null);
    }
  }

  const esActivo = (href: string) =>
    pendiente ? pendiente === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {pendiente && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden"
        >
          <div className="h-full w-1/3 animate-navprogress rounded-full bg-primary" />
        </div>
      )}

      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid h-[72px] max-w-sm grid-cols-5 items-end px-2 pb-2">
          <NavItem item={items[0]} activo={esActivo(items[0].href)} onNavigate={setPendiente} />
          <NavItem item={items[1]} activo={esActivo(items[1].href)} onNavigate={setPendiente} />

          <div className="flex justify-center">
            <Link
              href="/habits#crear"
              aria-label="Crear hábito o tarea"
              onClick={() => setPendiente('/habits')}
              className="-translate-y-4 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-ink text-white shadow-[0_8px_20px_rgba(23,26,30,0.25)] transition active:scale-95 motion-reduce:transition-none"
            >
              <Plus size={26} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>

          <NavItem item={items[2]} activo={esActivo(items[2].href)} onNavigate={setPendiente} />
          <NavItem item={items[3]} activo={esActivo(items[3].href)} onNavigate={setPendiente} />
        </div>
      </nav>
    </>
  );
}

function NavItem({
  item,
  activo,
  onNavigate,
}: {
  item: Item;
  activo: boolean;
  onNavigate: (href: string) => void;
}) {
  const { Icon } = item;
  return (
    <Link
      href={item.href}
      aria-current={activo ? 'page' : undefined}
      onClick={() => onNavigate(item.href)}
      className={`flex min-h-[52px] flex-col items-center justify-end gap-0.5 pb-1 text-[11px] transition ${
        activo ? 'font-semibold text-ink' : 'font-medium text-muted hover:text-ink'
      }`}
    >
      <Icon size={24} strokeWidth={activo ? 2.2 : 1.8} aria-hidden="true" />
      <span>{item.label}</span>
      <span
        aria-hidden="true"
        className={`h-1 w-5 rounded-full transition-colors ${activo ? 'bg-primary' : 'bg-transparent'}`}
      />
    </Link>
  );
}
