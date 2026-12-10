import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Priority, Task } from '../../types';
import { formatShortDate, isOverdue, todayISO } from '../../utils/date';
import { PriorityCheckbox } from '../common/PriorityCheckbox';

interface QuadrantMeta {
  id: 'q1' | 'q2' | 'q3' | 'q4';
  roman: string;
  title: string;
  color: string;
  targetPriority: Priority;
}

const QUADRANTS: QuadrantMeta[] = [
  {
    id: 'q1',
    roman: 'I',
    title: 'Urgent & Important',
    color: '#E04F5F',
    targetPriority: 5,
  },
  {
    id: 'q2',
    roman: 'II',
    title: 'Not Urgent & Important',
    color: '#F5A623',
    targetPriority: 3,
  },
  {
    id: 'q3',
    roman: 'III',
    title: 'Urgent & Unimportant',
    color: '#4772FA',
    targetPriority: 1,
  },
  {
    id: 'q4',
    roman: 'IV',
    title: 'Not Urgent & Unimportant',
    color: '#20C997',
    targetPriority: 0,
  },
];

export const EisenhowerMatrixView: React.FC = () => {
  const {
    state,
    createTask,
    updateTask,
    toggleTaskComplete,
    selectTask,
    setListTarget,
    pushToast,
  } = useApp();

  const [showCompleted, setShowCompleted] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const today = todayISO();

  const tasksByQuadrant = useMemo(() => {
    const active = state.tasks.filter(
      (t) => !t.deleted && (showCompleted || !t.completed)
    );
    const map: Record<'q1' | 'q2' | 'q3' | 'q4', Task[]> = {
      q1: [],
      q2: [],
      q3: [],
      q4: [],
    };
    for (const t of active) {
      if (t.priority === 5) map.q1.push(t);
      else if (t.priority === 3) map.q2.push(t);
      else if (t.priority === 1) map.q3.push(t);
      else map.q4.push(t);
    }
    return map;
  }, [state.tasks, showCompleted]);

  const handleDropQuadrant = (quad: QuadrantMeta) => {
    if (!draggingId) return;
    updateTask(draggingId, {
      priority: quad.targetPriority,
      ...(quad.id === 'q1' && !state.tasks.find((t) => t.id === draggingId)?.dueDate
        ? { dueDate: today }
        : {}),
    });
    pushToast(`Moved task to ${quad.title}`);
    setDraggingId(null);
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[var(--bg-main)] overflow-hidden">
      {/* Header */}
      <header className="h-12 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
        <h1 className="text-[17px] font-semibold">Eisenhower Matrix</h1>
        <button
          type="button"
          onClick={() => setShowCompleted((v) => !v)}
          title={showCompleted ? 'Hide completed' : 'Show completed'}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
        >
          {showCompleted ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{showCompleted ? 'Showing Completed' : 'Hide Completed'}</span>
        </button>
      </header>

      {/* 2x2 Quadrant Grid */}
      <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-2 grid-rows-2 gap-3.5 overflow-y-auto">
        {QUADRANTS.map((quad) => {
          const items = tasksByQuadrant[quad.id];
          return (
            <section
              key={quad.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropQuadrant(quad)}
              className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col overflow-hidden min-h-[240px]"
            >
              {/* Quadrant Title */}
              <div className="px-4 py-3 flex items-center justify-between border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: quad.color }}
                  >
                    {quad.roman}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: quad.color }}>
                    {quad.title}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {items.length}
                </span>
              </div>

              {/* Tasks Inside Quadrant */}
              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
                {items.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)] py-8">
                    No Tasks
                  </div>
                ) : (
                  items.map((t) => {
                    const listObj = state.lists.find((l) => l.id === t.listId);
                    const overdue = isOverdue(t.dueDate, t.completed);
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDraggingId(t.id)}
                        onDragEnd={() => setDraggingId(null)}
                        onClick={() => {
                          setListTarget(t.listId || 'inbox');
                          selectTask(t.id);
                        }}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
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
                              t.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {t.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-[11px]">
                          {t.dueDate && (
                            <span
                              className={
                                overdue
                                  ? 'text-[var(--priority-high)]'
                                  : 'text-[var(--accent-text)]'
                              }
                            >
                              {formatShortDate(t.dueDate)}
                            </span>
                          )}
                          <span className="text-[var(--text-muted)] truncate max-w-[90px]">
                            {listObj ? `${listObj.emoji || ''} ${listObj.name}` : '📥 Inbox'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Add inside Quadrant */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = (drafts[quad.id] || '').trim();
                  if (!val) return;
                  createTask({
                    title: val,
                    priority: quad.targetPriority,
                    dueDate: quad.id === 'q1' ? today : undefined,
                    listId: 'inbox',
                  });
                  setDrafts((prev) => ({ ...prev, [quad.id]: '' }));
                }}
                className="px-3 py-2 border-t border-[var(--border-subtle)] flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={drafts[quad.id] || ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [quad.id]: e.target.value }))}
                  placeholder={`Add to ${quad.title}...`}
                  className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
};
