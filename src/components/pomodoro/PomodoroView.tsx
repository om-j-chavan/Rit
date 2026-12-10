import React, { useMemo, useState } from 'react';
import { ChevronRight, Pause, Play, Plus, RotateCcw, Square, Trash2, Volume2, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { formatFocusMinutes, formatTimerClock, todayISO } from '../../utils/date';
import { AmbientSoundType, ambientNoise } from '../../utils/sound';

const AMBIENT_OPTIONS: Array<{ id: AmbientSoundType; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'white', label: 'White Noise' },
  { id: 'brown', label: 'Deep Focus' },
  { id: 'forest', label: 'Breeze' },
];

export const PomodoroView: React.FC = () => {
  const { state, pomo, setPomo, addFocusSession, deleteFocusSession } = useApp();

  const [ambient, setAmbient] = useState<AmbientSoundType>('none');
  const [ambientVol, setAmbientVol] = useState(0.25);
  const [manualModal, setManualModal] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(25);
  const [manualTaskId, setManualTaskId] = useState('');
  const [manualNote, setManualNote] = useState('');

  const activeTasks = useMemo(
    () => state.tasks.filter((t) => !t.deleted && !t.completed),
    [state.tasks]
  );

  const today = todayISO();

  const stats = useMemo(() => {
    const todaySessions = state.focusSessions.filter(
      (s) => s.startTime.slice(0, 10) === today
    );
    const todaySeconds = todaySessions.reduce((acc, s) => acc + s.durationSeconds, 0);
    const totalSeconds = state.focusSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
    return {
      todayCount: todaySessions.length,
      todayFocus: formatFocusMinutes(todaySeconds),
      totalCount: state.focusSessions.length,
      totalFocus: formatFocusMinutes(totalSeconds),
    };
  }, [state.focusSessions, today]);

  const totalPomoSeconds =
    pomo.phase === 'focus'
      ? state.settings.pomoDurationMinutes * 60
      : pomo.phase === 'shortBreak'
        ? state.settings.shortBreakMinutes * 60
        : state.settings.longBreakMinutes * 60;

  const progressRatio =
    pomo.mode === 'pomo'
      ? 1 - pomo.secondsRemaining / Math.max(1, totalPomoSeconds)
      : (pomo.elapsedSeconds % 3600) / 3600;

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progressRatio)));

  const handleToggleRun = () => {
    setPomo((prev) => ({
      ...prev,
      running: !prev.running,
      sessionStartISO: prev.sessionStartISO || new Date().toISOString(),
    }));
  };

  const handleStopAndSave = () => {
    const elapsed =
      pomo.mode === 'stopwatch'
        ? pomo.elapsedSeconds
        : totalPomoSeconds - pomo.secondsRemaining;
    if (elapsed >= 60 && pomo.phase === 'focus') {
      const linked = pomo.linkedTaskId
        ? state.tasks.find((t) => t.id === pomo.linkedTaskId)
        : undefined;
      addFocusSession({
        taskId: linked?.id,
        taskTitle: linked?.title || 'Focus Session',
        mode: pomo.mode,
        startTime: pomo.sessionStartISO || new Date(Date.now() - elapsed * 1000).toISOString(),
        endTime: new Date().toISOString(),
        durationSeconds: elapsed,
      });
    }
    setPomo((prev) => ({
      ...prev,
      running: false,
      secondsRemaining: totalPomoSeconds,
      elapsedSeconds: 0,
      sessionStartISO: undefined,
    }));
  };

  const switchMode = (mode: 'pomo' | 'stopwatch') => {
    setPomo({
      mode,
      phase: 'focus',
      running: false,
      secondsRemaining: state.settings.pomoDurationMinutes * 60,
      elapsedSeconds: 0,
      linkedTaskId: pomo.linkedTaskId,
    });
  };

  const switchPhase = (phase: 'focus' | 'shortBreak' | 'longBreak') => {
    const mins =
      phase === 'focus'
        ? state.settings.pomoDurationMinutes
        : phase === 'shortBreak'
          ? state.settings.shortBreakMinutes
          : state.settings.longBreakMinutes;
    setPomo((prev) => ({
      ...prev,
      mode: 'pomo',
      phase,
      running: false,
      secondsRemaining: mins * 60,
      sessionStartISO: undefined,
    }));
  };

  const selectAmbient = (sound: AmbientSoundType) => {
    setAmbient(sound);
    ambientNoise.start(sound, ambientVol);
  };

  const handleAddManualRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const secs = Math.max(1, manualMinutes) * 60;
    const end = new Date();
    const start = new Date(end.getTime() - secs * 1000);
    const linked = manualTaskId ? state.tasks.find((t) => t.id === manualTaskId) : undefined;
    addFocusSession({
      taskId: linked?.id,
      taskTitle: linked?.title || 'Manual Focus Log',
      mode: 'pomo',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      durationSeconds: secs,
      note: manualNote.trim() || undefined,
    });
    setManualNote('');
    setManualModal(false);
  };

  return (
    <div className="flex-1 h-full flex flex-col md:flex-row bg-[var(--bg-main)] overflow-hidden">
      {/* Left Timer Pane */}
      <div className="flex-1 h-full flex flex-col border-r border-[var(--border-subtle)] p-5">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <h1 className="text-[17px] font-semibold">Pomodoro</h1>

          {/* Pomo / Stopwatch Segmented Pill */}
          <div className="flex items-center bg-[var(--bg-surface)] rounded-full p-0.5 text-xs">
            <button
              type="button"
              onClick={() => switchMode('pomo')}
              className={`px-4 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                pomo.mode === 'pomo'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Pomo
            </button>
            <button
              type="button"
              onClick={() => switchMode('stopwatch')}
              className={`px-4 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                pomo.mode === 'stopwatch'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Stopwatch
            </button>
          </div>

          <button
            type="button"
            onClick={() => setManualModal(true)}
            title="Add manual focus record"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Center Timer Canvas */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          {/* Focus Task Linker */}
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>Focus</span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={pomo.linkedTaskId || ''}
              onChange={(e) =>
                setPomo((prev) => ({ ...prev, linkedTaskId: e.target.value || undefined }))
              }
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1 text-xs text-[var(--text-primary)] max-w-[230px] truncate cursor-pointer"
            >
              <option value="">Free Focus (No task linked)</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          {pomo.mode === 'pomo' && (
            <div className="flex items-center gap-2 text-xs">
              {(
                [
                  ['focus', `Focus (${state.settings.pomoDurationMinutes}m)`],
                  ['shortBreak', `Short Break (${state.settings.shortBreakMinutes}m)`],
                  ['longBreak', `Long Break (${state.settings.longBreakMinutes}m)`],
                ] as const
              ).map(([ph, lbl]) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => switchPhase(ph)}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    pomo.phase === ph
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {/* Circular Ring Timer */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                stroke="var(--bg-surface)"
                strokeWidth="6"
              />
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                stroke={pomo.phase === 'focus' ? 'var(--accent)' : '#20C997'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
                {formatTimerClock(
                  pomo.mode === 'pomo' ? pomo.secondsRemaining : pomo.elapsedSeconds
                )}
              </span>
              {pomo.running && (
                <span className="text-[11px] uppercase tracking-wider text-[var(--accent-text)] mt-1.5">
                  {pomo.mode === 'stopwatch'
                    ? 'Counting Up'
                    : pomo.phase === 'focus'
                      ? 'Focusing'
                      : 'On Break'}
                </span>
              )}
            </div>
          </div>

          {/* Start / Pause / Stop Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleRun}
              className="px-10 py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              {pomo.running ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>{pomo.sessionStartISO ? 'Resume' : 'Start'}</span>
                </>
              )}
            </button>

            {(pomo.running || pomo.sessionStartISO) && (
              <button
                type="button"
                onClick={handleStopAndSave}
                title="Stop & save session (if ≥1m)"
                className="p-2.5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-strong)] text-[var(--text-secondary)] cursor-pointer"
              >
                {pomo.mode === 'stopwatch' ? (
                  <Square className="w-4 h-4" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Ambient Sound Mixer */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Volume2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            {AMBIENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectAmbient(opt.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
                  ambient === opt.id
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            {ambient !== 'none' && (
              <input
                type="range"
                min={0.05}
                max={0.5}
                step={0.05}
                value={ambientVol}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAmbientVol(v);
                  ambientNoise.setVolume(v);
                }}
                aria-label="Ambient volume"
                className="w-16 accent-[var(--accent)] cursor-pointer"
              />
            )}
          </div>
        </div>
      </div>

      {/* Right Overview & Focus Record Pane */}
      <aside className="w-full md:w-[370px] lg:w-[410px] shrink-0 h-full bg-[var(--bg-detail)] p-5 flex flex-col overflow-hidden">
        <h2 className="text-sm font-semibold mb-3">Overview</h2>
        <div className="grid grid-cols-2 gap-2.5 mb-6 shrink-0">
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Today&apos;s Pomo</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{stats.todayCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Today&apos;s Focus</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{stats.todayFocus}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Total Pomo</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{stats.totalCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)]">Total Focus Duration</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{stats.totalFocus}</div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-3 shrink-0">
          <h2 className="text-sm font-semibold">Focus Record</h2>
          <button
            type="button"
            onClick={() => setManualModal(true)}
            title="Log focus record"
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {state.focusSessions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10">
              <span className="text-3xl mb-2">🍅</span>
              <p className="text-xs text-[var(--text-muted)]">No focus record yet</p>
            </div>
          ) : (
            state.focusSessions.map((sess) => {
              const start = new Date(sess.startTime);
              const end = new Date(sess.endTime);
              return (
                <div
                  key={sess.id}
                  className="group p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">
                      {sess.taskTitle || 'Focus Session'}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {start.toLocaleDateString()} •{' '}
                      {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                      {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {sess.note && (
                      <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {sess.note}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                      {formatFocusMinutes(sess.durationSeconds)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteFocusSession(sess.id)}
                      className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Manual Focus Record Modal */}
      {manualModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualRecord}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Add Focus Record</h3>
              <button
                type="button"
                onClick={() => setManualModal(false)}
                className="text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Task</label>
                <select
                  value={manualTaskId}
                  onChange={(e) => setManualTaskId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                >
                  <option value="">Free Focus Session</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                />
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Note</label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="What did you accomplish?"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setManualModal(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                Save Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
