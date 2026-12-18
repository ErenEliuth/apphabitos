import React, { useEffect, useState } from 'react';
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
  consejosActivados?: boolean;
  onMostrar?: (consejoId: string) => void;
  onUtil?: (consejoId: string) => void;
}

export const FloatingCloud = React.memo(({ consejos, usuarioId, consejosActivados = true, onMostrar, onUtil }: FloatingCloudProps) => {
  const [consejoActual, setConsejoActual] = useState<Consejo | null>(null);
  const [mostrar, setMostrar] = useState(false);
  const [pausada, setPausada] = useState(false);
  const [utiles, setUtiles] = useState<Set<string>>(new Set());
  const [descartados, setDescartados] = useState<Set<string>>(new Set());
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!usuarioId || !consejosActivados || consejos.length === 0 || pausada) return;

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
  }, [consejos, usuarioId, consejosActivados, utiles, descartados, pausada, tick]);

  if (!mostrar || !consejoActual) {
    return null;
  }

  const consejo = consejoActual;

  return (
    <div
      className="rounded-2xl border border-line bg-accent/60 px-4 py-3"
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
