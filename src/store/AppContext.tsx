import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  ActiveModule,
  ActiveSelection,
  AppSettings,
  AppState,
  CountdownItem,
  CustomList,
  FocusSession,
  Folder,
  Habit,
  Priority,
  RepeatFrequency,
  SmartFilter,
  Subtask,
  TagItem,
  Task,
  TaskSection,
  TaskViewMode,
} from '../types';
import { createSeedState } from '../data/seed';
import { addDaysISO, todayISO } from '../utils/date';
import { playCompletionSound, playPomodoroBell } from '../utils/sound';

const STORAGE_KEY = 'rit_ticktick_workspace_v1';

export interface ToastNotice {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export interface PomoRuntimeState {
  mode: 'pomo' | 'stopwatch';
  phase: 'focus' | 'shortBreak' | 'longBreak';
  running: boolean;
  secondsRemaining: number; // used in pomo
  elapsedSeconds: number; // used in stopwatch
  linkedTaskId?: string;
  sessionStartISO?: string;
}

type Action =
  | { type: 'SET_STATE'; payload: AppState }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: { id: string; updates: Partial<Task> } }
  | { type: 'TOGGLE_TASK'; payload: { id: string } }
  | { type: 'SOFT_DELETE_TASK'; payload: { id: string } }
  | { type: 'RESTORE_TASK'; payload: { id: string } }
  | { type: 'HARD_DELETE_TASK'; payload: { id: string } }
  | { type: 'EMPTY_TRASH' }
  | { type: 'REORDER_TASKS'; payload: { orderedIds: string[] } }
  | { type: 'ADD_SUBTASK'; payload: { taskId: string; title: string } }
  | { type: 'TOGGLE_SUBTASK'; payload: { taskId: string; subtaskId: string } }
  | { type: 'DELETE_SUBTASK'; payload: { taskId: string; subtaskId: string } }
  | { type: 'ADD_COMMENT'; payload: { taskId: string; text: string } }
  | { type: 'ADD_SECTION'; payload: TaskSection }
  | { type: 'UPDATE_SECTION'; payload: { id: string; updates: Partial<TaskSection> } }
  | { type: 'DELETE_SECTION'; payload: { id: string } }
  | { type: 'ADD_LIST'; payload: CustomList }
  | { type: 'UPDATE_LIST'; payload: { id: string; updates: Partial<CustomList> } }
  | { type: 'DELETE_LIST'; payload: { id: string } }
  | { type: 'ADD_FOLDER'; payload: Folder }
  | { type: 'UPDATE_FOLDER'; payload: { id: string; updates: Partial<Folder> } }
  | { type: 'DELETE_FOLDER'; payload: { id: string } }
  | { type: 'ADD_TAG'; payload: TagItem }
  | { type: 'DELETE_TAG'; payload: { name: string } }
  | { type: 'ADD_FILTER'; payload: SmartFilter }
  | { type: 'DELETE_FILTER'; payload: { id: string } }
  | { type: 'ADD_HABIT'; payload: Habit }
  | { type: 'UPDATE_HABIT'; payload: { id: string; updates: Partial<Habit> } }
  | { type: 'TOGGLE_HABIT_CHECKIN'; payload: { id: string; dateISO: string } }
  | { type: 'SET_HABIT_NOTE'; payload: { id: string; dateISO: string; note: string } }
  | { type: 'DELETE_HABIT'; payload: { id: string } }
  | { type: 'ADD_FOCUS_SESSION'; payload: FocusSession }
  | { type: 'DELETE_FOCUS_SESSION'; payload: { id: string } }
  | { type: 'ADD_COUNTDOWN'; payload: CountdownItem }
  | { type: 'UPDATE_COUNTDOWN'; payload: { id: string; updates: Partial<CountdownItem> } }
  | { type: 'DELETE_COUNTDOWN'; payload: { id: string } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> };

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nextRepeatDate(currentISO: string | undefined, repeat: RepeatFrequency): string | undefined {
  if (repeat === 'none') return currentISO;
  const base = currentISO || todayISO();
  if (repeat === 'daily') return addDaysISO(base, 1);
  if (repeat === 'weekly') return addDaysISO(base, 7);
  if (repeat === 'monthly') {
    const [y, m, d] = base.split('-').map(Number);
    const dt = new Date(y, m, d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  if (repeat === 'yearly') {
    const [y, m, d] = base.split('-').map(Number);
    return `${y + 1}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  if (repeat === 'weekdays') {
    let next = addDaysISO(base, 1);
    const [y, m, d] = next.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    if (day === 6) next = addDaysISO(next, 2);
    if (day === 0) next = addDaysISO(next, 1);
    return next;
  }
  return currentISO;
}

function reducer(state: AppState, action: Action): AppState {
  const now = new Date().toISOString();
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;

    case 'ADD_TASK': {
      // Ensure any new tags exist in state.tags
      const existingNames = new Set(state.tags.map((t) => t.name.toLowerCase()));
      const extraTags: TagItem[] = [];
      const palette = ['#4772FA', '#20C997', '#F5A623', '#E04F5F', '#8B5CF6'];
      action.payload.tags.forEach((tagName, idx) => {
        if (!existingNames.has(tagName.toLowerCase())) {
          existingNames.add(tagName.toLowerCase());
          extraTags.push({
            id: uid('tag'),
            name: tagName,
            color: palette[(state.tags.length + idx) % palette.length],
          });
        }
      });
      return {
        ...state,
        tasks: [action.payload, ...state.tasks],
        tags: extraTags.length ? [...state.tags, ...extraTags] : state.tags,
      };
    }

    case 'UPDATE_TASK': {
      const existingNames = new Set(state.tags.map((t) => t.name.toLowerCase()));
      const extraTags: TagItem[] = [];
      if (action.payload.updates.tags) {
        const palette = ['#4772FA', '#20C997', '#F5A623', '#E04F5F', '#8B5CF6'];
        action.payload.updates.tags.forEach((tagName, idx) => {
          if (!existingNames.has(tagName.toLowerCase())) {
            existingNames.add(tagName.toLowerCase());
            extraTags.push({
              id: uid('tag'),
              name: tagName,
              color: palette[(state.tags.length + idx) % palette.length],
            });
          }
        });
      }
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload.updates, updatedAt: now } : t
        ),
        tags: extraTags.length ? [...state.tags, ...extraTags] : state.tags,
      };
    }

    case 'TOGGLE_TASK': {
      const target = state.tasks.find((t) => t.id === action.payload.id);
      if (!target) return state;
      const completing = !target.completed;
      const updatedTasks = state.tasks.map((t) =>
        t.id === action.payload.id
          ? {
              ...t,
              completed: completing,
              completedAt: completing ? now : undefined,
              updatedAt: now,
            }
          : t
      );
      // Spawn next occurrence if recurring and being completed
      if (completing && target.repeat !== 'none') {
        const nextDue = nextRepeatDate(target.dueDate, target.repeat);
        const clone: Task = {
          ...target,
          id: uid('task'),
          dueDate: nextDue,
          completed: false,
          completedAt: undefined,
          subtasks: target.subtasks.map((s) => ({ ...s, id: uid('sub'), completed: false })),
          createdAt: now,
          updatedAt: now,
        };
        updatedTasks.unshift(clone);
      }
      return { ...state, tasks: updatedTasks };
    }

    case 'SOFT_DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.id ? { ...t, deleted: true, deletedAt: now, updatedAt: now } : t
        ),
      };

    case 'RESTORE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.id
            ? { ...t, deleted: false, deletedAt: undefined, updatedAt: now }
            : t
        ),
      };

    case 'HARD_DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.payload.id),
      };

    case 'EMPTY_TRASH':
      return {
        ...state,
        tasks: state.tasks.filter((t) => !t.deleted),
      };

    case 'REORDER_TASKS': {
      const orderMap = new Map(action.payload.orderedIds.map((id, idx) => [id, idx]));
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t
        ),
      };
    }

    case 'ADD_SUBTASK': {
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== action.payload.taskId) return t;
          const nextSub: Subtask = {
            id: uid('sub'),
            title: action.payload.title,
            completed: false,
            order: t.subtasks.length,
          };
          return { ...t, subtasks: [...t.subtasks, nextSub], updatedAt: now };
        }),
      };
    }

    case 'TOGGLE_SUBTASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === action.payload.subtaskId ? { ...s, completed: !s.completed } : s
                ),
                updatedAt: now,
              }
            : t
        ),
      };

    case 'DELETE_SUBTASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.taskId
            ? {
                ...t,
                subtasks: t.subtasks.filter((s) => s.id !== action.payload.subtaskId),
                updatedAt: now,
              }
            : t
        ),
      };

    case 'ADD_COMMENT':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.taskId
            ? {
                ...t,
                comments: [
                  ...t.comments,
                  { id: uid('cmt'), text: action.payload.text, createdAt: now },
                ],
                updatedAt: now,
              }
            : t
        ),
      };

    case 'ADD_SECTION':
      return { ...state, sections: [...state.sections, action.payload] };

    case 'UPDATE_SECTION':
      return {
        ...state,
        sections: state.sections.map((s) =>
          s.id === action.payload.id ? { ...s, ...action.payload.updates } : s
        ),
      };

    case 'DELETE_SECTION':
      return {
        ...state,
        sections: state.sections.filter((s) => s.id !== action.payload.id),
        tasks: state.tasks.map((t) =>
          t.sectionId === action.payload.id ? { ...t, sectionId: undefined } : t
        ),
      };

    case 'ADD_LIST':
      return { ...state, lists: [...state.lists, action.payload] };

    case 'UPDATE_LIST':
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.payload.id ? { ...l, ...action.payload.updates } : l
        ),
      };

    case 'DELETE_LIST':
      return {
        ...state,
        lists: state.lists.filter((l) => l.id !== action.payload.id),
        sections: state.sections.filter((s) => s.listId !== action.payload.id),
        tasks: state.tasks.map((t) =>
          t.listId === action.payload.id ? { ...t, listId: 'inbox', sectionId: undefined } : t
        ),
      };

    case 'ADD_FOLDER':
      return { ...state, folders: [...state.folders, action.payload] };

    case 'UPDATE_FOLDER':
      return {
        ...state,
        folders: state.folders.map((f) =>
          f.id === action.payload.id ? { ...f, ...action.payload.updates } : f
        ),
      };

    case 'DELETE_FOLDER':
      return {
        ...state,
        folders: state.folders.filter((f) => f.id !== action.payload.id),
        lists: state.lists.map((l) =>
          l.folderId === action.payload.id ? { ...l, folderId: undefined } : l
        ),
      };

    case 'ADD_TAG':
      return { ...state, tags: [...state.tags, action.payload] };

    case 'DELETE_TAG':
      return {
        ...state,
        tags: state.tags.filter((t) => t.name !== action.payload.name),
        tasks: state.tasks.map((task) => ({
          ...task,
          tags: task.tags.filter((tg) => tg !== action.payload.name),
        })),
      };

    case 'ADD_FILTER':
      return { ...state, filters: [...state.filters, action.payload] };

    case 'DELETE_FILTER':
      return { ...state, filters: state.filters.filter((f) => f.id !== action.payload.id) };

    case 'ADD_HABIT':
      return { ...state, habits: [action.payload, ...state.habits] };

    case 'UPDATE_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) =>
          h.id === action.payload.id ? { ...h, ...action.payload.updates } : h
        ),
      };

    case 'TOGGLE_HABIT_CHECKIN':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id !== action.payload.id) return h;
          const nextCheckIns = { ...h.checkIns };
          if (nextCheckIns[action.payload.dateISO]) {
            delete nextCheckIns[action.payload.dateISO];
          } else {
            nextCheckIns[action.payload.dateISO] = true;
          }
          return { ...h, checkIns: nextCheckIns };
        }),
      };

    case 'SET_HABIT_NOTE':
      return {
        ...state,
        habits: state.habits.map((h) =>
          h.id === action.payload.id
            ? { ...h, notes: { ...h.notes, [action.payload.dateISO]: action.payload.note } }
            : h
        ),
      };

    case 'DELETE_HABIT':
      return { ...state, habits: state.habits.filter((h) => h.id !== action.payload.id) };

    case 'ADD_FOCUS_SESSION': {
      const nextTasks = action.payload.taskId
        ? state.tasks.map((t) =>
            t.id === action.payload.taskId
              ? { ...t, completedPomos: (t.completedPomos || 0) + 1 }
              : t
          )
        : state.tasks;
      return {
        ...state,
        focusSessions: [action.payload, ...state.focusSessions],
        tasks: nextTasks,
      };
    }

    case 'DELETE_FOCUS_SESSION':
      return {
        ...state,
        focusSessions: state.focusSessions.filter((s) => s.id !== action.payload.id),
      };

    case 'ADD_COUNTDOWN':
      return { ...state, countdowns: [...state.countdowns, action.payload] };

    case 'UPDATE_COUNTDOWN':
      return {
        ...state,
        countdowns: state.countdowns.map((c) =>
          c.id === action.payload.id ? { ...c, ...action.payload.updates } : c
        ),
      };

    case 'DELETE_COUNTDOWN':
      return {
        ...state,
        countdowns: state.countdowns.filter((c) => c.id !== action.payload.id),
      };

    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

    default:
      return state;
  }
}

function loadInitialState(): AppState {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        const seed = createSeedState();
        return {
          ...seed,
          ...parsed,
          settings: {
            ...seed.settings,
            ...(parsed.settings || {}),
            showModules: {
              ...seed.settings.showModules,
              ...(parsed.settings?.showModules || {}),
            },
            showSmartLists: {
              ...seed.settings.showSmartLists,
              ...(parsed.settings?.showSmartLists || {}),
            },
          },
        };
      }
    } catch {
      // Fallback to seed on malformed storage
    }
  }
  return createSeedState();
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  listId?: string;
  sectionId?: string;
  priority?: Priority;
  dueDate?: string;
  dueTime?: string;
  durationMinutes?: number;
  startDate?: string;
  repeat?: RepeatFrequency;
  tags?: string[];
  isNote?: boolean;
}

interface AppContextValue {
  state: AppState;
  selection: ActiveSelection;
  setModule: (module: ActiveModule) => void;
  setListTarget: (listTarget: string) => void;
  selectTask: (taskId: string | null) => void;
  toggleSidebar: () => void;

  // Task operations
  createTask: (input: CreateTaskInput) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  restoreTask: (id: string) => void;
  hardDeleteTask: (id: string) => void;
  emptyTrash: () => void;
  duplicateTask: (id: string) => void;
  reorderTasks: (orderedIds: string[]) => void;

  // Subtasks & Comments
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, text: string) => void;

  // Sections, Lists, Folders, Tags, Filters
  addSection: (listId: string, title: string) => TaskSection;
  updateSection: (id: string, updates: Partial<TaskSection>) => void;
  deleteSection: (id: string) => void;
  addList: (name: string, emoji: string, color: string, folderId?: string, viewMode?: TaskViewMode) => CustomList;
  updateList: (id: string, updates: Partial<CustomList>) => void;
  deleteList: (id: string) => void;
  addFolder: (name: string) => Folder;
  updateFolder: (id: string, updates: Partial<Folder>) => void;
  deleteFolder: (id: string) => void;
  addTag: (name: string, color: string) => void;
  deleteTag: (name: string) => void;
  addFilter: (filter: Omit<SmartFilter, 'id'>) => void;
  deleteFilter: (id: string) => void;

  // Habits, Focus, Countdowns, Settings
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'checkIns' | 'notes' | 'archived'>) => void;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  toggleHabitCheckIn: (id: string, dateISO: string) => void;
  setHabitNote: (id: string, dateISO: string, note: string) => void;
  deleteHabit: (id: string) => void;
  addFocusSession: (session: Omit<FocusSession, 'id'>) => void;
  deleteFocusSession: (id: string) => void;
  addCountdown: (item: Omit<CountdownItem, 'id'>) => void;
  updateCountdown: (id: string, updates: Partial<CountdownItem>) => void;
  deleteCountdown: (id: string) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;

  // Pomo Runtime shared across views
  pomo: PomoRuntimeState;
  setPomo: React.Dispatch<React.SetStateAction<PomoRuntimeState>>;
  startFocusForTask: (taskId?: string) => void;

  // Data portability
  exportDataJSON: () => string;
  importDataJSON: (raw: string) => boolean;
  resetDemoData: () => void;

  // Modals & Toasts
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  statsOpen: boolean;
  setStatsOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  toasts: ToastNotice[];
  pushToast: (message: string, undoLabel?: string, onUndo?: () => void) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const [selection, setSelection] = useState<ActiveSelection>({
    module: 'tasks',
    listTarget: 'list-welcome',
    selectedTaskId: 'task-w3',
    sidebarCollapsed: false,
  });

  const [pomo, setPomo] = useState<PomoRuntimeState>(() => ({
    mode: 'pomo',
    phase: 'focus',
    running: false,
    secondsRemaining: state.settings.pomoDurationMinutes * 60,
    elapsedSeconds: 0,
  }));

  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded
    }
  }, [state]);

  // Apply theme and accent attributes to document root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.settings.theme);
    root.setAttribute('data-accent', state.settings.accentColor);
  }, [state.settings.theme, state.settings.accentColor]);

  // Background Pomodoro / Stopwatch ticker across all views
  useEffect(() => {
    if (!pomo.running) return;
    const timer = window.setInterval(() => {
      setPomo((prev) => {
        if (!prev.running) return prev;
        if (prev.mode === 'stopwatch') {
          return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 };
        }
        if (prev.secondsRemaining > 1) {
          return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
        }
        // Reached 00:00
        playPomodoroBell();
        if (prev.phase === 'focus') {
          const durationSec = state.settings.pomoDurationMinutes * 60;
          const endISO = new Date().toISOString();
          const startISO =
            prev.sessionStartISO || new Date(Date.now() - durationSec * 1000).toISOString();
          const linkedTask = prev.linkedTaskId
            ? state.tasks.find((t) => t.id === prev.linkedTaskId)
            : undefined;
          dispatch({
            type: 'ADD_FOCUS_SESSION',
            payload: {
              id: uid('focus'),
              taskId: linkedTask?.id,
              taskTitle: linkedTask?.title || 'Focused Session',
              mode: 'pomo',
              startTime: startISO,
              endTime: endISO,
              durationSeconds: durationSec,
            },
          });
          return {
            ...prev,
            running: false,
            phase: 'shortBreak',
            secondsRemaining: state.settings.shortBreakMinutes * 60,
            sessionStartISO: undefined,
          };
        }
        return {
          ...prev,
          running: false,
          phase: 'focus',
          secondsRemaining: state.settings.pomoDurationMinutes * 60,
          sessionStartISO: undefined,
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    pomo.running,
    state.settings.pomoDurationMinutes,
    state.settings.shortBreakMinutes,
    state.tasks,
  ]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, undoLabel?: string, onUndo?: () => void) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, undoLabel, onUndo }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const setModule = useCallback((module: ActiveModule) => {
    setSelection((prev) => ({ ...prev, module }));
  }, []);

  const setListTarget = useCallback((listTarget: string) => {
    setSelection((prev) => ({ ...prev, module: 'tasks', listTarget, selectedTaskId: null }));
  }, []);

  const selectTask = useCallback((selectedTaskId: string | null) => {
    setSelection((prev) => ({ ...prev, selectedTaskId }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setSelection((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const createTask = useCallback(
    (input: CreateTaskInput): Task => {
      const now = new Date().toISOString();
      const targetListId = input.listId || 'inbox';
      const newTask: Task = {
        id: uid('task'),
        title: input.title.trim(),
        description: input.description || '',
        listId: targetListId,
        sectionId: input.sectionId,
        priority: input.priority ?? 0,
        dueDate: input.dueDate,
        dueTime: input.dueTime,
        durationMinutes: input.durationMinutes,
        startDate: input.startDate || input.dueDate,
        repeat: input.repeat || 'none',
        tags: input.tags || [],
        subtasks: [],
        comments: [],
        completed: false,
        isNote: input.isNote,
        deleted: false,
        createdAt: now,
        updatedAt: now,
        order: state.tasks.length,
      };
      dispatch({ type: 'ADD_TASK', payload: newTask });
      return newTask;
    },
    [state.tasks.length]
  );

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id, updates } });
  }, []);

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) return;
      const completing = !task.completed;
      if (completing) {
        playCompletionSound(state.settings.completionSound);
      }
      dispatch({ type: 'TOGGLE_TASK', payload: { id } });
      pushToast(
        completing ? `Completed "${task.title}"` : `Reopened "${task.title}"`,
        'Undo',
        () => dispatch({ type: 'TOGGLE_TASK', payload: { id } })
      );
    },
    [state.tasks, state.settings.completionSound, pushToast]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const task = state.tasks.find((t) => t.id === id);
      dispatch({ type: 'SOFT_DELETE_TASK', payload: { id } });
      setSelection((prev) =>
        prev.selectedTaskId === id ? { ...prev, selectedTaskId: null } : prev
      );
      if (task) {
        pushToast(`Moved "${task.title}" to Trash`, 'Undo', () =>
          dispatch({ type: 'RESTORE_TASK', payload: { id } })
        );
      }
    },
    [state.tasks, pushToast]
  );

  const restoreTask = useCallback((id: string) => {
    dispatch({ type: 'RESTORE_TASK', payload: { id } });
  }, []);

  const hardDeleteTask = useCallback((id: string) => {
    dispatch({ type: 'HARD_DELETE_TASK', payload: { id } });
  }, []);

  const emptyTrash = useCallback(() => {
    dispatch({ type: 'EMPTY_TRASH' });
  }, []);

  const duplicateTask = useCallback(
    (id: string) => {
      const src = state.tasks.find((t) => t.id === id);
      if (!src) return;
      const now = new Date().toISOString();
      const copy: Task = {
        ...src,
        id: uid('task'),
        title: `${src.title} (Copy)`,
        completed: false,
        completedAt: undefined,
        subtasks: src.subtasks.map((s) => ({ ...s, id: uid('sub') })),
        comments: [],
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'ADD_TASK', payload: copy });
      setSelection((prev) => ({ ...prev, selectedTaskId: copy.id }));
    },
    [state.tasks]
  );

  const reorderTasks = useCallback((orderedIds: string[]) => {
    dispatch({ type: 'REORDER_TASKS', payload: { orderedIds } });
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    if (!title.trim()) return;
    dispatch({ type: 'ADD_SUBTASK', payload: { taskId, title: title.trim() } });
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    dispatch({ type: 'TOGGLE_SUBTASK', payload: { taskId, subtaskId } });
  }, []);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    dispatch({ type: 'DELETE_SUBTASK', payload: { taskId, subtaskId } });
  }, []);

  const addComment = useCallback((taskId: string, text: string) => {
    if (!text.trim()) return;
    dispatch({ type: 'ADD_COMMENT', payload: { taskId, text: text.trim() } });
  }, []);

  const addSection = useCallback(
    (listId: string, title: string): TaskSection => {
      const section: TaskSection = {
        id: uid('sec'),
        listId,
        title: title.trim() || 'New Section',
        order: state.sections.filter((s) => s.listId === listId).length,
      };
      dispatch({ type: 'ADD_SECTION', payload: section });
      return section;
    },
    [state.sections]
  );

  const updateSection = useCallback((id: string, updates: Partial<TaskSection>) => {
    dispatch({ type: 'UPDATE_SECTION', payload: { id, updates } });
  }, []);

  const deleteSection = useCallback((id: string) => {
    dispatch({ type: 'DELETE_SECTION', payload: { id } });
  }, []);

  const addList = useCallback(
    (
      name: string,
      emoji: string,
      color: string,
      folderId?: string,
      viewMode: TaskViewMode = 'list'
    ): CustomList => {
      const list: CustomList = {
        id: uid('list'),
        name: name.trim() || 'Untitled List',
        emoji,
        color,
        folderId,
        viewMode,
        order: state.lists.length,
      };
      dispatch({ type: 'ADD_LIST', payload: list });
      return list;
    },
    [state.lists.length]
  );

  const updateList = useCallback((id: string, updates: Partial<CustomList>) => {
    dispatch({ type: 'UPDATE_LIST', payload: { id, updates } });
  }, []);

  const deleteList = useCallback((id: string) => {
    dispatch({ type: 'DELETE_LIST', payload: { id } });
    setSelection((prev) =>
      prev.listTarget === id ? { ...prev, listTarget: 'inbox', selectedTaskId: null } : prev
    );
  }, []);

  const addFolder = useCallback(
    (name: string): Folder => {
      const folder: Folder = {
        id: uid('folder'),
        name: name.trim() || 'New Folder',
        collapsed: false,
        order: state.folders.length,
      };
      dispatch({ type: 'ADD_FOLDER', payload: folder });
      return folder;
    },
    [state.folders.length]
  );

  const updateFolder = useCallback((id: string, updates: Partial<Folder>) => {
    dispatch({ type: 'UPDATE_FOLDER', payload: { id, updates } });
  }, []);

  const deleteFolder = useCallback((id: string) => {
    dispatch({ type: 'DELETE_FOLDER', payload: { id } });
  }, []);

  const addTag = useCallback((name: string, color: string) => {
    const clean = name.replace(/^#/, '').trim();
    if (!clean) return;
    dispatch({ type: 'ADD_TAG', payload: { id: uid('tag'), name: clean, color } });
  }, []);

  const deleteTag = useCallback((name: string) => {
    dispatch({ type: 'DELETE_TAG', payload: { name } });
  }, []);

  const addFilter = useCallback((filter: Omit<SmartFilter, 'id'>) => {
    dispatch({ type: 'ADD_FILTER', payload: { ...filter, id: uid('filter') } });
  }, []);

  const deleteFilter = useCallback((id: string) => {
    dispatch({ type: 'DELETE_FILTER', payload: { id } });
  }, []);

  const addHabit = useCallback(
    (habit: Omit<Habit, 'id' | 'createdAt' | 'checkIns' | 'notes' | 'archived'>) => {
      dispatch({
        type: 'ADD_HABIT',
        payload: {
          ...habit,
          id: uid('habit'),
          archived: false,
          createdAt: new Date().toISOString(),
          checkIns: {},
          notes: {},
        },
      });
    },
    []
  );

  const updateHabit = useCallback((id: string, updates: Partial<Habit>) => {
    dispatch({ type: 'UPDATE_HABIT', payload: { id, updates } });
  }, []);

  const toggleHabitCheckIn = useCallback(
    (id: string, dateISO: string) => {
      const h = state.habits.find((item) => item.id === id);
      if (h && !h.checkIns[dateISO]) {
        playCompletionSound(state.settings.completionSound);
      }
      dispatch({ type: 'TOGGLE_HABIT_CHECKIN', payload: { id, dateISO } });
    },
    [state.habits, state.settings.completionSound]
  );

  const setHabitNote = useCallback((id: string, dateISO: string, note: string) => {
    dispatch({ type: 'SET_HABIT_NOTE', payload: { id, dateISO, note } });
  }, []);

  const deleteHabit = useCallback((id: string) => {
    dispatch({ type: 'DELETE_HABIT', payload: { id } });
  }, []);

  const addFocusSession = useCallback((session: Omit<FocusSession, 'id'>) => {
    dispatch({ type: 'ADD_FOCUS_SESSION', payload: { ...session, id: uid('focus') } });
  }, []);

  const deleteFocusSession = useCallback((id: string) => {
    dispatch({ type: 'DELETE_FOCUS_SESSION', payload: { id } });
  }, []);

  const addCountdown = useCallback((item: Omit<CountdownItem, 'id'>) => {
    dispatch({ type: 'ADD_COUNTDOWN', payload: { ...item, id: uid('cd') } });
  }, []);

  const updateCountdown = useCallback((id: string, updates: Partial<CountdownItem>) => {
    dispatch({ type: 'UPDATE_COUNTDOWN', payload: { id, updates } });
  }, []);

  const deleteCountdown = useCallback((id: string) => {
    dispatch({ type: 'DELETE_COUNTDOWN', payload: { id } });
  }, []);

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: updates });
  }, []);

  const startFocusForTask = useCallback(
    (taskId?: string) => {
      setPomo({
        mode: 'pomo',
        phase: 'focus',
        running: true,
        secondsRemaining: state.settings.pomoDurationMinutes * 60,
        elapsedSeconds: 0,
        linkedTaskId: taskId,
        sessionStartISO: new Date().toISOString(),
      });
      setSelection((prev) => ({ ...prev, module: 'pomodoro' }));
    },
    [state.settings.pomoDurationMinutes]
  );

  const exportDataJSON = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importDataJSON = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.lists)) return false;
      dispatch({ type: 'SET_STATE', payload: parsed });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    dispatch({ type: 'SET_STATE', payload: fresh });
    setSelection({
      module: 'tasks',
      listTarget: 'list-welcome',
      selectedTaskId: 'task-w3',
      sidebarCollapsed: false,
    });
    pushToast('Workspace reset to demo data');
  }, [pushToast]);

  // Global keyboard shortcuts (Ctrl+K, ?, Q, G+T/I/A/N)
  useEffect(() => {
    let lastKeyG = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setQuickAddOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSettingsOpen(false);
        setStatsOpen(false);
        setShortcutsOpen(false);
        setQuickAddOpen(false);
        return;
      }

      if (isEditable) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (e.key.toLowerCase() === 'q' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setQuickAddOpen(true);
        return;
      }

      const nowMs = Date.now();
      if (e.key.toLowerCase() === 'g') {
        lastKeyG = nowMs;
        return;
      }
      if (nowMs - lastKeyG < 900) {
        const next = e.key.toLowerCase();
        if (next === 't') {
          setListTarget('today');
          lastKeyG = 0;
        } else if (next === 'i') {
          setListTarget('inbox');
          lastKeyG = 0;
        } else if (next === 'n') {
          setListTarget('next7days');
          lastKeyG = 0;
        } else if (next === 'a') {
          setListTarget('all');
          lastKeyG = 0;
        } else if (next === 'c') {
          setModule('calendar');
          lastKeyG = 0;
        } else if (next === 'm') {
          setModule('matrix');
          lastKeyG = 0;
        } else if (next === 'p') {
          setModule('pomodoro');
          lastKeyG = 0;
        } else if (next === 'h') {
          setModule('habits');
          lastKeyG = 0;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setListTarget, setModule]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      selection,
      setModule,
      setListTarget,
      selectTask,
      toggleSidebar,
      createTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      restoreTask,
      hardDeleteTask,
      emptyTrash,
      duplicateTask,
      reorderTasks,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      addComment,
      addSection,
      updateSection,
      deleteSection,
      addList,
      updateList,
      deleteList,
      addFolder,
      updateFolder,
      deleteFolder,
      addTag,
      deleteTag,
      addFilter,
      deleteFilter,
      addHabit,
      updateHabit,
      toggleHabitCheckIn,
      setHabitNote,
      deleteHabit,
      addFocusSession,
      deleteFocusSession,
      addCountdown,
      updateCountdown,
      deleteCountdown,
      updateSettings,
      pomo,
      setPomo,
      startFocusForTask,
      exportDataJSON,
      importDataJSON,
      resetDemoData,
      searchOpen,
      setSearchOpen,
      settingsOpen,
      setSettingsOpen,
      statsOpen,
      setStatsOpen,
      shortcutsOpen,
      setShortcutsOpen,
      quickAddOpen,
      setQuickAddOpen,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      state,
      selection,
      setModule,
      setListTarget,
      selectTask,
      toggleSidebar,
      createTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      restoreTask,
      hardDeleteTask,
      emptyTrash,
      duplicateTask,
      reorderTasks,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      addComment,
      addSection,
      updateSection,
      deleteSection,
      addList,
      updateList,
      deleteList,
      addFolder,
      updateFolder,
      deleteFolder,
      addTag,
      deleteTag,
      addFilter,
      deleteFilter,
      addHabit,
      updateHabit,
      toggleHabitCheckIn,
      setHabitNote,
      deleteHabit,
      addFocusSession,
      deleteFocusSession,
      addCountdown,
      updateCountdown,
      deleteCountdown,
      updateSettings,
      pomo,
      startFocusForTask,
      exportDataJSON,
      importDataJSON,
      resetDemoData,
      searchOpen,
      settingsOpen,
      statsOpen,
      shortcutsOpen,
      quickAddOpen,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
