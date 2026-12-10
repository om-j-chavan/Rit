import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  PanelLeft,
  Plus,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Task } from '../../types';
import {
  addDaysISO,
  formatMonthYear,
  formatShortDate,
  getMonthGrid,
  getWeekDates,
  toISODate,
  todayISO,
} from '../../utils/date';
import { getPriorityColor, PriorityCheckbox } from '../common/PriorityCheckbox';

type CalMode = 'month' | 'week' | 'day' | 'agenda';

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06:00 - 21:00

export const CalendarView: React.FC = () => {
  const {
    state,
    createTask,
    updateTask,
    toggleTaskComplete,
    selectTask,
    setListTarget,
    pushToast,
  } = useApp();

  const [calMode, setCalMode] = useState<CalMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [showDrawer, setShowDrawer] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  // Quick Add scheduled task modal
  const [modalDate, setModalDate] = useState<string | null>(null);
  const [modalTime, setModalTime] = useState<string>('09:00');
  const [modalTitle, setModalTitle] = useState('');

  const today = todayISO();

  const visibleTasks = useMemo(() => {
    return state.tasks.filter(
      (t) => !t.deleted && (showCompleted || !t.completed)
    );
  }, [state.tasks, showCompleted]);

  const unscheduledTasks = useMemo(
    () => visibleTasks.filter((t) => !t.dueDate),
    [visibleTasks]
  );

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const t of visibleTasks) {
      if (!t.dueDate) continue;
      if (!map[t.dueDate]) map[t.dueDate] = [];
      map[t.dueDate].push(t);
    }
    return map;
  }, [visibleTasks]);

  const weekStartsOn = state.settings.weekStartsOn;
  const weekdayLabels =
    weekStartsOn === 1
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const monthCells = useMemo(
    () => getMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth(), weekStartsOn),
    [anchorDate, weekStartsOn]
  );

  const weekDays = useMemo(
    () => getWeekDates(anchorDate, weekStartsOn),
    [anchorDate, weekStartsOn]
  );

  const stepPeriod = (dir: -1 | 1) => {
    const next = new Date(anchorDate);
    if (calMode === 'month') next.setMonth(next.getMonth() + dir);
    else if (calMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setAnchorDate(next);
  };

  const handleScheduleDrop = (dateISO: string, time?: string) => {
    if (!draggingTaskId) return;
    updateTask(draggingTaskId, {
      dueDate: dateISO,
      startDate: dateISO,
      ...(time ? { dueTime: time } : {}),
    });
    pushToast(`Scheduled on ${formatShortDate(dateISO)}${time ? ` at ${time}` : ''}`);
    setDraggingTaskId(null);
  };

  const handleCreateScheduled = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTitle.trim() || !modalDate) return;
    createTask({
      title: modalTitle.trim(),
      dueDate: modalDate,
      dueTime: modalTime || undefined,
      durationMinutes: 60,
      listId: 'inbox',
    });
    setModalTitle('');
    setModalDate(null);
  };

  const openTaskInList = (task: Task) => {
    setListTarget(task.listId || 'inbox');
    selectTask(task.id);
  };

  const agendaDays = useMemo(() => {
    const arr: string[] = [];
    const base = toISODate(anchorDate);
    for (let i = 0; i < 14; i++) {
      arr.push(addDaysISO(base, i));
    }
    return arr;
  }, [anchorDate]);

  return (
    <div className="flex-1 h-full flex bg-[var(--bg-main)] overflow-hidden">
      {/* Unscheduled Tasks Drawer (for drag-and-drop time blocking) */}
      {showDrawer && (
        <aside className="w-60 shrink-0 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] flex flex-col">
          <div className="h-12 px-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Unscheduled ({unscheduledTasks.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {unscheduledTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                All tasks are scheduled!
              </div>
            ) : (
              unscheduledTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => setDraggingTaskId(task.id)}
                  onDragEnd={() => setDraggingTaskId(null)}
                  className="p-2 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] flex items-start gap-2 cursor-grab active:cursor-grabbing"
                >
                  <div className="mt-0.5">
                    <PriorityCheckbox
                      priority={task.priority}
                      completed={task.completed}
                      size="sm"
                      onToggle={() => toggleTaskComplete(task.id)}
                    />
                  </div>
                  <span className="text-xs text-[var(--text-primary)] leading-snug line-clamp-2">
                    {task.title}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      {/* Main Calendar Canvas */}
      <div className="flex-1 min-w-0 h-full flex flex-col">
        {/* Header Bar */}
        <header className="h-12 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDrawer((v) => !v)}
              title="Toggle Unscheduled Tasks Drawer"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <h1 className="text-[17px] font-semibold">
              {calMode === 'day'
                ? anchorDate.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'long',
                    day: 'numeric',
                  })
                : formatMonthYear(anchorDate)}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setModalDate(today);
                setModalTime('09:00');
              }}
              title="Add scheduled task"
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>

            <div className="flex items-center bg-[var(--bg-surface)] rounded-lg p-0.5 text-xs">
              {(['month', 'week', 'day', 'agenda'] as CalMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCalMode(m)}
                  className={`px-2.5 py-1 rounded-md capitalize transition-colors cursor-pointer ${
                    calMode === m
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)] font-medium shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex items-center bg-[var(--bg-surface)] rounded-lg border border-[var(--border-subtle)] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => stepPeriod(-1)}
                aria-label="Previous period"
                className="p-1.5 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(new Date())}
                className="px-2.5 py-1 hover:bg-[var(--bg-surface-hover)] font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => stepPeriod(1)}
                aria-label="Next period"
                className="p-1.5 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCompleted((v) => !v)}
              title={showCompleted ? 'Hide completed' : 'Show completed'}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              {showCompleted ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* MONTH VIEW */}
        {calMode === 'month' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)]">
              {weekdayLabels.map((lbl) => (
                <div key={lbl} className="px-2.5 py-1.5 text-center border-r border-[var(--border-subtle)] last:border-r-0">
                  {lbl}
                </div>
              ))}
            </div>

            <div className="flex-1 grid grid-cols-7 grid-rows-6 overflow-hidden">
              {monthCells.map((cellDate) => {
                const iso = toISODate(cellDate);
                const isCurrentMonth = cellDate.getMonth() === anchorDate.getMonth();
                const isT = iso === today;
                const dayTasks = tasksByDate[iso] || [];

                return (
                  <div
                    key={iso}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleScheduleDrop(iso)}
                    onClick={() => {
                      setModalDate(iso);
                      setModalTime('09:00');
                    }}
                    className={`min-w-0 border-r border-b border-[var(--border-subtle)] p-1.5 flex flex-col overflow-hidden cursor-pointer hover:bg-[var(--bg-surface-hover)]/40 transition-colors ${
                      isCurrentMonth ? '' : 'opacity-45'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-[11px] w-5 h-5 rounded-full flex items-center justify-center font-medium tabular-nums ${
                          isT
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {cellDate.getDate()}
                      </span>
                      {dayTasks.length > 3 && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          +{dayTasks.length - 3}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 overflow-y-auto flex-1">
                      {dayTasks.slice(0, 4).map((t) => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDraggingTaskId(t.id);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openTaskInList(t);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[11px] truncate flex items-center gap-1 ${
                            t.completed ? 'line-through opacity-55' : ''
                          }`}
                          style={{
                            backgroundColor:
                              t.priority > 0
                                ? `${getPriorityColor(t.priority)}22`
                                : 'var(--accent-soft)',
                            borderLeft: `2px solid ${
                              t.priority > 0 ? getPriorityColor(t.priority) : 'var(--accent)'
                            }`,
                          }}
                        >
                          {t.dueTime && (
                            <span className="text-[10px] opacity-75 tabular-nums shrink-0">
                              {t.dueTime}
                            </span>
                          )}
                          <span className="truncate">{t.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* WEEK VIEW */}
        {calMode === 'week' && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Day Header + All-day Row */}
            <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border-subtle)] sticky top-0 bg-[var(--bg-main)] z-10">
              <div className="border-r border-[var(--border-subtle)] p-2 text-[10px] text-[var(--text-muted)]">
                All Day
              </div>
              {weekDays.map((d) => {
                const iso = toISODate(d);
                const isT = iso === today;
                const allDay = (tasksByDate[iso] || []).filter((t) => !t.dueTime);
                return (
                  <div
                    key={iso}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleScheduleDrop(iso)}
                    className="min-w-0 overflow-hidden border-r border-[var(--border-subtle)] last:border-r-0 p-1.5 min-h-[58px]"
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span
                        className={`text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold ${
                          isT ? 'bg-[var(--accent)] text-white' : ''
                        }`}
                      >
                        {d.getDate()}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {allDay.map((t) => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDraggingTaskId(t.id)}
                          onClick={() => openTaskInList(t)}
                          className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10.5px] truncate cursor-pointer"
                        >
                          {t.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hourly Grid */}
            <div className="flex-1">
              {HOURS.map((hr) => {
                const timeStr = `${String(hr).padStart(2, '0')}:00`;
                return (
                  <div
                    key={hr}
                    className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border-subtle)] min-h-[52px]"
                  >
                    <div className="border-r border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-muted)] text-right tabular-nums">
                      {timeStr}
                    </div>
                    {weekDays.map((d) => {
                      const iso = toISODate(d);
                      const slotTasks = (tasksByDate[iso] || []).filter(
                        (t) => t.dueTime && parseInt(t.dueTime.split(':')[0], 10) === hr
                      );
                      return (
                        <div
                          key={iso}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleScheduleDrop(iso, timeStr)}
                          onClick={() => {
                            setModalDate(iso);
                            setModalTime(timeStr);
                          }}
                          className="min-w-0 overflow-hidden border-r border-[var(--border-subtle)] last:border-r-0 p-1 hover:bg-[var(--bg-surface-hover)]/40 cursor-pointer space-y-1"
                        >
                          {slotTasks.map((t) => (
                            <div
                              key={t.id}
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDraggingTaskId(t.id);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                openTaskInList(t);
                              }}
                              title={`${t.dueTime} ${t.title}`}
                              className="w-full px-1.5 py-1 rounded text-[11px] bg-[var(--accent)] text-white truncate shadow-sm block"
                            >
                              <span className="opacity-85 mr-1">{t.dueTime}</span>
                              {t.title}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* DAY VIEW */}
        {calMode === 'day' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {(() => {
              const iso = toISODate(anchorDate);
              const allDay = (tasksByDate[iso] || []).filter((t) => !t.dueTime);
              return (
                <>
                  {allDay.length > 0 && (
                    <div className="mb-3 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                      <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                        All Day
                      </div>
                      <div className="space-y-1">
                        {allDay.map((t) => (
                          <div
                            key={t.id}
                            onClick={() => openTaskInList(t)}
                            className="flex items-center gap-2 text-xs py-1 cursor-pointer hover:text-[var(--accent-text)]"
                          >
                            <PriorityCheckbox
                              priority={t.priority}
                              completed={t.completed}
                              size="sm"
                              onToggle={(e) => {
                                e.stopPropagation();
                                toggleTaskComplete(t.id);
                              }}
                            />
                            <span>{t.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {HOURS.map((hr) => {
                    const timeStr = `${String(hr).padStart(2, '0')}:00`;
                    const slotTasks = (tasksByDate[iso] || []).filter(
                      (t) => t.dueTime && parseInt(t.dueTime.split(':')[0], 10) === hr
                    );
                    return (
                      <div
                        key={hr}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleScheduleDrop(iso, timeStr)}
                        onClick={() => {
                          setModalDate(iso);
                          setModalTime(timeStr);
                        }}
                        className="flex gap-3 py-2 px-2 border-b border-[var(--border-subtle)] min-h-[48px] hover:bg-[var(--bg-surface-hover)]/40 cursor-pointer"
                      >
                        <div className="w-14 text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                          {timeStr}
                        </div>
                        <div className="flex-1 space-y-1">
                          {slotTasks.map((t) => (
                            <div
                              key={t.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openTaskInList(t);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border-l-2 border-[var(--accent)] text-xs flex items-center justify-between"
                            >
                              <span className="font-medium">{t.title}</span>
                              <span className="text-[var(--text-muted)]">{t.dueTime}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        )}

        {/* AGENDA VIEW */}
        {calMode === 'agenda' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {agendaDays.map((iso) => {
              const items = tasksByDate[iso] || [];
              if (items.length === 0) return null;
              return (
                <div
                  key={iso}
                  className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4"
                >
                  <div className="text-xs font-semibold text-[var(--accent-text)] mb-2">
                    {formatShortDate(iso)} — {iso}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => openTaskInList(t)}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <PriorityCheckbox
                            priority={t.priority}
                            completed={t.completed}
                            size="sm"
                            onToggle={(e) => {
                              e.stopPropagation();
                              toggleTaskComplete(t.id);
                            }}
                          />
                          <span className={t.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                            {t.title}
                          </span>
                        </div>
                        {t.dueTime && (
                          <span className="text-[var(--text-muted)] tabular-nums">{t.dueTime}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Scheduled Task Modal */}
      {modalDate && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateScheduled}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Schedule Task</h3>
              <button
                type="button"
                onClick={() => setModalDate(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                autoFocus
                required
                value={modalTitle}
                onChange={(e) => setModalTitle(e.target.value)}
                placeholder="What would you like to schedule?"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1">Date</label>
                  <input
                    type="date"
                    value={modalDate}
                    onChange={(e) => setModalDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--text-muted)] mb-1">Time</label>
                  <input
                    type="time"
                    value={modalTime}
                    onChange={(e) => setModalTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalDate(null)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
