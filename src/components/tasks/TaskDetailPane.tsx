import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Copy,
  Eye,
  Flag,
  Hash,
  ListTodo,
  MessageSquare,
  MoreHorizontal,
  PenLine,
  Pin,
  Play,
  Plus,
  Repeat,
  Send,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Priority, RepeatFrequency } from '../../types';
import { addDaysISO, formatShortDate, isOverdue, todayISO } from '../../utils/date';
import { getPriorityColor, getPriorityLabel, PriorityCheckbox } from '../common/PriorityCheckbox';

export const TaskDetailPane: React.FC = () => {
  const {
    state,
    selection,
    selectTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    duplicateTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addComment,
    startFocusForTask,
  } = useApp();

  const task = useMemo(
    () => state.tasks.find((t) => t.id === selection.selectedTaskId && !t.deleted),
    [state.tasks, selection.selectedTaskId]
  );

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [markdownPreview, setMarkdownPreview] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [addingTag, setAddingTag] = useState(false);

  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [priorityMenuOpen, setPriorityMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  if (!task) {
    return (
      <aside
        aria-label="Task detail inspector"
        className="w-[340px] lg:w-[380px] shrink-0 h-full bg-[var(--bg-detail)] hidden md:flex flex-col items-center justify-center p-8 text-center select-none"
      >
        {/* Minimalist TickTick-style desk/notebook SVG illustration */}
        <svg
          width="120"
          height="110"
          viewBox="0 0 120 110"
          fill="none"
          className="opacity-30 text-[var(--text-muted)] mb-4"
        >
          <rect x="26" y="20" width="68" height="72" rx="8" stroke="currentColor" strokeWidth="2" />
          <path d="M40 38H80" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 52H74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 66H64" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="86" cy="76" r="14" fill="var(--bg-detail)" stroke="currentColor" strokeWidth="2" />
          <path
            d="M81 76L84.5 79.5L91 72.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="text-xs text-[var(--text-muted)]">Select a task to view or edit details</p>
      </aside>
    );
  }

  const today = todayISO();
  const overdue = isOverdue(task.dueDate, task.completed);
  const subtasksVisible = showSubtasks || task.subtasks.length > 0;
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    addSubtask(task.id, newSubtaskTitle);
    setNewSubtaskTitle('');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(task.id, commentText);
    setCommentText('');
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTagInput.replace(/^#/, '').trim();
    if (clean && !task.tags.includes(clean)) {
      updateTask(task.id, { tags: [...task.tags, clean] });
    }
    setNewTagInput('');
    setAddingTag(false);
  };

  return (
    <aside
      aria-label="Task detail inspector"
      className="w-[340px] lg:w-[390px] shrink-0 h-full bg-[var(--bg-detail)] flex flex-col"
    >
      {/* Top Toolbar */}
      <div className="h-12 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <PriorityCheckbox
            priority={task.priority}
            completed={task.completed}
            onToggle={() => toggleTaskComplete(task.id)}
          />
          <span className="h-4 w-px bg-[var(--border-strong)]" />

          {/* Due Date & Repeat Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDateMenuOpen((v) => !v);
                setPriorityMenuOpen(false);
              }}
              className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
                overdue
                  ? 'text-[var(--priority-high)] font-medium'
                  : task.dueDate
                    ? 'text-[var(--accent-text)] font-medium'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {task.dueDate
                  ? `${formatShortDate(task.dueDate)}${task.dueTime ? ` ${task.dueTime}` : ''}`
                  : 'Due Date'}
              </span>
              {task.repeat !== 'none' && <Repeat className="w-3 h-3 opacity-80" />}
            </button>

            {dateMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-64 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl p-3 z-50 space-y-3 text-xs">
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, { dueDate: today })}
                    className="py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, { dueDate: addDaysISO(today, 1) })}
                    className="py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  >
                    Tom
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, { dueDate: addDaysISO(today, 7) })}
                    className="py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  >
                    +7d
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(task.id, {
                        dueDate: undefined,
                        dueTime: undefined,
                        repeat: 'none',
                      })
                    }
                    className="py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--priority-high)]/15 text-[var(--text-muted)] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={task.dueDate || ''}
                      onChange={(e) =>
                        updateTask(task.id, { dueDate: e.target.value || undefined })
                      }
                      className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border-strong)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                      Time
                    </label>
                    <input
                      type="time"
                      value={task.dueTime || ''}
                      onChange={(e) =>
                        updateTask(task.id, {
                          dueTime: e.target.value || undefined,
                          dueDate: task.dueDate || today,
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-[var(--bg-input)] border border-[var(--border-strong)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                    Repeat
                  </label>
                  <select
                    value={task.repeat}
                    onChange={(e) =>
                      updateTask(task.id, { repeat: e.target.value as RepeatFrequency })
                    }
                    className="w-full px-2 py-1.5 rounded bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  >
                    <option value="none">None</option>
                    <option value="daily">Daily</option>
                    <option value="weekdays">Every Weekday (Mon–Fri)</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setDateMenuOpen(false)}
                  className="w-full py-1.5 rounded-lg bg-[var(--accent)] text-white font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Top Icons: Pin, Start Focus, Priority Flag */}
        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={() => updateTask(task.id, { pinned: !task.pinned })}
            title={task.pinned ? 'Unpin task' : 'Pin task to top'}
            className={`p-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
              task.pinned ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => startFocusForTask(task.id)}
            title="Start Pomodoro Focus on this task"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPriorityMenuOpen((v) => !v);
                setDateMenuOpen(false);
              }}
              title={`Priority: ${getPriorityLabel(task.priority)}`}
              aria-label="Set task priority"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              style={{ color: getPriorityColor(task.priority) }}
            >
              <Flag className="w-4 h-4" />
            </button>
            {priorityMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl py-1 z-50 text-xs">
                {([5, 3, 1, 0] as Priority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      updateTask(task.id, { priority: p });
                      setPriorityMenuOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
                      task.priority === p ? 'font-semibold text-[var(--accent-text)]' : ''
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" style={{ color: getPriorityColor(p) }} />
                    <span>{getPriorityLabel(p)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => selectTask(null)}
            title="Close detail pane"
            aria-label="Close detail pane"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Detail Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {/* Editable Title + Subtask Toggle */}
        <div className="flex items-start gap-2">
          <input
            type="text"
            value={task.title}
            onChange={(e) => updateTask(task.id, { title: e.target.value })}
            placeholder="Task title..."
            className={`flex-1 bg-transparent text-[17px] font-semibold leading-snug focus:outline-none ${
              task.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowSubtasks((v) => !v)}
            title="Toggle subtasks checklist"
            aria-label="Toggle subtasks checklist"
            className={`p-1.5 rounded-lg shrink-0 hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
              subtasksVisible ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <ListTodo className="w-4 h-4" />
          </button>
        </div>

        {/* Tags Pills Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {task.tags.map((tg) => {
            const tagObj = state.tags.find((item) => item.name === tg);
            const color = tagObj?.color || '#4772FA';
            return (
              <span
                key={tg}
                className="inline-flex items-center gap-1 text-[11.5px] px-2 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: `${color}20`, color }}
              >
                <span>#{tg}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateTask(task.id, { tags: task.tags.filter((x) => x !== tg) })
                  }
                  className="hover:opacity-70 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}

          {addingTag ? (
            <form onSubmit={handleAddTag} className="inline-flex items-center">
              <input
                type="text"
                autoFocus
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onBlur={() => setAddingTag(false)}
                placeholder="tag name..."
                className="w-24 px-2 py-0.5 text-xs rounded-full bg-[var(--bg-input)] border border-[var(--accent)] focus:outline-none"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingTag(true)}
              className="inline-flex items-center gap-1 text-[11.5px] px-2 py-0.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Hash className="w-3 h-3" />
              <span>Add tag</span>
            </button>
          )}
        </div>

        {/* Description / Markdown Notes */}
        <div>
          {markdownPreview ? (
            <div
              onClick={() => setMarkdownPreview(false)}
              className="min-h-[120px] text-[13.5px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap rounded-lg p-2 bg-[var(--bg-surface)]/50 cursor-text"
            >
              {task.description || 'No description'}
            </div>
          ) : (
            <textarea
              value={task.description}
              onChange={(e) => updateTask(task.id, { description: e.target.value })}
              placeholder="Description (supports Markdown notes, links, and ideas)..."
              rows={6}
              className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          )}
        </div>

        {/* Subtasks Checklist Section */}
        {subtasksVisible && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="font-medium flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5" />
                Subtasks
              </span>
              {task.subtasks.length > 0 && (
                <span className="tabular-nums">
                  {completedSubtasks}/{task.subtasks.length}
                </span>
              )}
            </div>

            {task.subtasks.length > 0 && (
              <div className="h-1 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all"
                  style={{
                    width: `${(completedSubtasks / task.subtasks.length) * 100}%`,
                  }}
                />
              </div>
            )}

            <div className="space-y-1">
              {task.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className="group flex items-center gap-2 py-1 px-1.5 rounded-md hover:bg-[var(--bg-surface-hover)]"
                >
                  <PriorityCheckbox
                    priority={0}
                    completed={sub.completed}
                    size="sm"
                    onToggle={() => toggleSubtask(task.id, sub.id)}
                  />
                  <span
                    className={`flex-1 text-xs ${
                      sub.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteSubtask(task.id, sub.id)}
                    className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSubtask} className="flex items-center gap-2 pt-1">
              <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Add subtask..."
                className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </form>
          </div>
        )}

        {/* Comments Drawer */}
        {showComments && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Comments ({task.comments.length})
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {task.comments.map((c) => (
                <div
                  key={c.id}
                  className="p-2 rounded-lg bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                >
                  <div>{c.text}</div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-1">
                    {new Date(c.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddComment} className="flex items-center gap-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Metadata / Pomos Summary */}
        {(task.completedPomos || 0) > 0 && (
          <div className="text-[11px] text-[var(--text-muted)] pt-2">
            🍅 Completed Pomodoros: <span className="font-semibold">{task.completedPomos}</span>
          </div>
        )}
      </div>

      {/* Bottom Bar */}
      <div className="h-11 px-4 border-t border-[var(--border-subtle)] flex items-center justify-between shrink-0 text-xs text-[var(--text-secondary)]">
        {/* Move to List Dropdown */}
        <select
          aria-label="Move task to list"
          value={task.listId}
          onChange={(e) => updateTask(task.id, { listId: e.target.value, sectionId: undefined })}
          className="bg-transparent text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none cursor-pointer max-w-[150px] truncate"
        >
          <option value="inbox" className="bg-[var(--bg-elevated)]">
            📥 Inbox
          </option>
          {state.lists.map((l) => (
            <option key={l.id} value={l.id} className="bg-[var(--bg-elevated)]">
              {l.emoji || '📋'} {l.name}
            </option>
          ))}
        </select>

        {/* Bottom Right Icons: Markdown Preview, Comments, More Actions */}
        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={() => setMarkdownPreview((v) => !v)}
            title={markdownPreview ? 'Edit notes' : 'Preview notes'}
            className={`p-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
              markdownPreview ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {markdownPreview ? <PenLine className="w-3.5 h-3.5" /> : <Type className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            title="Comments"
            className={`relative p-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer ${
              showComments ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {task.comments.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 text-[9px] bg-[var(--accent)] text-white rounded-full w-3.5 h-3.5 flex items-center justify-center">
                {task.comments.length}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              title="More task actions"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 bottom-9 w-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl py-1 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    duplicateTask(task.id);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate Task</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMarkdownPreview((v) => !v);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Toggle Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteTask(task.id);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--priority-high)] hover:bg-[var(--priority-high)]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Move to Trash</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
