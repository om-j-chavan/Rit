import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl text-sm text-[var(--text-primary)] animate-fade-in"
        >
          <span className="truncate max-w-[280px]">{toast.message}</span>
          {toast.undoLabel && toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast(toast.id);
              }}
              className="text-[var(--accent-text)] font-medium hover:underline cursor-pointer"
            >
              {toast.undoLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
