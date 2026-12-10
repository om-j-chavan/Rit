import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { CountdownItem } from '../../types';
import { daysDifference, formatFullDate, todayISO } from '../../utils/date';

const CD_EMOJIS = ['🎯', '🚀', '✈️', '🎂', '🎆', '🎓', '⏳', '💍', '🏖️', '✅'];
const CD_COLORS = ['#4772FA', '#20C997', '#F5A623', '#E04F5F', '#8B5CF6'];

export const CountdownView: React.FC = () => {
  const { state, addCountdown, updateCountdown, deleteCountdown } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState('#4772FA');
  const [targetDate, setTargetDate] = useState(todayISO());

  const cycleDisplayMode = (item: CountdownItem) => {
    const order: CountdownItem['displayMode'][] = ['days', 'weeks', 'hours'];
    const next = order[(order.indexOf(item.displayMode) + 1) % order.length];
    updateCountdown(item.id, { displayMode: next });
  };

  const formatCountdownDisplay = (item: CountdownItem): { main: string; sub: string } => {
    const diff = daysDifference(item.targetDate);
    const formattedDate = formatFullDate(item.targetDate);

    if (diff === 0) {
      return { main: 'Today', sub: formattedDate };
    }

    const abs = Math.abs(diff);
    const prefix = diff > 0 ? 'Days until' : 'Days since';

    if (item.displayMode === 'weeks') {
      const weeks = Math.floor(abs / 7);
      const rem = abs % 7;
      return {
        main: weeks > 0 ? `${weeks}w ${rem}d` : `${rem}d`,
        sub: `${diff > 0 ? 'Until' : 'Since'} ${formattedDate}`,
      };
    }

    if (item.displayMode === 'hours') {
      return {
        main: `${abs * 24}h`,
        sub: `${diff > 0 ? 'Hours until' : 'Hours since'} ${formattedDate}`,
      };
    }

    return {
      main: String(abs),
      sub: `${prefix} ${formattedDate}`,
    };
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetDate) return;
    addCountdown({
      title: title.trim(),
      emoji,
      color,
      targetDate,
      displayMode: 'days',
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[var(--bg-main)] overflow-hidden">
      <header className="h-12 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
        <h1 className="text-[17px] font-semibold">Countdown</h1>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          title="Add Countdown"
          aria-label="Add Countdown"
          className="p-1.5 rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {state.countdowns.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <span className="text-4xl mb-3">⏳</span>
            <p className="text-sm font-medium">Track important dates and milestones</p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-4 px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium cursor-pointer"
            >
              + New Countdown
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl">
            {state.countdowns.map((item) => {
              const display = formatCountdownDisplay(item);
              return (
                <div
                  key={item.id}
                  onClick={() => cycleDisplayMode(item)}
                  title="Tap the date card to switch formats (Days / Weeks / Hours)"
                  className="group relative p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 transition-all cursor-pointer flex flex-col items-center text-center"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteCountdown(item.id);
                    }}
                    title="Delete countdown"
                    className="opacity-0 group-hover:opacity-100 absolute top-3 right-3 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--priority-high)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2 mb-4">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-sm"
                      style={{ backgroundColor: `${item.color}28` }}
                    >
                      {item.emoji}
                    </span>
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                  </div>

                  <div className="text-4xl font-serif font-semibold text-[var(--accent-text)] tabular-nums mb-3">
                    {display.main}
                  </div>

                  <div className="text-[11.5px] text-[var(--text-muted)]">{display.sub}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">New Countdown</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Title</label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Launch Day, Vacation"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Target Date</label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                />
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Icon</label>
                <div className="flex flex-wrap gap-1.5">
                  {CD_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm cursor-pointer ${
                        emoji === em
                          ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                          : 'bg-[var(--bg-surface)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Accent</label>
                <div className="flex gap-2">
                  {CD_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-5 h-5 rounded-full cursor-pointer ${
                        color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-elevated)]' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                Add Countdown
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
