import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarHeart,
  Check,
  CheckSquare,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Target,
  Timer,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ActiveModule } from '../../types';
import { formatShortDate, formatTimerClock, isOverdue, isToday } from '../../utils/date';

export const IconRail: React.FC = () => {
  const {
    state,
    selection,
    setModule,
    setListTarget,
    selectTask,
    setSearchOpen,
    setSettingsOpen,
    setStatsOpen,
    setShortcutsOpen,
    updateSettings,
    toggleTaskComplete,
    pomo,
    pushToast,
  } = useApp();

  const [avatarOpen, setAvatarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const avatarRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dueNotifications = useMemo(() => {
    return state.tasks
      .filter((t) => !t.deleted && !t.completed && (isOverdue(t.dueDate, t.completed) || isToday(t.dueDate)))
      .slice(0, 8);
  }, [state.tasks]);

  const initials = useMemo(() => {
    const parts = state.settings.userName.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0]?.slice(0, 2) || 'RT').toUpperCase();
  }, [state.settings.userName]);

  const modules: Array<{
    id: ActiveModule;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    {
      id: 'tasks',
      label: 'Tasks',
      icon: <CheckSquare className="w-[19px] h-[19px]" />,
      visible: true,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: <Calendar className="w-[19px] h-[19px]" />,
      visible: state.settings.showModules.calendar,
    },
    {
      id: 'habits',
      label: 'Habit Tracker',
      icon: <Target className="w-[19px] h-[19px]" />,
      visible: state.settings.showModules.habits,
    },
    {
      id: 'pomodoro',
      label: 'Pomodoro',
      icon: <Timer className="w-[19px] h-[19px]" />,
      visible: state.settings.showModules.pomodoro,
    },
    {
      id: 'countdown',
      label: 'Countdown',
      icon: <CalendarHeart className="w-[19px] h-[19px]" />,
      visible: state.settings.showModules.countdown,
    },
    {
      id: 'matrix',
      label: 'Eisenhower Matrix',
      icon: <LayoutGrid className="w-[19px] h-[19px]" />,
      visible: state.settings.showModules.matrix,
    },
  ];

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      pushToast('Workspace synced locally');
    }, 550);
  };

  return (
    <aside
      aria-label="Primary navigation rail"
      className="w-[52px] shrink-0 h-full bg-[var(--bg-rail)] border-r border-[var(--border-subtle)] flex flex-col items-center py-3 select-none z-30"
    >
      {/* Top Avatar + Account Dropdown */}
      <div className="relative mb-4" ref={avatarRef}>
        <button
          type="button"
          onClick={() => setAvatarOpen((v) => !v)}
          title={`${state.settings.userName} — Account & Settings`}
          aria-label="Account and Settings"
          className="relative w-8 h-8 rounded-full bg-gradient-to-br from-[#4772FA] to-[#6C8CFF] text-white text-xs font-semibold flex items-center justify-center shadow-sm hover:opacity-90 transition cursor-pointer"
        >
          {initials}
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#20C997] border-2 border-[var(--bg-rail)]" />
        </button>

        {avatarOpen && (
          <div className="absolute left-11 top-0 w-56 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl py-1.5 z-50 text-sm">
            <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
              <div className="font-semibold text-[var(--text-primary)] truncate">
                {state.settings.userName}
              </div>
              <div className="text-xs text-[var(--text-muted)]">Rit Local Workspace</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAvatarOpen(false);
                setStatsOpen(true);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>Statistics</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' });
              }}
              className="w-full px-3 py-2 flex items-center justify-between text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {state.settings.theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[var(--text-secondary)]" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--text-secondary)]" />
                )}
                <span>{state.settings.theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAvatarOpen(false);
                setShortcutsOpen(true);
              }}
              className="w-full px-3 py-2 flex items-center justify-between text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>Shortcuts</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">?</span>
            </button>
            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <button
              type="button"
              onClick={() => {
                setAvatarOpen(false);
                setSettingsOpen(true);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>Settings</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Module Stack */}
      <nav className="flex flex-col items-center gap-1.5 flex-1">
        {modules
          .filter((m) => m.visible)
          .map((mod) => {
            const active = selection.module === mod.id;
            const showPomoTick = mod.id === 'pomodoro' && pomo.running;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setModule(mod.id)}
                title={mod.label}
                aria-label={mod.label}
                aria-current={active ? 'page' : undefined}
                className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                {mod.icon}
                {showPomoTick && (
                  <span className="absolute -bottom-1 px-1 rounded bg-[var(--accent)] text-white text-[9px] font-semibold leading-tight tabular-nums">
                    {formatTimerClock(
                      pomo.mode === 'pomo' ? pomo.secondsRemaining : pomo.elapsedSeconds
                    )}
                  </span>
                )}
              </button>
            );
          })}

        {/* Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          title="Search (Ctrl+K)"
          aria-label="Search"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
        >
          <Search className="w-[19px] h-[19px]" />
        </button>
      </nav>

      {/* Bottom Utilities */}
      <div className="flex flex-col items-center gap-1.5 mt-auto">
        <button
          type="button"
          onClick={handleSync}
          title="Sync Workspace"
          aria-label="Sync Workspace"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-[17px] h-[17px] ${syncing ? 'animate-spin text-[var(--accent)]' : ''}`} />
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            title="Notifications"
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
          >
            <Bell className="w-[17px] h-[17px]" />
            {dueNotifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--priority-high)]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute left-11 bottom-0 w-80 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl z-50 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-sm font-semibold">Reminders & Due Today</span>
                <span className="text-xs text-[var(--text-muted)]">{dueNotifications.length}</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {dueNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                    All caught up! No overdue or due-today tasks.
                  </div>
                ) : (
                  dueNotifications.map((t) => (
                    <div
                      key={t.id}
                      className="px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-[var(--bg-surface-hover)]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(t.id)}
                        title="Complete task"
                        className="w-4 h-4 rounded border border-[var(--text-muted)] hover:border-[var(--accent)] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Check className="w-2.5 h-2.5 opacity-0 hover:opacity-100" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setListTarget('today');
                          selectTask(t.id);
                          setNotifOpen(false);
                        }}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {t.title}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isOverdue(t.dueDate, t.completed)
                              ? 'text-[var(--priority-high)]'
                              : 'text-[var(--accent-text)]'
                          }`}
                        >
                          {formatShortDate(t.dueDate)} {t.dueTime || ''}
                        </div>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          title="Help & Keyboard Shortcuts (?)"
          aria-label="Help and Keyboard Shortcuts"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-[17px] h-[17px]" />
        </button>
      </div>
    </aside>
  );
};
