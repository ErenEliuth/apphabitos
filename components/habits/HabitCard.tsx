import React from 'react';
import { Check } from 'lucide-react';
import { HabitIcon } from '@/components/ui/HabitIcon';

interface HabitCardProps {
  name: string;
  estimatedDuration: number;
  isCompleted?: boolean;
  onToggle?: () => void;
  /** Si es true, el boton envia el formulario que lo contiene (sin JS). */
  submit?: boolean;
  icon?: string;
  color?: string;
}

export const HabitCard = React.memo(
  ({
    name,
    estimatedDuration,
    isCompleted = false,
    onToggle,
    submit = false,
    icon = '📌',
    color = '#10B981',
  }: HabitCardProps) => {
    return (
      <button
        type={submit ? 'submit' : 'button'}
        onClick={onToggle}
        aria-pressed={isCompleted}
        aria-label={`${name}${isCompleted ? ', completado' : ''}`}
        className="group flex min-h-[56px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-neutral-50 active:scale-[0.99] motion-reduce:transition-none"
      >
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
          style={{ backgroundColor: `${color}1A` }}
        >
          <HabitIcon icono={icon} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate text-[15px] font-medium tracking-[-0.01em] ${
              isCompleted ? 'text-muted' : 'text-ink'
            }`}
          >
            {name}
          </span>
          <span className="block text-[13px] text-muted">{estimatedDuration} min</span>
        </span>
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[13px] leading-none transition ${
            isCompleted
              ? 'animate-pop border-primary bg-primary text-white'
              : 'border-line text-transparent group-hover:border-muted/50'
          }`}
        >
          <Check size={14} strokeWidth={3} aria-hidden="true" />
        </span>
      </button>
    );
  },
);

HabitCard.displayName = 'HabitCard';
