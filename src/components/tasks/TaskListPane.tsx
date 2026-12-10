import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  ChevronDown,
  ChevronRight,
  Columns3,
  Eye,
  EyeOff,
  FileText,
  Flag,
  GanttChart,
  List as ListIcon,
  MoreHorizontal,
  PanelLeft,
  Pin,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Priority, SortOption, Task, TaskViewMode } from '../../types';
import {
  addDaysISO,
  formatShortDate,
  isOverdue,
  isToday,
  isTomorrow,
  isWithinNext7Days,
  parseISODate,
  toISODate,
  todayISO,
} from '../../utils/date';
import { parseTaskInput } from '../../utils/nlp';
import { getPriorityColor, getPriorityLabel, PriorityCheckbox } from '../common/PriorityCheckbox';

export const TaskListPane: React.FC = () => {
  const {
    state,
    selection,
    toggleSidebar,
    selectTask,
    createTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    restoreTask,
    hardDeleteTask,
    emptyTrash,
    addSection,
    updateSection,
    updateList,
    startFocusForTask,
  } = useApp();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickFocused, setQuickFocused] = useState(false);
  const [quickDate, setQuickDate] = useState<string | undefined>(undefined);
  const [quickPriority, setQuickPriority] = useState<Priority | undefined>(undefined);
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('custom');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [smartViewMode, setSmartViewMode] = useState<TaskViewMode>('list');

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [kanbanDrafts, setKanbanDrafts] = useState<Record<string, string>>({});
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  const today = todayISO();

  const currentList = useMemo(
    () => state.lists.find((l) => l.id === selection.listTarget),
    [state.lists, selection.listTarget]
  );

  const viewMode: TaskViewMode = currentList ? currentList.viewMode : smartViewMode;

  const setViewMode = (mode: TaskViewMode) => {
    if (currentList) {
      updateList(currentList.id, { viewMode: mode });
    } else {
      setSmartViewMode(mode);
    }
  };

  const viewHeader = useMemo(() => {
    const t = selection.listTarget;
    if (t === 'today') return { title: 'Today', emoji: '📅' };
    if (t === 'tomorrow') return { title: 'Tomorrow', emoji: '🌅' };
    if (t === 'next7days') return { title: 'Next 7 Days', emoji: '🗓️' };
    if (t === 'inbox') return { title: 'Inbox', emoji: '📥' };
    if (t === 'all') return { title: 'All Tasks', emoji: '📚' };
    if (t === 'completed') return { title: 'Completed', emoji: '✅' };
    if (t === 'trash') return { title: 'Trash', emoji: '🗑️' };
    if (t.startsWith('tag:')) return { title: `#${t.slice(4)}`, emoji: '🏷️' };
    if (t.startsWith('filter:')) {
      const f = state.filters.find((item) => item.id === t.slice(7));
      return { title: f?.name || 'Filter', emoji: '⚡' };
    }
    if (currentList) return { title: currentList.name, emoji: currentList.emoji || '📋' };
    return { title: 'Tasks', emoji: '📋' };
  }, [selection.listTarget, currentList, state.filters]);

  // Filter tasks belonging to current target
  const filteredTasks = useMemo(() => {
    const t = selection.listTarget;
    if (t === 'trash') {
      return state.tasks.filter((task) => task.deleted);
    }
    if (t === 'completed') {
      return state.tasks.filter((task) => !task.deleted && task.completed);
    }

    let list = state.tasks.filter((task) => !task.deleted);
    if (t === 'today') {
      list = list.filter((task) => task.dueDate && (isToday(task.dueDate) || task.dueDate < today));
    } else if (t === 'tomorrow') {
      list = list.filter((task) => isTomorrow(task.dueDate));
    } else if (t === 'next7days') {
      list = list.filter((task) => isWithinNext7Days(task.dueDate) || (task.dueDate && task.dueDate < today));
    } else if (t === 'inbox') {
      list = list.filter((task) => task.listId === 'inbox');
    } else if (t === 'all') {
      // all non-deleted
    } else if (t.startsWith('tag:')) {
      const tagName = t.slice(4);
      list = list.filter((task) => task.tags.includes(tagName));
    } else if (t.startsWith('filter:')) {
      const f = state.filters.find((item) => item.id === t.slice(7));
      if (f) {
        list = list.filter((task) => {
          if (f.priorities?.length && !f.priorities.includes(task.priority)) return false;
          if (f.tags?.length && !f.tags.some((tg) => task.tags.includes(tg))) return false;
          if (f.listIds?.length && !f.listIds.includes(task.listId)) return false;
          return true;
        });
      }
    } else {
      list = list.filter((task) => task.listId === t);
    }

    // Sort
    return [...list].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (sortBy === 'priority') return b.priority - a.priority;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'dueDate') {
        const da = a.dueDate || '9999-12-31';
        const db = b.dueDate || '9999-12-31';
        return da.localeCompare(db);
      }
      if (sortBy === 'createdAt') return b.createdAt.localeCompare(a.createdAt);
      return a.order - b.order;
    });
  }, [state.tasks, state.filters, selection.listTarget, sortBy, today]);

  const activeTasks = useMemo(
    () => filteredTasks.filter((t) => !t.completed),
    [filteredTasks]
  );
  const completedTasks = useMemo(
    () => filteredTasks.filter((t) => t.completed),
    [filteredTasks]
  );

  // Live NLP preview for quick-add
  const parsedQuick = useMemo(
    () => parseTaskInput(quickTitle, state.settings.smartDateParsing),
    [quickTitle, state.settings.smartDateParsing]
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    const target = selection.listTarget;
    let defaultListId = 'inbox';
    let defaultDate = quickDate;
    let defaultTags = [...parsedQuick.tags];

    if (currentList) {
      defaultListId = currentList.id;
    } else if (target === 'today' && !defaultDate) {
      defaultDate = today;
    } else if (target === 'tomorrow' && !defaultDate) {
      defaultDate = addDaysISO(today, 1);
    } else if (target.startsWith('tag:')) {
      const tg = target.slice(4);
      if (!defaultTags.includes(tg)) defaultTags.push(tg);
    }

    const created = createTask({
      title: parsedQuick.cleanTitle,
      listId: defaultListId,
      dueDate: parsedQuick.dueDate || defaultDate,
      dueTime: parsedQuick.dueTime,
      priority: parsedQuick.priority ?? quickPriority ?? 0,
      repeat: parsedQuick.repeat || 'none',
      tags: defaultTags,
    });

    setQuickTitle('');
    setQuickDate(undefined);
    setQuickPriority(undefined);
    selectTask(created.id);
  };

  // Grouping logic for List View
  const sectionsForList = useMemo(() => {
    if (!currentList) return [];
    return state.sections
      .filter((s) => s.listId === currentList.id)
      .sort((a, b) => a.order - b.order);
  }, [state.sections, currentList]);

  type TaskGroup = { id: string; title: string; tasks: Task[]; isOverdueGroup?: boolean; isSection?: boolean };

  const groupedActive = useMemo((): TaskGroup[] => {
    const t = selection.listTarget;
    if (t === 'completed' || t === 'trash') {
      return [];
    }

    if (currentList && sectionsForList.length > 0) {
      const groups: TaskGroup[] = [];
      const unsectioned = activeTasks.filter((task) => !task.sectionId);
      if (unsectioned.length > 0) {
        groups.push({ id: 'unsectioned', title: 'Tasks', tasks: unsectioned });
      }
      sectionsForList.forEach((sec) => {
        const secTasks = activeTasks.filter((task) => task.sectionId === sec.id);
        groups.push({
          id: sec.id,
          title: sec.title,
          tasks: secTasks,
          isSection: true,
        });
      });
      return groups;
    }

    if (t === 'today' || t === 'next7days' || t === 'all') {
      const overdue = activeTasks.filter((task) => isOverdue(task.dueDate, task.completed));
      const todayTasks = activeTasks.filter((task) => task.dueDate === today);
      const upcoming = activeTasks.filter((task) => task.dueDate && task.dueDate > today);
      const noDate = activeTasks.filter((task) => !task.dueDate);
      const groups: TaskGroup[] = [];
      if (overdue.length > 0) groups.push({ id: 'overdue', title: 'Overdue', tasks: overdue, isOverdueGroup: true });
      if (todayTasks.length > 0) groups.push({ id: 'today-grp', title: 'Today', tasks: todayTasks });
      if (upcoming.length > 0) groups.push({ id: 'upcoming-grp', title: 'Upcoming', tasks: upcoming });
      if (noDate.length > 0) groups.push({ id: 'nodate-grp', title: 'No Date', tasks: noDate });
      return groups;
    }

    return [{ id: 'default-grp', title: '', tasks: activeTasks }];
  }, [selection.listTarget, currentList, sectionsForList, activeTasks, today]);

  const toggleGroupCollapse = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentList || !newSectionTitle.trim()) return;
    addSection(currentList.id, newSectionTitle.trim());
    setNewSectionTitle('');
    setAddingSection(false);
  };

  const renderTaskRow = (task: Task) => {
    const selected = selection.selectedTaskId === task.id;
    const overdue = isOverdue(task.dueDate, task.completed);
    const subDone = task.subtasks.filter((s) => s.completed).length;
    const subTotal = task.subtasks.length;
    const listObj = state.lists.find((l) => l.id === task.listId);

    return (
      <div
        key={task.id}
        draggable
        onDragStart={(e) => {
          setDraggingTaskId(task.id);
          e.dataTransfer.setData('text/task-id', task.id);
        }}
        onDragEnd={() => setDraggingTaskId(null)}
        onClick={() => selectTask(task.id)}
        className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg border-b border-[var(--border-subtle)] last:border-b-0 cursor-pointer transition-colors ${
          selected
            ? 'bg-[var(--bg-selected)]'
            : 'hover:bg-[var(--bg-surface-hover)]/70'
        }`}
      >
        <PriorityCheckbox
          priority={task.priority}
          completed={task.completed}
          onToggle={(e) => {
            e.stopPropagation();
            toggleTaskComplete(task.id);
          }}
        />

        <div className="flex-1 min-w-0 flex items-center gap-2">
          {task.pinned && (
            <Pin className="w-3 h-3 text-[var(--accent-text)] shrink-0 fill-current" />
          )}
          <span
            className={`text-[13.5px] truncate ${
              task.completed
                ? 'line-through text-[var(--text-muted)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {task.title}
          </span>

          {/* Subtask progress chip */}
          {subTotal > 0 && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)] tabular-nums shrink-0">
              {subDone}/{subTotal}
            </span>
          )}

          {/* Tags inline pills */}
          {task.tags.slice(0, 2).map((tg) => {
            const tagObj = state.tags.find((item) => item.name === tg);
            const color = tagObj?.color || '#4772FA';
            return (
              <span
                key={tg}
                className="text-[11px] px-1.5 py-0.5 rounded-full shrink-0 font-medium"
                style={{
                  backgroundColor: `${color}20`,
                  color,
                }}
              >
                #{tg}
              </span>
            );
          })}
        </div>

        {/* Right metadata */}
        <div className="flex items-center gap-2 shrink-0">
          {!currentList && listObj && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <span>{listObj.emoji}</span>
              <span className="max-w-[70px] truncate">{listObj.name}</span>
            </span>
          )}

          {task.repeat !== 'none' && (
            <Repeat className="w-3 h-3 text-[var(--text-muted)]" />
          )}

          {task.dueDate && (
            <span
              className={`text-[11.5px] tabular-nums ${
                overdue
                  ? 'text-[var(--priority-high)] font-medium'
                  : isToday(task.dueDate)
                    ? 'text-[var(--accent-text)] font-medium'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              {formatShortDate(task.dueDate)}
              {task.dueTime ? ` ${task.dueTime}` : ''}
            </span>
          )}

          {task.description && (
            <FileText className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-70" />
          )}

          {/* Hover Quick Actions */}
          <div className="hidden group-hover:flex items-center gap-1">
            {!task.completed && !task.deleted && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startFocusForTask(task.id);
                }}
                title="Start Pomodoro on task"
                className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                <Play className="w-3 h-3" />
              </button>
            )}
            {task.deleted ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    restoreTask(task.id);
                  }}
                  title="Restore task"
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    hardDeleteTask(task.id);
                  }}
                  title="Delete permanently"
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteTask(task.id);
                }}
                title="Move to Trash"
                className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Kanban Columns
  const kanbanColumns = useMemo(() => {
    if (currentList && sectionsForList.length > 0) {
      const cols = sectionsForList.map((s) => ({
        id: s.id,
        title: s.title,
        tasks: activeTasks.filter((t) => t.sectionId === s.id),
        kind: 'section' as const,
      }));
      const unsec = activeTasks.filter((t) => !t.sectionId);
      if (unsec.length > 0 || cols.length === 0) {
        cols.unshift({
          id: 'unsectioned',
          title: 'To Do',
          tasks: unsec,
          kind: 'section' as const,
        });
      }
      return cols;
    }

    // Group by Priority when no custom sections exist
    const prioGroups: Array<{ id: string; title: string; priority: Priority; tasks: Task[]; kind: 'priority' }> = [
      { id: 'p-5', title: 'High Priority', priority: 5, tasks: activeTasks.filter((t) => t.priority === 5), kind: 'priority' },
      { id: 'p-3', title: 'Medium Priority', priority: 3, tasks: activeTasks.filter((t) => t.priority === 3), kind: 'priority' },
      { id: 'p-1', title: 'Low Priority', priority: 1, tasks: activeTasks.filter((t) => t.priority === 1), kind: 'priority' },
      { id: 'p-0', title: 'No Priority', priority: 0, tasks: activeTasks.filter((t) => t.priority === 0), kind: 'priority' },
    ];
    return prioGroups;
  }, [currentList, sectionsForList, activeTasks]);

  const handleKanbanDrop = (colId: string, kind: 'section' | 'priority') => {
    if (!draggingTaskId) return;
    if (kind === 'section') {
      updateTask(draggingTaskId, { sectionId: colId === 'unsectioned' ? undefined : colId });
    } else {
      const prio = Number(colId.replace('p-', '')) as Priority;
      updateTask(draggingTaskId, { priority: prio });
    }
    setDraggingTaskId(null);
  };

  // Timeline 10-day window
  const timelineDays = useMemo(() => {
    const start = parseISODate(addDaysISO(today, -1));
    const arr: string[] = [];
    for (let i = 0; i < 10; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push(toISODate(d));
    }
    return arr;
  }, [today]);

  const isSpecialReadonly = selection.listTarget === 'completed' || selection.listTarget === 'trash';

  return (
    <section
      aria-label="Task workspace"
      className="flex-1 min-w-0 h-full bg-[var(--bg-main)] flex flex-col border-r border-[var(--border-subtle)]"
    >
      {/* Header Bar */}
      <header className="h-12 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            title={selection.sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <span className="text-lg leading-none">{viewHeader.emoji}</span>
          <h1 className="text-[17px] font-semibold tracking-tight truncate">
            {viewHeader.title}
          </h1>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {selection.listTarget === 'completed'
              ? completedTasks.length
              : selection.listTarget === 'trash'
                ? filteredTasks.length
                : activeTasks.length}
          </span>
        </div>

        <div className="flex items-center gap-1 relative">
          {selection.listTarget === 'trash' && filteredTasks.length > 0 && (
            <button
              type="button"
              onClick={emptyTrash}
              className="px-2.5 py-1 text-xs rounded-lg text-[var(--priority-high)] hover:bg-[var(--priority-high)]/10 font-medium cursor-pointer"
            >
              Empty Trash
            </button>
          )}

          {!isSpecialReadonly && (
            <>
              {/* View Switcher: List / Kanban / Timeline */}
              <div className="hidden sm:flex items-center bg-[var(--bg-surface)] rounded-lg p-0.5 mr-1">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="List View"
                  aria-label="List View"
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ListIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('kanban')}
                  title="Kanban Board View"
                  aria-label="Kanban Board View"
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'kanban'
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  title="Timeline View"
                  aria-label="Timeline View"
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === 'timeline'
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <GanttChart className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowSortMenu((v) => !v);
                    setShowMoreMenu(false);
                  }}
                  title="Sort tasks"
                  aria-label="Sort tasks"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
                {showSortMenu && (
                  <div className="absolute right-0 mt-1 w-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl py-1 z-40 text-xs">
                    {(
                      [
                        ['custom', 'Custom Order'],
                        ['dueDate', 'Due Date'],
                        ['priority', 'Priority'],
                        ['title', 'Title (A–Z)'],
                        ['createdAt', 'Recently Created'],
                      ] as Array<[SortOption, string]>
                    ).map(([opt, label]) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSortBy(opt);
                          setShowSortMenu(false);
                        }}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
                          sortBy === opt ? 'text-[var(--accent-text)] font-medium' : ''
                        }`}
                      >
                        <span>{label}</span>
                        {sortBy === opt && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* More Options Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu((v) => !v);
                    setShowSortMenu(false);
                  }}
                  title="View options"
                  aria-label="View options"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                {showMoreMenu && (
                  <div className="absolute right-0 mt-1 w-48 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl py-1 z-40 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCompleted((v) => !v);
                        setShowMoreMenu(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      {showCompleted ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>{showCompleted ? 'Hide Completed' : 'Show Completed'}</span>
                    </button>
                    {currentList && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSection(true);
                          setShowMoreMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Section</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* Quick Add Input Bar */}
      {!isSpecialReadonly && (
        <div className="px-4 pb-2 shrink-0">
          <form
            onSubmit={handleQuickAdd}
            className={`relative rounded-lg bg-[var(--bg-input)] border transition-colors ${
              quickFocused
                ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                : 'border-transparent hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center px-3 py-2 gap-2">
              <Plus className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              <input
                type="text"
                value={quickTitle}
                onFocus={() => setQuickFocused(true)}
                onBlur={() => setQuickFocused(false)}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={`Add task to "${viewHeader.title}" (try "tomorrow 3pm !high #deep-work")`}
                className="flex-1 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none min-w-0"
              />

              {/* Quick Date Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowDateDropdown((v) => !v);
                    setShowPriorityDropdown(false);
                  }}
                  title="Set due date"
                  className={`p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer flex items-center gap-1 text-xs ${
                    quickDate || parsedQuick.dueDate
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {(quickDate || parsedQuick.dueDate) && (
                    <span className="text-[11px]">
                      {formatShortDate(parsedQuick.dueDate || quickDate)}
                    </span>
                  )}
                </button>
                {showDateDropdown && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl py-1 z-40 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickDate(today);
                        setShowDateDropdown(false);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickDate(addDaysISO(today, 1));
                        setShowDateDropdown(false);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      Tomorrow
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickDate(addDaysISO(today, 7));
                        setShowDateDropdown(false);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      Next Week
                    </button>
                    <div className="px-3 py-1.5 border-t border-[var(--border-subtle)]">
                      <input
                        type="date"
                        value={quickDate || ''}
                        onChange={(e) => {
                          setQuickDate(e.target.value || undefined);
                          setShowDateDropdown(false);
                        }}
                        className="w-full text-xs bg-[var(--bg-input)] border border-[var(--border-strong)] rounded px-1.5 py-1"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Priority Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowPriorityDropdown((v) => !v);
                    setShowDateDropdown(false);
                  }}
                  title="Set priority"
                  className="p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  style={{
                    color: getPriorityColor(parsedQuick.priority ?? quickPriority ?? 0),
                  }}
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>
                {showPriorityDropdown && (
                  <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl py-1 z-40 text-xs">
                    {([5, 3, 1, 0] as Priority[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setQuickPriority(p);
                          setShowPriorityDropdown(false);
                        }}
                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" style={{ color: getPriorityColor(p) }} />
                        <span>{getPriorityLabel(p)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Live Smart NLP Highlight Chips */}
            {quickTitle.trim().length > 0 && parsedQuick.matchedSpans.length > 0 && (
              <div className="px-3 pb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[var(--text-muted)]">Detected:</span>
                {parsedQuick.dueDate && (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    📅 {formatShortDate(parsedQuick.dueDate)}
                    {parsedQuick.dueTime ? ` ${parsedQuick.dueTime}` : ''}
                  </span>
                )}
                {parsedQuick.repeat && parsedQuick.repeat !== 'none' && (
                  <span className="px-1.5 py-0.5 rounded bg-[#20C997]/15 text-[#20C997]">
                    🔁 {parsedQuick.repeat}
                  </span>
                )}
                {parsedQuick.priority !== undefined && parsedQuick.priority > 0 && (
                  <span
                    className="px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: `${getPriorityColor(parsedQuick.priority)}20`,
                      color: getPriorityColor(parsedQuick.priority),
                    }}
                  >
                    ⚑ {getPriorityLabel(parsedQuick.priority)}
                  </span>
                )}
                {parsedQuick.tags.map((tg) => (
                  <span
                    key={tg}
                    className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  >
                    #{tg}
                  </span>
                ))}
              </div>
            )}
          </form>

          {addingSection && currentList && (
            <form onSubmit={handleAddSection} className="mt-2 flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                placeholder="New section title..."
                className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddingSection(false)}
                className="px-2 py-1.5 text-xs text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      )}

      {/* Main Content Area by View Mode */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {/* Completed or Trash View */}
        {isSpecialReadonly ? (
          filteredTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-surface)] flex items-center justify-center text-2xl mb-3">
                {viewHeader.emoji}
              </div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                No tasks in {viewHeader.title}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5 pt-2">{filteredTasks.map(renderTaskRow)}</div>
          )
        ) : viewMode === 'list' ? (
          /* LIST VIEW */
          <div className="space-y-3 pt-1">
            {activeTasks.length === 0 && completedTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-20">
                <div className="w-14 h-14 rounded-2xl bg-[var(--bg-surface)] flex items-center justify-center text-2xl mb-3">
                  {viewHeader.emoji}
                </div>
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  No tasks in {viewHeader.title}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Type above to add a task with smart dates, priorities, or #tags
                </p>
              </div>
            ) : (
              groupedActive.map((grp) => {
                const isCollapsed = collapsedGroups[grp.id];
                return (
                  <div
                    key={grp.id}
                    onDragOver={(e) => {
                      if (currentList && grp.id !== 'overdue') e.preventDefault();
                    }}
                    onDrop={() => {
                      if (draggingTaskId && currentList) {
                        updateTask(draggingTaskId, {
                          sectionId: grp.id === 'unsectioned' ? undefined : grp.id,
                        });
                        setDraggingTaskId(null);
                      }
                    }}
                  >
                    {grp.title && (
                      <div className="flex items-center justify-between py-1.5 px-1">
                        <button
                          type="button"
                          onClick={() => toggleGroupCollapse(grp.id)}
                          className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                            grp.isOverdueGroup
                              ? 'text-[var(--priority-high)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>{grp.title}</span>
                          <span className="text-[11px] font-normal text-[var(--text-muted)] tabular-nums">
                            {grp.tasks.length}
                          </span>
                        </button>
                        {grp.isSection && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextName = window.prompt('Rename section', grp.title);
                              if (nextName?.trim()) {
                                updateSection(grp.id, { title: nextName.trim() });
                              }
                            }}
                            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Rename
                          </button>
                        )}
                      </div>
                    )}
                    {!isCollapsed && <div className="space-y-0.5">{grp.tasks.map(renderTaskRow)}</div>}
                  </div>
                );
              })
            )}

            {/* Completed Section inside Lists */}
            {completedTasks.length > 0 && (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => setShowCompleted((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] px-1 py-1 cursor-pointer"
                >
                  {showCompleted ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>Completed</span>
                  <span className="tabular-nums">{completedTasks.length}</span>
                </button>
                {showCompleted && (
                  <div className="space-y-0.5 mt-1 opacity-75">
                    {completedTasks.map(renderTaskRow)}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : viewMode === 'kanban' ? (
          /* KANBAN BOARD VIEW */
          <div className="h-full flex gap-3 overflow-x-auto pt-2 pb-4">
            {kanbanColumns.map((col) => (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleKanbanDrop(col.id, col.kind)}
                className="w-72 shrink-0 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col max-h-full"
              >
                <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {col.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {col.tasks.length}
                    </span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {col.tasks.map((task) => {
                    const selected = selection.selectedTaskId === task.id;
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingTaskId(task.id);
                          e.dataTransfer.setData('text/task-id', task.id);
                        }}
                        onDragEnd={() => setDraggingTaskId(null)}
                        onClick={() => selectTask(task.id)}
                        className={`p-2.5 rounded-lg bg-[var(--bg-main)] border cursor-pointer transition-all ${
                          selected
                            ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/40'
                            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <div className="mt-0.5">
                            <PriorityCheckbox
                              priority={task.priority}
                              completed={task.completed}
                              size="sm"
                              onToggle={(e) => {
                                e.stopPropagation();
                                toggleTaskComplete(task.id);
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium text-[var(--text-primary)] leading-snug">
                              {task.title}
                            </div>
                            {(task.dueDate || task.tags.length > 0 || task.subtasks.length > 0) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {task.dueDate && (
                                  <span
                                    className={`text-[10.5px] ${
                                      isOverdue(task.dueDate, task.completed)
                                        ? 'text-[var(--priority-high)]'
                                        : 'text-[var(--accent-text)]'
                                    }`}
                                  >
                                    {formatShortDate(task.dueDate)}
                                  </span>
                                )}
                                {task.subtasks.length > 0 && (
                                  <span className="text-[10.5px] text-[var(--text-muted)]">
                                    ☑ {task.subtasks.filter((s) => s.completed).length}/
                                    {task.subtasks.length}
                                  </span>
                                )}
                                {task.tags.slice(0, 2).map((tg) => (
                                  <span
                                    key={tg}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                                  >
                                    #{tg}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Add Task in Kanban Column */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (kanbanDrafts[col.id] || '').trim();
                    if (!text) return;
                    createTask({
                      title: text,
                      listId: currentList?.id || 'inbox',
                      sectionId:
                        col.kind === 'section' && col.id !== 'unsectioned' ? col.id : undefined,
                      priority:
                        col.kind === 'priority'
                          ? (Number(col.id.replace('p-', '')) as Priority)
                          : 0,
                    });
                    setKanbanDrafts((prev) => ({ ...prev, [col.id]: '' }));
                  }}
                  className="p-2 border-t border-[var(--border-subtle)]"
                >
                  <input
                    type="text"
                    value={kanbanDrafts[col.id] || ''}
                    onChange={(e) =>
                      setKanbanDrafts((prev) => ({ ...prev, [col.id]: e.target.value }))
                    }
                    placeholder="+ Add task"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </form>
              </div>
            ))}

            {currentList && (
              <button
                type="button"
                onClick={() => setAddingSection(true)}
                className="w-64 shrink-0 h-11 rounded-xl border border-dashed border-[var(--border-strong)] flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Section</span>
              </button>
            )}
          </div>
        ) : (
          /* TIMELINE / GANTT VIEW */
          <div className="pt-2 overflow-x-auto">
            <div className="min-w-[820px] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
              {/* Timeline Date Header */}
              <div className="grid grid-cols-[220px_repeat(10,minmax(60px,1fr))] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[11px]">
                <div className="px-3 py-2 font-semibold text-[var(--text-secondary)] border-r border-[var(--border-subtle)]">
                  Task
                </div>
                {timelineDays.map((iso) => {
                  const d = parseISODate(iso);
                  const isT = iso === today;
                  return (
                    <div
                      key={iso}
                      className={`px-1 py-2 text-center border-r border-[var(--border-subtle)] last:border-r-0 ${
                        isT ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <div>{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div>{d.getDate()}</div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Task Rows */}
              <div className="divide-y divide-[var(--border-subtle)]">
                {activeTasks.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No tasks to plot on Timeline
                  </div>
                ) : (
                  activeTasks.map((task) => {
                    const startISO = task.startDate || task.dueDate;
                    const endISO = task.dueDate || startISO;
                    const startIdx = startISO
                      ? Math.max(0, timelineDays.findIndex((d) => d >= startISO))
                      : -1;
                    const endIdx = endISO
                      ? timelineDays.findIndex((d) => d >= endISO)
                      : -1;
                    const hasBar = Boolean(startISO && endISO && startIdx !== -1);
                    const spanStart = startIdx === -1 ? 0 : startIdx;
                    const spanEnd = endIdx === -1 ? timelineDays.length - 1 : Math.max(spanStart, endIdx);

                    return (
                      <div
                        key={task.id}
                        onClick={() => selectTask(task.id)}
                        className="grid grid-cols-[220px_repeat(10,minmax(60px,1fr))] items-center hover:bg-[var(--bg-surface-hover)]/50 cursor-pointer"
                      >
                        <div
                          style={{ gridColumn: '1 / 2', gridRow: '1 / 2' }}
                          className="px-3 py-2.5 text-xs truncate border-r border-[var(--border-subtle)] flex items-center gap-2 min-w-0"
                        >
                          <PriorityCheckbox
                            priority={task.priority}
                            completed={task.completed}
                            size="sm"
                            onToggle={(e) => {
                              e.stopPropagation();
                              toggleTaskComplete(task.id);
                            }}
                          />
                          <span className="truncate">{task.title}</span>
                        </div>
                        {timelineDays.map((iso, colIdx) => (
                          <div
                            key={iso}
                            style={{ gridColumn: `${colIdx + 2} / ${colIdx + 3}`, gridRow: '1 / 2' }}
                            onClick={(e) => {
                              if (!hasBar) {
                                e.stopPropagation();
                                updateTask(task.id, { startDate: iso, dueDate: iso });
                              }
                            }}
                            title={hasBar ? `${startISO} → ${endISO}` : `Schedule on ${iso}`}
                            className="h-9 border-r border-[var(--border-subtle)] last:border-r-0"
                          />
                        ))}
                        {hasBar && (
                          <div
                            style={{
                              gridColumn: `${spanStart + 2} / ${spanEnd + 3}`,
                              gridRow: '1 / 2',
                              backgroundColor:
                                task.priority > 0
                                  ? getPriorityColor(task.priority)
                                  : 'var(--accent)',
                            }}
                            title={`${task.title} (${startISO} → ${endISO})`}
                            className="mx-1 z-10 h-6 rounded-md px-2 flex items-center text-[11px] text-white font-medium truncate shadow-sm"
                          >
                            <span className="truncate">{task.title}</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
