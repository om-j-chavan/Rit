import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { formatFocusMinutes, getRecent7Days, toISODate } from '../../utils/date';

export const StatsModal: React.FC = () => {
  const { state, statsOpen, setStatsOpen } = useApp();

  const stats = useMemo(() => {
    const active = state.tasks.filter((t) => !t.deleted && !t.completed);
    const completed = state.tasks.filter((t) => !t.deleted && t.completed);
    const totalFocusSec = state.focusSessions.reduce((a, b) => a + b.durationSeconds, 0);
    const totalHabitCheckins = state.habits.reduce(
      (acc, h) => acc + Object.values(h.checkIns).filter(Boolean).length,
      0
    );

    const completionRate =
      active.length + completed.length > 0
        ? Math.round((completed.length / (active.length + completed.length)) * 100)
        : 0;

    // 7-day trend
    const days = getRecent7Days();
    const dailyBars = days.map((d) => {
      const iso = toISODate(d);
      const count = completed.filter(
        (t) => t.completedAt && t.completedAt.slice(0, 10) === iso
      ).length;
      const habitHits = state.habits.filter((h) => h.checkIns[iso]).length;
      return {
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        tasks: count,
        habits: habitHits,
      };
    });

    const maxBar = Math.max(1, ...dailyBars.map((b) => b.tasks + b.habits));

    return {
      activeCount: active.length,
      completedCount: completed.length,
      totalFocus: formatFocusMinutes(totalFocusSec),
      totalHabitCheckins,
      completionRate,
      dailyBars,
      maxBar,
    };
  }, [state.tasks, state.focusSessions, state.habits]);

  if (!statsOpen) return null;

  return (
    <div
      onClick={() => setStatsOpen(false)}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Productivity Statistics"
        className="w-full max-w-lg rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Productivity Overview</h2>
          <button
            type="button"
            onClick={() => setStatsOpen(false)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Completed</div>
            <div className="text-xl font-bold mt-1 tabular-nums text-[var(--accent-text)]">
              {stats.completedCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Active Tasks</div>
            <div className="text-xl font-bold mt-1 tabular-nums">{stats.activeCount}</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Focus Time</div>
            <div className="text-xl font-bold mt-1 tabular-nums">{stats.totalFocus}</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Habit Check-ins</div>
            <div className="text-xl font-bold mt-1 tabular-nums text-[#20C997]">
              {stats.totalHabitCheckins}
            </div>
          </div>
        </div>

        {/* 7-Day Activity Bar Chart */}
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Last 7 Days Activity</span>
            <span className="text-[var(--text-muted)]">
              Completion Rate: {stats.completionRate}%
            </span>
          </div>
          <div className="h-32 flex items-end gap-2 pt-2">
            {stats.dailyBars.map((b, i) => {
              const total = b.tasks + b.habits;
              const pct = Math.max(8, Math.round((total / stats.maxBar) * 100));
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                    {total > 0 ? total : ''}
                  </span>
                  <div
                    className="w-full max-w-[28px] rounded-t-md bg-[var(--accent)] transition-all"
                    style={{ height: `${total === 0 ? 4 : pct}%`, opacity: total === 0 ? 0.2 : 1 }}
                    title={`${b.tasks} tasks, ${b.habits} habits`}
                  />
                  <span className="text-[10.5px] text-[var(--text-muted)]">{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
