import React from 'react';
import { Check } from 'lucide-react';
import { Priority } from '../../types';

interface PriorityCheckboxProps {
  priority: Priority;
  completed: boolean;
  onToggle: (e: React.MouseEvent) => void;
  size?: 'sm' | 'md';
  title?: string;
}

export function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case 5:
      return 'var(--priority-high)';
    case 3:
      return 'var(--priority-medium)';
    case 1:
      return 'var(--priority-low)';
    default:
      return 'var(--priority-none)';
  }
}

export function getPriorityLabel(priority: Priority): string {
  switch (priority) {
    case 5:
      return 'High';
    case 3:
      return 'Medium';
    case 1:
      return 'Low';
    default:
      return 'None';
  }
}

export const PriorityCheckbox: React.FC<PriorityCheckboxProps> = ({
  priority,
  completed,
  onToggle,
  size = 'md',
  title = 'Toggle completion',
}) => {
  const color = getPriorityColor(priority);
  const dim = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={onToggle}
      title={title}
      aria-label={completed ? 'Mark task incomplete' : 'Mark task complete'}
      aria-pressed={completed}
      className={`${dim} rounded-[4px] border-[1.75px] flex items-center justify-center shrink-0 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40`}
      style={{
        borderColor: completed ? 'var(--text-muted)' : color,
        backgroundColor: completed
          ? 'var(--text-muted)'
          : priority > 0
            ? `${color}15`
            : 'transparent',
      }}
    >
      {completed && <Check className="w-3 h-3 text-white stroke-[2.75]" />}
    </button>
  );
};
