import React from 'react';

interface BloqueTimeline {
  hora: string; // "HH:00"
  duracionMin: number;
  tipo: 'despertar' | 'sueño' | 'estudio' | 'hábito' | 'libre';
  label: string;
  color: string;
}

interface TimelineProps {
  horaDespertar: number;
  horaDormir: number;
  bloques: BloqueTimeline[];
}

export const TimelineView = React.memo(({ horaDespertar, horaDormir, bloques }: TimelineProps) => {
  const inicio = Math.floor(horaDespertar);
  const fin = Math.ceil(horaDormir);
  const horas: number[] = [];
  for (let h = inicio; h <= fin && h <= 23; h++) {
    horas.push(h);
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="mb-2 flex justify-between text-xs text-muted">
        <span>Hora</span>
        <span>Actividad</span>
      </div>

      <div className="h-64 space-y-2 overflow-y-auto">
        {horas.map((hora) => {
          const bloque = bloques.find((b) => b.hora === `${hora}:00`);

          return (
            <div
              key={hora}
              className="flex items-center rounded-lg px-3 py-1.5 text-[11px]"
              style={{
                background: bloque?.color || 'transparent',
                width: bloque ? `${Math.min(100, (bloque.duracionMin / 60) * 100)}%` : '100%',
              }}
            >
              <span className="mr-2 w-9 shrink-0 text-right font-medium text-muted">{hora}:00</span>
              {bloque ? (
                <span className="truncate font-medium text-ink">{bloque.label}</span>
              ) : (
                <span className="text-muted/60">Libre</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

TimelineView.displayName = 'TimelineView';
