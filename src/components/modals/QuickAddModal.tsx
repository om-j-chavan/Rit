import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { parseTaskInput } from '../../utils/nlp';
import { formatShortDate } from '../../utils/date';
import { getPriorityColor, getPriorityLabel } from '../common/PriorityCheckbox';

export const QuickAddModal: React.FC = () => {
  const { state, quickAddOpen, setQuickAddOpen, createTask, selectTask, setListTarget, pushToast } =
    useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [listId, setListId] = useState('inbox');

  const parsed = useMemo(
    () => parseTaskInput(title, state.settings.smartDateParsing),
    [title, state.settings.smartDateParsing]
  );

  if (!quickAddOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const task = createTask({
      title: parsed.cleanTitle,
      description,
      listId,
      dueDate: parsed.dueDate,
      dueTime: parsed.dueTime,
      priority: parsed.priority ?? 0,
      repeat: parsed.repeat || 'none',
      tags: parsed.tags,
    });
    setTitle('');
    setDescription('');
    setQuickAddOpen(false);
    setListTarget(listId);
    selectTask(task.id);
    pushToast(`Added "${task.title}"`);
  };

  return (
    <div
      onClick={() => setQuickAddOpen(false)}
      className="fixed inset-0 z-50 bg-black/55 flex items-start justify-center pt-[16vh] p-4"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-4 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Quick Add Task</span>
          <button
            type="button"
            onClick={() => setQuickAddOpen(false)}
            className="text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          type="text"
          autoFocus
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What would you like to do? (e.g. Demo tomorrow 10am !high #work)"
          className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--accent)] focus:outline-none"
        />

        {parsed.matchedSpans.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {parsed.dueDate && (
              <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                📅 {formatShortDate(parsed.dueDate)} {parsed.dueTime || ''}
              </span>
            )}
            {parsed.priority !== undefined && parsed.priority > 0 && (
              <span
                className="px-2 py-0.5 rounded"
                style={{
                  backgroundColor: `${getPriorityColor(parsed.priority)}20`,
                  color: getPriorityColor(parsed.priority),
                }}
              >
                ⚑ {getPriorityLabel(parsed.priority)}
              </span>
            )}
            {parsed.tags.map((tg) => (
              <span key={tg} className="px-2 py-0.5 rounded bg-[var(--bg-surface)]">
                #{tg}
              </span>
            ))}
          </div>
        )}

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] resize-none focus:outline-none"
        />

        <div className="flex items-center justify-between pt-1">
          <select
            value={listId}
            onChange={(e) => setListId(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          >
            <option value="inbox">📥 Inbox</option>
            {state.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.emoji || '📋'} {l.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
          >
            Add Task
          </button>
        </div>
      </form>
    </div>
  );
};
