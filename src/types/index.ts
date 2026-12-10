export type Priority = 0 | 1 | 3 | 5; // 0: None, 1: Low (Blue), 3: Medium (Amber), 5: High (Red)

export type ActiveModule =
  | 'tasks'
  | 'calendar'
  | 'habits'
  | 'pomodoro'
  | 'countdown'
  | 'matrix';

export type SmartListId =
  | 'today'
  | 'tomorrow'
  | 'next7days'
  | 'inbox'
  | 'all'
  | 'completed'
  | 'trash';

export type TaskViewMode = 'list' | 'kanban' | 'timeline';

export type SortOption = 'custom' | 'dueDate' | 'priority' | 'title' | 'createdAt';

export type RepeatFrequency = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly';

export type ThemeMode = 'dark' | 'light';

export type AccentColor = 'blue' | 'indigo' | 'emerald' | 'amber' | 'rose';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  order: number;
}

export interface TaskComment {
  id: string;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  listId: string;
  sectionId?: string;
  priority: Priority;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  endTime?: string; // HH:mm
  durationMinutes?: number;
  startDate?: string; // YYYY-MM-DD for timeline span
  repeat: RepeatFrequency;
  reminderMinutesBefore?: number;
  tags: string[]; // tag names without '#'
  subtasks: Subtask[];
  comments: TaskComment[];
  completed: boolean;
  completedAt?: string;
  pinned?: boolean;
  isNote?: boolean;
  deleted: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
  order: number;
  estimatedPomos?: number;
  completedPomos?: number;
  attachmentImage?: string;
}

export interface TaskSection {
  id: string;
  listId: string;
  title: string;
  order: number;
  collapsed?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  collapsed?: boolean;
  order: number;
}

export interface CustomList {
  id: string;
  name: string;
  emoji?: string;
  color: string;
  folderId?: string;
  viewMode: TaskViewMode;
  order: number;
}

export interface TagItem {
  id: string;
  name: string;
  color: string;
}

export interface SmartFilter {
  id: string;
  name: string;
  color: string;
  priorities?: Priority[];
  tags?: string[];
  listIds?: string[];
  dueRange?: 'today' | 'week' | 'overdue' | 'nodate';
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  section: 'morning' | 'afternoon' | 'evening' | 'anytime';
  goalDaysPerWeek: number;
  quote?: string;
  archived: boolean;
  createdAt: string;
  checkIns: Record<string, boolean>; // YYYY-MM-DD -> true
  notes: Record<string, string>; // YYYY-MM-DD -> reflection note
}

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle?: string;
  mode: 'pomo' | 'stopwatch';
  startTime: string; // ISO
  endTime: string; // ISO
  durationSeconds: number;
  note?: string;
}

export interface CountdownItem {
  id: string;
  title: string;
  emoji: string;
  color: string;
  targetDate: string; // YYYY-MM-DD
  displayMode: 'days' | 'weeks' | 'hours';
  repeatYearly?: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  accentColor: AccentColor;
  smartDateParsing: boolean;
  completionSound: boolean;
  weekStartsOn: 0 | 1; // 0 = Sun, 1 = Mon
  pomoDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  showModules: {
    calendar: boolean;
    habits: boolean;
    pomodoro: boolean;
    countdown: boolean;
    matrix: boolean;
  };
  showSmartLists: {
    all: boolean;
    tomorrow: boolean;
  };
  userName: string;
}

export interface AppState {
  tasks: Task[];
  sections: TaskSection[];
  lists: CustomList[];
  folders: Folder[];
  tags: TagItem[];
  filters: SmartFilter[];
  habits: Habit[];
  focusSessions: FocusSession[];
  countdowns: CountdownItem[];
  settings: AppSettings;
}

export interface ActiveSelection {
  module: ActiveModule;
  listTarget: string; // SmartListId | custom listId | `tag:${name}` | `filter:${id}`
  selectedTaskId: string | null;
  sidebarCollapsed: boolean;
}
