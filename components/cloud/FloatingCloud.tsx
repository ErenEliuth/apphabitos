import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';

interface Consejo {
  id: string;
  texto: string;
  categoria: string;
  disparador: string;
  fuente: 'original' | 'libro';
  activo: boolean;
  libro?: string;
  capitulo_dia?: string;
}

interface FloatingCloudProps {
  consejos: Consejo[];
  usuarioId?: string;
  onMostrar?: (consejoId: string) => void;
  onUtil?: (consejoId: string) => void;
}

export const FloatingCloud = React.memo(({ consejos, usuarioId, onMostrar, onUtil }: FloatingCloudProps) => {
  const [consejoActual, setConsejoActual] = useState<Consejo | null>(null);
  const [mostrar, setMostrar] = useState(false);
  const [pausada, setPausada] = useState(false);
  const [utiles, setUtiles] = useState<Set<string>>(new Set());
  const [descartados, setDescartados] = useState<Set<string>>(new Set());
  const [tick, setTick] = useState(0);
  const cloudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!usuarioId || consejos.length === 0 || pausada) return;

    const candidatos = consejos.filter(
      (c) => c.activo && !utiles.has(c.id) && !descartados.has(c.id),
    );
    if (candidatos.length === 0) return;

    const indice = Math.floor(Math.random() * candidatos.length);
    const elegido = candidatos[indice] ?? null;
    setConsejoActual(elegido);
    setMostrar(true);
    if (elegido) onMostrar?.(elegido.id);
    // onMostrar es estable en la practica (callback del padre); no se incluye para no re-disparar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consejos, usuarioId, utiles, descartados, pausada, tick]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (cloudRef.current && !cloudRef.current.contains(event.target as Node)) {
        setMostrar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!mostrar || !consejoActual) {
    return null;
  }

  const consejo = consejoActual;

  return (
    <div
      ref={cloudRef}
      className="fixed bottom-[calc(104px+env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 animate-float-slow rounded-2xl border border-line bg-white px-4 py-3 shadow-[0_12px_32px_rgba(23,26,30,0.12)] motion-reduce:animate-none"
      role="status"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-primary-dark"
        >
          <Lightbulb size={16} strokeWidth={2} />
        </span>
        <p className="flex-1 text-[15px] leading-snug text-ink">{consejo.texto}</p>
      </div>

      <div className="mt-3 flex items-center gap-2 pl-5">
        <button
          type="button"
          onClick={() => {
            onUtil?.(consejo.id);
            setUtiles((prev) => new Set([...prev, consejo.id]));
            setPausada(true);
            setMostrar(false);
          }}
          className="min-h-[36px] rounded-full bg-accent px-3 text-[13px] font-semibold text-primary-dark transition active:scale-95"
        >
          Útil
        </button>
        <button
          type="button"
          onClick={() => {
            setDescartados((prev) => new Set([...prev, consejo.id]));
            setConsejoActual(null);
            setMostrar(false);
            setTick((t) => t + 1);
          }}
          className="min-h-[36px] rounded-full px-3 text-[13px] font-medium text-muted transition hover:text-ink active:scale-95"
        >
          Otro consejo
        </button>
        <button
          type="button"
          onClick={() => {
            setPausada(true);
            setMostrar(false);
          }}
          className="min-h-[36px] rounded-full px-3 text-[13px] font-medium text-muted transition hover:text-ink active:scale-95"
        >
          Ahora no
        </button>
      </div>

      {consejo.fuente === 'libro' && (
        <p className="mt-2 pl-5 text-xs text-muted">
          Basado en La autodisciplina en diez días
          {consejo.capitulo_dia ? `, ${consejo.capitulo_dia}` : ''}
        </p>
      )}
    </div>
  );
});

FloatingCloud.displayName = 'FloatingCloud';
