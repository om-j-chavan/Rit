import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { formatShortDate } from '../../utils/date';
import { PriorityCheckbox } from '../common/PriorityCheckbox';

type SearchTab = 'all' | 'task' | 'list';

export const SearchModal: React.FC = () => {
  const { state, searchOpen, setSearchOpen, setListTarget, selectTask, toggleTaskComplete } =
    useApp();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');

  const trimmed = query.trim().toLowerCase();

  const matchingLists = useMemo(() => {
    if (!trimmed || tab === 'task') return [];
    return state.lists.filter((l) => l.name.toLowerCase().includes(trimmed));
  }, [state.lists, trimmed, tab]);

  const matchingTasks = useMemo(() => {
    if (!trimmed || tab === 'list') return [];
    return state.tasks
      .filter(
        (t) =>
          !t.deleted &&
          (t.title.toLowerCase().includes(trimmed) ||
            t.description.toLowerCase().includes(trimmed) ||
            t.tags.some((tg) => tg.toLowerCase().includes(trimmed)))
      )
      .slice(0, 30);
  }, [state.tasks, trimmed, tab]);

  if (!searchOpen) return null;

  return (
    <div
      onClick={() => setSearchOpen(false)}
      className="fixed inset-0 z-50 bg-black/55 flex items-start justify-center pt-[12vh] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Global Search"
        className="w-full max-w-xl rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Blue-Underlined Search Input */}
        <div className="px-4 py-3 border-b-2 border-[var(--accent)] flex items-center gap-3">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, notes, tags, or lists..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="px-4 py-2.5 flex items-center gap-2 border-b border-[var(--border-subtle)] text-xs">
          {(
            [
              ['all', 'All'],
              ['task', 'Task'],
              ['list', 'List'],
            ] as Array<[SearchTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Results / Empty State */}
        <div className="max-h-96 overflow-y-auto p-3">
          {!trimmed ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <span className="text-4xl mb-3">🔭</span>
              <p className="text-xs text-[var(--text-muted)]">Enter keywords to search</p>
            </div>
          ) : matchingLists.length === 0 && matchingTasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              No results found for &quot;{query}&quot;
            </div>
          ) : (
            <div className="space-y-3">
              {matchingLists.length > 0 && (
                <div>
                  <div className="px-2 mb-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Lists
                  </div>
                  <div className="space-y-0.5">
                    {matchingLists.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setListTarget(l.id);
                          setSearchOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-left text-xs hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <span>{l.emoji || '📋'}</span>
                        <span className="font-medium">{l.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingTasks.length > 0 && (
                <div>
                  <div className="px-2 mb-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Tasks
                  </div>
                  <div className="space-y-0.5">
                    {matchingTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => {
                          setListTarget(t.listId || 'inbox');
                          selectTask(t.id);
                          setSearchOpen(false);
                        }}
                        className="px-3 py-2 rounded-lg flex items-center justify-between gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PriorityCheckbox
                            priority={t.priority}
                            completed={t.completed}
                            size="sm"
                            onToggle={(e) => {
                              e.stopPropagation();
                              toggleTaskComplete(t.id);
                            }}
                          />
                          <span
                            className={`truncate ${
                              t.completed ? 'line-through text-[var(--text-muted)]' : ''
                            }`}
                          >
                            {t.title}
                          </span>
                        </div>
                        {t.dueDate && (
                          <span className="text-[11px] text-[var(--accent-text)] shrink-0">
                            {formatShortDate(t.dueDate)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
