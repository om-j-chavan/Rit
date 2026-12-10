import React, { useMemo, useState } from 'react';
import { Check, Flame, LayoutGrid, List as ListIcon, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Habit } from '../../types';
import {
  addDaysISO,
  getMonthGrid,
  getRecent7Days,
  toISODate,
  todayISO,
} from '../../utils/date';

const HABIT_ICONS = ['💧', '📚', '🧘', '🏃', '🥗', '💤', '✍️', '🎸', '☀️', '💊'];
const HABIT_COLORS = ['#4772FA', '#20C997', '#F5A623', '#E04F5F', '#8B5CF6', '#EC4899'];

function computeStreak(habit: Habit, today: string): { current: number; best: number; total: number } {
  const total = Object.keys(habit.checkIns).filter((k) => habit.checkIns[k]).length;
  let current = 0;
  let cursor = habit.checkIns[today] ? today : addDaysISO(today, -1);
  while (habit.checkIns[cursor]) {
    current++;
    cursor = addDaysISO(cursor, -1);
  }

  // Compute best streak across sorted keys
  const dates = Object.keys(habit.checkIns)
    .filter((k) => habit.checkIns[k])
    .sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const d of dates) {
    if (prev && addDaysISO(prev, 1) === d) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = d;
  }
  return { current, best, total };
}

export const HabitView: React.FC = () => {
  const { state, addHabit, toggleHabitCheckIn, setHabitNote, deleteHabit } = useApp();

  const today = todayISO();
  const recent7 = useMemo(() => getRecent7Days(), []);
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(
    state.habits[0]?.id || null
  );
  const [sectionFilter, setSectionFilter] = useState<'all' | Habit['section']>('all');
  const [gridView, setGridView] = useState(false);

  // Add Habit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('💧');
  const [color, setColor] = useState('#4772FA');
  const [section, setSection] = useState<Habit['section']>('morning');
  const [goalDays, setGoalDays] = useState(7);
  const [quote, setQuote] = useState('');

  const filteredHabits = useMemo(() => {
    return state.habits.filter(
      (h) => !h.archived && (sectionFilter === 'all' || h.section === sectionFilter)
    );
  }, [state.habits, sectionFilter]);

  const selectedHabit = useMemo(
    () => state.habits.find((h) => h.id === selectedHabitId) || filteredHabits[0] || null,
    [state.habits, selectedHabitId, filteredHabits]
  );

  const monthCells = useMemo(() => {
    const now = new Date();
    return getMonthGrid(now.getFullYear(), now.getMonth(), state.settings.weekStartsOn);
  }, [state.settings.weekStartsOn]);

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({
      name: name.trim(),
      icon,
      color,
      section,
      goalDaysPerWeek: goalDays,
      quote: quote.trim() || undefined,
    });
    setName('');
    setQuote('');
    setModalOpen(false);
  };

  return (
    <div className="flex-1 h-full flex bg-[var(--bg-main)] overflow-hidden">
      {/* Left Column: 7-Day Strip + Habits List or Grid */}
      <div className="flex-1 min-w-0 h-full flex flex-col border-r border-[var(--border-subtle)]">
        {/* Header */}
        <header className="h-12 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-[17px] font-semibold">Habit</h1>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as 'all' | Habit['section'])}
              className="text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 text-[var(--text-secondary)] cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="anytime">Anytime</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGridView((v) => !v)}
              title={gridView ? 'List view' : 'Grid heatmap view'}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              {gridView ? <ListIcon className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              title="Add Habit"
              aria-label="Add Habit"
              className="p-1.5 rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 7-Day Date Strip */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] grid grid-cols-7 gap-2 shrink-0">
          {recent7.map((d) => {
            const iso = toISODate(d);
            const active = iso === selectedDate;
            const isT = iso === today;
            const doneCount = filteredHabits.filter((h) => h.checkIns[iso]).length;
            const totalCount = filteredHabits.length;
            const allDone = totalCount > 0 && doneCount === totalCount;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(iso)}
                className={`py-1.5 rounded-xl flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <span
                  className={`text-[10.5px] ${
                    isT || active ? 'text-[var(--accent-text)] font-semibold' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {d.toLocaleDateString('en-US', { weekday: 'short' })}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isT || active ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {d.getDate()}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border ${
                    allDone
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : doneCount > 0
                        ? 'border-[var(--accent)] text-[var(--accent-text)]'
                        : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                  }`}
                >
                  {allDone ? <Check className="w-3 h-3" /> : `${doneCount}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Habits List / Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filteredHabits.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-3xl mb-3">
                ⏰
              </div>
              <h2 className="text-sm font-semibold">Develop a habit</h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">Every little bit counts</p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium cursor-pointer"
              >
                + Add First Habit
              </button>
            </div>
          ) : gridView ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {filteredHabits.map((h) => {
                const stats = computeStreak(h, today);
                const checked = Boolean(h.checkIns[selectedDate]);
                return (
                  <div
                    key={h.id}
                    onClick={() => setSelectedHabitId(h.id)}
                    className={`p-4 rounded-xl bg-[var(--bg-surface)] border cursor-pointer transition-all ${
                      selectedHabit?.id === h.id
                        ? 'border-[var(--accent)]'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-base"
                          style={{ backgroundColor: `${h.color}25` }}
                        >
                          {h.icon}
                        </span>
                        <div>
                          <div className="text-sm font-semibold">{h.name}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            Streak: {stats.current}d • Total: {stats.total}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleHabitCheckIn(h.id, selectedDate);
                        }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center border transition cursor-pointer ${
                          checked
                            ? 'text-white border-transparent'
                            : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                        }`}
                        style={{ backgroundColor: checked ? h.color : 'transparent' }}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Mini 7-day dots */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {recent7.map((d) => {
                        const iso = toISODate(d);
                        const ok = Boolean(h.checkIns[iso]);
                        return (
                          <div
                            key={iso}
                            className="h-5 rounded flex items-center justify-center text-[10px]"
                            style={{
                              backgroundColor: ok ? h.color : 'var(--bg-main)',
                              color: ok ? '#fff' : 'var(--text-muted)',
                            }}
                          >
                            {d.getDate()}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHabits.map((h) => {
                const stats = computeStreak(h, today);
                const checked = Boolean(h.checkIns[selectedDate]);
                const active = selectedHabit?.id === h.id;
                return (
                  <div
                    key={h.id}
                    onClick={() => setSelectedHabitId(h.id)}
                    className={`px-4 py-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--bg-selected)] border-[var(--accent)]/60'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleHabitCheckIn(h.id, selectedDate);
                        }}
                        aria-label={`Check in ${h.name}`}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 transition-transform active:scale-95 cursor-pointer relative"
                        style={{
                          backgroundColor: checked ? h.color : `${h.color}22`,
                          color: checked ? '#fff' : undefined,
                        }}
                      >
                        {checked ? <Check className="w-5 h-5 stroke-[2.5]" /> : h.icon}
                      </button>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{h.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)] capitalize">
                          {h.section} • Goal {h.goalDaysPerWeek}d/wk
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="flex items-center gap-1 text-xs font-medium text-[#F5A623]">
                        <Flame className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{stats.current}d</span>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {stats.total} check-ins
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Selected Habit Statistics & Monthly Check-in Grid */}
      <aside className="w-[340px] lg:w-[380px] shrink-0 h-full bg-[var(--bg-detail)] hidden md:flex flex-col p-5 overflow-y-auto">
        {!selectedHabit ? (
          <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
            Select a habit to inspect progress
          </div>
        ) : (
          (() => {
            const stats = computeStreak(selectedHabit, today);
            const currentMonth = new Date().getMonth();
            return (
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                      style={{ backgroundColor: `${selectedHabit.color}25` }}
                    >
                      {selectedHabit.icon}
                    </span>
                    <div>
                      <h2 className="text-base font-semibold">{selectedHabit.name}</h2>
                      {selectedHabit.quote && (
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {selectedHabit.quote}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteHabit(selectedHabit.id)}
                    title="Delete habit"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--priority-high)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* 3 Metric Cards */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] text-center">
                    <div className="text-lg font-bold tabular-nums">{stats.current}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">Current Streak</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] text-center">
                    <div className="text-lg font-bold tabular-nums">{stats.best}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">Best Streak</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] text-center">
                    <div className="text-lg font-bold tabular-nums">{stats.total}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">Total Check-ins</div>
                  </div>
                </div>

                {/* Monthly Check-In Calendar */}
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>
                      {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <span className="text-[11px] font-normal text-[var(--text-muted)]">
                      Tap any day to check in
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-muted)]">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                      <div key={i}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {monthCells.map((d) => {
                      const iso = toISODate(d);
                      const inMonth = d.getMonth() === currentMonth;
                      const ok = Boolean(selectedHabit.checkIns[iso]);
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => toggleHabitCheckIn(selectedHabit.id, iso)}
                          className={`h-7 rounded-lg text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                            inMonth ? '' : 'opacity-30'
                          }`}
                          style={{
                            backgroundColor: ok ? selectedHabit.color : 'var(--bg-main)',
                            color: ok ? '#fff' : 'var(--text-secondary)',
                          }}
                        >
                          {d.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Daily Habit Journal Note */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--text-secondary)]">
                    Check-in Log ({selectedDate})
                  </label>
                  <textarea
                    rows={3}
                    value={selectedHabit.notes[selectedDate] || ''}
                    onChange={(e) =>
                      setHabitNote(selectedHabit.id, selectedDate, e.target.value)
                    }
                    placeholder="How did this habit go on this day?"
                    className="w-full p-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none text-xs resize-none"
                  />
                </div>
              </div>
            );
          })()
        )}
      </aside>

      {/* Add Habit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddHabit}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Create Habit</h3>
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
                <label className="block text-[var(--text-secondary)] mb-1">Habit Name</label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Morning Run, Journal"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Icon</label>
                <div className="flex flex-wrap gap-1.5">
                  {HABIT_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-base cursor-pointer ${
                        icon === ic ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]' : 'bg-[var(--bg-surface)]'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Color</label>
                <div className="flex gap-2">
                  {HABIT_COLORS.map((c) => (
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Time of Day</label>
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value as Habit['section'])}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="anytime">Anytime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Days / Week</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={goalDays}
                    onChange={(e) => setGoalDays(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">
                  Motivation Quote (Optional)
                </label>
                <input
                  type="text"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Why does this matter?"
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                />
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
                Save Habit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
