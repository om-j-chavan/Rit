import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppContext';

const SHORTCUTS = [
  ['Ctrl / Cmd + K', 'Open Global Search'],
  ['Q or Ctrl + Shift + A', 'Global Quick Add Task'],
  ['G then T', 'Jump to Today'],
  ['G then I', 'Jump to Inbox'],
  ['G then N', 'Jump to Next 7 Days'],
  ['G then A', 'Jump to All Tasks'],
  ['G then C', 'Open Calendar'],
  ['G then M', 'Open Eisenhower Matrix'],
  ['G then P', 'Open Pomodoro Timer'],
  ['G then H', 'Open Habit Tracker'],
  ['?', 'Show / Hide Shortcuts'],
  ['Esc', 'Close active modal'],
];

export const ShortcutsModal: React.FC = () => {
  const { shortcutsOpen, setShortcutsOpen } = useApp();
  if (!shortcutsOpen) return null;

  return (
    <div
      onClick={() => setShortcutsOpen(false)}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Keyboard Shortcuts"
        className="w-full max-w-md rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Keyboard Shortcuts & Tips</h2>
          <button
            type="button"
            onClick={() => setShortcutsOpen(false)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] text-xs">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="py-2 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">{desc}</span>
              <kbd className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-[11px]">
                {keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)] leading-relaxed">
          <strong>Smart Input Tip:</strong> Type natural dates (<code>tomorrow 3pm</code>,{' '}
          <code>every friday</code>), priorities (<code>!high</code>, <code>!medium</code>,{' '}
          <code>!low</code>), and tags (<code>#deep-work</code>) right in any Quick Add box.
        </div>
      </div>
    </div>
  );
};
