import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AccentColor } from '../../types';

const ACCENTS: Array<{ id: AccentColor; label: string; hex: string }> = [
  { id: 'blue', label: 'TickTick Blue', hex: '#4772FA' },
  { id: 'indigo', label: 'Indigo', hex: '#6366F1' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B' },
  { id: 'rose', label: 'Rose', hex: '#F43F5E' },
];

export const SettingsModal: React.FC = () => {
  const {
    state,
    settingsOpen,
    setSettingsOpen,
    updateSettings,
    exportDataJSON,
    importDataJSON,
    resetDemoData,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<'general' | 'appearance' | 'modules' | 'data'>('appearance');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!settingsOpen) return null;

  const handleExport = () => {
    const json = exportDataJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported JSON backup');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importDataJSON(String(reader.result || ''));
      pushToast(ok ? 'Workspace imported successfully' : 'Invalid backup file');
    };
    reader.readAsText(file);
  };

  return (
    <div
      onClick={() => setSettingsOpen(false)}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Settings"
        className="w-full max-w-2xl h-[500px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl flex overflow-hidden"
      >
        {/* Left Settings Nav */}
        <div className="w-44 bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] p-3 flex flex-col gap-1 text-xs">
          <div className="px-2.5 py-2 text-sm font-semibold">Settings</div>
          {(
            [
              ['appearance', 'Appearance'],
              ['general', 'Preferences'],
              ['modules', 'Tab Bar Modules'],
              ['data', 'Backup & Data'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[var(--bg-selected)] text-[var(--accent-text)] font-medium'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right Content */}
        <div className="flex-1 flex flex-col">
          <div className="h-12 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-sm font-semibold capitalize">{tab}</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {tab === 'appearance' && (
              <>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-2">
                    Theme Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['dark', 'light'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSettings({ theme: mode })}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          state.settings.theme === mode
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="font-semibold capitalize">{mode} Theme</div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          {mode === 'dark'
                            ? 'Charcoal surfaces for focused low-light work'
                            : 'Crisp bright daylight canvas'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-2">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {ACCENTS.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => updateSettings({ accentColor: acc.id })}
                        className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 cursor-pointer ${
                          state.settings.accentColor === acc.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: acc.hex }}
                        />
                        <span>{acc.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'general' && (
              <div className="space-y-4">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={state.settings.userName}
                    onChange={(e) => updateSettings({ userName: e.target.value })}
                    className="w-full max-w-xs px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  />
                </div>

                <label className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] cursor-pointer">
                  <div>
                    <div className="font-medium">Smart Date & Tag Recognition (NLP)</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Automatically parse dates, !priorities, and #tags while typing
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.smartDateParsing}
                    onChange={(e) => updateSettings({ smartDateParsing: e.target.checked })}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] cursor-pointer">
                  <div>
                    <div className="font-medium">Task Completion Sound</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Play a subtle chime when completing tasks or habits
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.completionSound}
                    onChange={(e) => updateSettings({ completionSound: e.target.checked })}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-1">Week Starts On</label>
                    <select
                      value={state.settings.weekStartsOn}
                      onChange={(e) =>
                        updateSettings({ weekStartsOn: Number(e.target.value) as 0 | 1 })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                    >
                      <option value={0}>Sunday</option>
                      <option value={1}>Monday</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Pomodoro Focus (Minutes)</label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={state.settings.pomoDurationMinutes}
                      onChange={(e) =>
                        updateSettings({ pomoDurationMinutes: Math.max(5, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === 'modules' && (
              <div className="space-y-3">
                <p className="text-[var(--text-muted)]">
                  Choose which productivity modules appear on the left navigation rail:
                </p>
                {(
                  [
                    ['calendar', 'Calendar View'],
                    ['habits', 'Habit Tracker'],
                    ['pomodoro', 'Pomodoro Focus Timer'],
                    ['countdown', 'Countdown Dates'],
                    ['matrix', 'Eisenhower Matrix'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <span className="font-medium">{label}</span>
                    <input
                      type="checkbox"
                      checked={state.settings.showModules[key]}
                      onChange={(e) =>
                        updateSettings({
                          showModules: {
                            ...state.settings.showModules,
                            [key]: e.target.checked,
                          },
                        })
                      }
                      className="accent-[var(--accent)] w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            )}

            {tab === 'data' && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Export Workspace Backup</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Download all tasks, lists, habits, and focus sessions as JSON
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-surface)] flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Import JSON Backup</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Restore a previously exported workspace file
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-surface)] flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-[var(--priority-high)]">
                      Reset to Demo Data
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Restore initial Welcome tasks, lists, habits, and countdowns
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="px-3 py-1.5 rounded-lg border border-[var(--priority-high)]/50 text-[var(--priority-high)] hover:bg-[var(--priority-high)]/10 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
