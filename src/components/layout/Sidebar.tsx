import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Folder as FolderIcon,
  FolderPlus,
  Hash,
  Inbox,
  Layers,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { isToday, isTomorrow, isWithinNext7Days } from '../../utils/date';
import { Priority, TaskViewMode } from '../../types';

const LIST_COLORS = ['#4772FA', '#20C997', '#F5A623', '#E04F5F', '#8B5CF6', '#EC4899'];
const LIST_EMOJIS = ['📋', '🚀', '📖', '🏃', '💼', '🏠', '🎯', '💡', '🛒', '🎧'];

export const Sidebar: React.FC = () => {
  const {
    state,
    selection,
    setListTarget,
    addList,
    deleteList,
    addFolder,
    updateFolder,
    deleteFolder,
    addTag,
    deleteTag,
    addFilter,
    deleteFilter,
    updateTask,
    updateSettings,
    setStatsOpen,
    pushToast,
  } = useApp();

  const [listsExpanded, setListsExpanded] = useState(true);
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const [tagsExpanded, setTagsExpanded] = useState(true);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Modals for creating list / folder / tag / filter
  const [listModalOpen, setListModalOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListEmoji, setNewListEmoji] = useState('📋');
  const [newListColor, setNewListColor] = useState('#4772FA');
  const [newListFolderId, setNewListFolderId] = useState('');
  const [newListView, setNewListView] = useState<TaskViewMode>('list');

  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#4772FA');

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [newFilterName, setNewFilterName] = useState('');
  const [newFilterPriority, setNewFilterPriority] = useState<Priority | ''>('');
  const [newFilterTag, setNewFilterTag] = useState('');

  const activeTasks = useMemo(
    () => state.tasks.filter((t) => !t.deleted && !t.completed),
    [state.tasks]
  );

  const counts = useMemo(() => {
    const todayCount = activeTasks.filter((t) => t.dueDate && (isToday(t.dueDate) || t.dueDate < new Date().toISOString().slice(0, 10))).length;
    const tomorrowCount = activeTasks.filter((t) => isTomorrow(t.dueDate)).length;
    const next7Count = activeTasks.filter((t) => isWithinNext7Days(t.dueDate)).length;
    const inboxCount = activeTasks.filter((t) => t.listId === 'inbox').length;
    const allCount = activeTasks.length;
    const completedCount = state.tasks.filter((t) => !t.deleted && t.completed).length;
    const trashCount = state.tasks.filter((t) => t.deleted).length;

    const listMap: Record<string, number> = {};
    const tagMap: Record<string, number> = {};
    for (const t of activeTasks) {
      listMap[t.listId] = (listMap[t.listId] || 0) + 1;
      for (const tg of t.tags) {
        tagMap[tg] = (tagMap[tg] || 0) + 1;
      }
    }
    return {
      todayCount,
      tomorrowCount,
      next7Count,
      inboxCount,
      allCount,
      completedCount,
      trashCount,
      listMap,
      tagMap,
    };
  }, [activeTasks, state.tasks]);

  if (selection.sidebarCollapsed) return null;

  const todayNumber = new Date().getDate();

  const handleDropOnList = (e: React.DragEvent, targetListId: string) => {
    e.preventDefault();
    setDragOverId(null);
    const taskId = e.dataTransfer.getData('text/task-id');
    if (taskId) {
      updateTask(taskId, { listId: targetListId, sectionId: undefined });
      const targetName =
        targetListId === 'inbox'
          ? 'Inbox'
          : state.lists.find((l) => l.id === targetListId)?.name || 'List';
      pushToast(`Moved task to ${targetName}`);
    }
  };

  const handleDropOnTag = (e: React.DragEvent, tagName: string) => {
    e.preventDefault();
    setDragOverId(null);
    const taskId = e.dataTransfer.getData('text/task-id');
    if (taskId) {
      const task = state.tasks.find((t) => t.id === taskId);
      if (task && !task.tags.includes(tagName)) {
        updateTask(taskId, { tags: [...task.tags, tagName] });
        pushToast(`Tagged task with #${tagName}`);
      }
    }
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const created = addList(
      newListName.trim(),
      newListEmoji,
      newListColor,
      newListFolderId || undefined,
      newListView
    );
    setNewListName('');
    setNewListFolderId('');
    setListModalOpen(false);
    setListTarget(created.id);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    addFolder(newFolderName.trim());
    setNewFolderName('');
    setAddingFolder(false);
  };

  const handleCreateTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    addTag(newTagName.trim(), newTagColor);
    setNewTagName('');
    setAddingTag(false);
  };

  const handleCreateFilter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilterName.trim()) return;
    addFilter({
      name: newFilterName.trim(),
      color: '#4772FA',
      priorities: newFilterPriority !== '' ? [newFilterPriority] : undefined,
      tags: newFilterTag ? [newFilterTag] : undefined,
    });
    setNewFilterName('');
    setNewFilterPriority('');
    setNewFilterTag('');
    setFilterModalOpen(false);
  };

  const smartItems: Array<{
    id: string;
    label: string;
    count: number;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    {
      id: 'all',
      label: 'All',
      count: counts.allCount,
      icon: <Layers className="w-4 h-4 text-[var(--text-secondary)]" />,
      visible: state.settings.showSmartLists.all,
    },
    {
      id: 'today',
      label: 'Today',
      count: counts.todayCount,
      icon: (
        <span className="w-4 h-4 rounded-[4px] border border-[var(--text-secondary)] text-[9px] font-bold flex items-center justify-center leading-none text-[var(--text-secondary)]">
          {todayNumber}
        </span>
      ),
      visible: true,
    },
    {
      id: 'tomorrow',
      label: 'Tomorrow',
      count: counts.tomorrowCount,
      icon: <Sunrise className="w-4 h-4 text-[var(--text-secondary)]" />,
      visible: state.settings.showSmartLists.tomorrow,
    },
    {
      id: 'next7days',
      label: 'Next 7 Days',
      count: counts.next7Count,
      icon: <CalendarDays className="w-4 h-4 text-[var(--text-secondary)]" />,
      visible: true,
    },
    {
      id: 'inbox',
      label: 'Inbox',
      count: counts.inboxCount,
      icon: <Inbox className="w-4 h-4 text-[var(--text-secondary)]" />,
      visible: true,
    },
  ];

  const topLevelLists = state.lists.filter((l) => !l.folderId);

  return (
    <aside
      aria-label="Lists and filters sidebar"
      className="w-[232px] shrink-0 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] flex flex-col select-none"
    >
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {/* Smart Lists */}
        <div className="space-y-0.5">
          {smartItems
            .filter((item) => item.visible)
            .map((item) => {
              const active = selection.listTarget === item.id;
              const isDropTarget = item.id === 'inbox';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setListTarget(item.id)}
                  onDragOver={
                    isDropTarget
                      ? (e) => {
                          e.preventDefault();
                          setDragOverId('inbox');
                        }
                      : undefined
                  }
                  onDragLeave={isDropTarget ? () => setDragOverId(null) : undefined}
                  onDrop={isDropTarget ? (e) => handleDropOnList(e, 'inbox') : undefined}
                  className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors cursor-pointer ${
                    dragOverId === item.id
                      ? 'ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]'
                      : active
                        ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count > 0 && (
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        <div className="border-t border-[var(--border-subtle)]" />

        {/* Custom Lists & Folders */}
        <div>
          <div className="px-2 mb-1 flex items-center justify-between group">
            <button
              type="button"
              onClick={() => setListsExpanded((v) => !v)}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
            >
              {listsExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
              <span>Lists</span>
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAddingFolder((v) => !v)}
                title="New Folder"
                aria-label="New Folder"
                className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setListModalOpen(true)}
                title="Add List"
                aria-label="Add List"
                className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {addingFolder && (
            <form onSubmit={handleCreateFolder} className="px-2 py-1.5 mb-1 flex gap-1">
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-[var(--bg-input)] border border-[var(--accent)] text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAddingFolder(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {listsExpanded && (
            <div className="space-y-0.5">
              {/* Folders */}
              {state.folders.map((folder) => {
                const folderLists = state.lists.filter((l) => l.folderId === folder.id);
                return (
                  <div key={folder.id} className="space-y-0.5">
                    <div className="group px-2 py-1 rounded-lg flex items-center justify-between text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]">
                      <button
                        type="button"
                        onClick={() => updateFolder(folder.id, { collapsed: !folder.collapsed })}
                        className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <FolderIcon className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        <span className="truncate font-medium">{folder.name}</span>
                        {folder.collapsed ? (
                          <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
                        ) : (
                          <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFolder(folder.id)}
                        title="Delete Folder"
                        className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    {!folder.collapsed && (
                      <div className="pl-3 space-y-0.5">
                        {folderLists.map((list) => {
                          const active = selection.listTarget === list.id;
                          const count = counts.listMap[list.id] || 0;
                          return (
                            <div
                              key={list.id}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverId(list.id);
                              }}
                              onDragLeave={() => setDragOverId(null)}
                              onDrop={(e) => handleDropOnList(e, list.id)}
                              className={`group px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors ${
                                dragOverId === list.id
                                  ? 'ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]'
                                  : active
                                    ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setListTarget(list.id)}
                                className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                              >
                                <span className="text-sm leading-none shrink-0">
                                  {list.emoji || '📋'}
                                </span>
                                <span className="truncate">{list.name}</span>
                              </button>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {count > 0 && (
                                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                    {count}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => deleteList(list.id)}
                                  title="Delete list"
                                  className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Top-level lists */}
              {topLevelLists.map((list) => {
                const active = selection.listTarget === list.id;
                const count = counts.listMap[list.id] || 0;
                return (
                  <div
                    key={list.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverId(list.id);
                    }}
                    onDragLeave={() => setDragOverId(null)}
                    onDrop={(e) => handleDropOnList(e, list.id)}
                    className={`group px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors ${
                      dragOverId === list.id
                        ? 'ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]'
                        : active
                          ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setListTarget(list.id)}
                      className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      {list.emoji ? (
                        <span className="text-sm leading-none shrink-0">{list.emoji}</span>
                      ) : (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: list.color }}
                        />
                      )}
                      <span className="truncate">{list.name}</span>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {count > 0 && (
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {count}
                        </span>
                      )}
                      {list.id !== 'list-welcome' && (
                        <button
                          type="button"
                          onClick={() => deleteList(list.id)}
                          title="Delete list"
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Filters */}
        <div>
          <div className="px-2 mb-1 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setFiltersExpanded((v) => !v)}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
            >
              {filtersExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
              <span>Filters</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              title="Add Filter"
              aria-label="Add Filter"
              className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {filtersExpanded && (
            <div className="space-y-0.5">
              {state.filters.length === 0 ? (
                <div className="px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Display tasks filtered by list, date, priority, tag, and more
                </div>
              ) : (
                state.filters.map((f) => {
                  const targetKey = `filter:${f.id}`;
                  const active = selection.listTarget === targetKey;
                  return (
                    <div
                      key={f.id}
                      className={`group px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] ${
                        active
                          ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setListTarget(targetKey)}
                        className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <SlidersHorizontal
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: f.color }}
                        />
                        <span className="truncate">{f.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFilter(f.id)}
                        title="Delete filter"
                        className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Tags */}
        <div>
          <div className="px-2 mb-1 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setTagsExpanded((v) => !v)}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
            >
              {tagsExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
              <span>Tags</span>
            </button>
            <button
              type="button"
              onClick={() => setAddingTag((v) => !v)}
              title="Add Tag"
              aria-label="Add Tag"
              className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingTag && (
            <form onSubmit={handleCreateTag} className="px-2 py-1.5 mb-1 space-y-1.5">
              <div className="flex gap-1">
                <input
                  type="text"
                  autoFocus
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="tag-name"
                  className="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-[var(--bg-input)] border border-[var(--accent)] text-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setAddingTag(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-1.5">
                {LIST_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewTagColor(c)}
                    className={`w-3.5 h-3.5 rounded-full cursor-pointer ${
                      newTagColor === c ? 'ring-2 ring-white ring-offset-1 ring-offset-[var(--bg-sidebar)]' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </form>
          )}

          {tagsExpanded && (
            <div className="space-y-0.5">
              {state.tags.length === 0 ? (
                <div className="px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Categorize your tasks with tags. Quickly select a tag by typing &quot;#&quot; when adding a task
                </div>
              ) : (
                state.tags.map((tg) => {
                  const targetKey = `tag:${tg.name}`;
                  const active = selection.listTarget === targetKey;
                  const count = counts.tagMap[tg.name] || 0;
                  return (
                    <div
                      key={tg.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverId(targetKey);
                      }}
                      onDragLeave={() => setDragOverId(null)}
                      onDrop={(e) => handleDropOnTag(e, tg.name)}
                      className={`group px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors ${
                        dragOverId === targetKey
                          ? 'ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]'
                          : active
                            ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setListTarget(targetKey)}
                        className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <Hash className="w-3.5 h-3.5 shrink-0" style={{ color: tg.color }} />
                        <span className="truncate">{tg.name}</span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {count > 0 && (
                          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                            {count}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteTag(tg.name)}
                          title="Delete tag"
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--priority-high)] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border-subtle)]" />

        {/* Completed & Trash */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setListTarget('completed')}
            className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors cursor-pointer ${
              selection.listTarget === 'completed'
                ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--text-muted)]" />
              <span>Completed</span>
            </span>
            {counts.completedCount > 0 && (
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {counts.completedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setListTarget('trash')}
            className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[13px] transition-colors cursor-pointer ${
              selection.listTarget === 'trash'
                ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Trash2 className="w-4 h-4 text-[var(--text-muted)]" />
              <span>Trash</span>
            </span>
            {counts.trashCount > 0 && (
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {counts.trashCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Sticky Footer */}
      <div className="px-3 py-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
        <button
          type="button"
          onClick={() => setStatsOpen(true)}
          className="flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          <span>Productivity Stats</span>
        </button>
        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
          }
          title="Toggle Dark / Light Theme"
          aria-label="Toggle Theme"
          className="p-1 rounded hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {state.settings.theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Add List Modal */}
      {listModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateList}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Add List</h3>
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Name</label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="e.g. Sprint Goals, Groceries"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Emoji</label>
                <div className="flex flex-wrap gap-1.5">
                  {LIST_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewListEmoji(em)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm cursor-pointer ${
                        newListEmoji === em
                          ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                          : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Color</label>
                <div className="flex gap-2">
                  {LIST_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewListColor(c)}
                      className={`w-5 h-5 rounded-full cursor-pointer ${
                        newListColor === c
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-elevated)]'
                          : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Folder</label>
                  <select
                    value={newListFolderId}
                    onChange={(e) => setNewListFolderId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  >
                    <option value="">None</option>
                    {state.folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Default View
                  </label>
                  <select
                    value={newListView}
                    onChange={(e) => setNewListView(e.target.value as TaskViewMode)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                  >
                    <option value="list">List View</option>
                    <option value="kanban">Kanban Board</option>
                    <option value="timeline">Timeline</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
              >
                Create List
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Smart Filter Modal */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFilter}
            className="w-full max-w-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Add Smart Filter</h3>
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">
                  Filter Name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newFilterName}
                  onChange={(e) => setNewFilterName(e.target.value)}
                  placeholder="e.g. Urgent Work"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
                <select
                  value={newFilterPriority}
                  onChange={(e) =>
                    setNewFilterPriority(e.target.value === '' ? '' : (Number(e.target.value) as Priority))
                  }
                  className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                >
                  <option value="">Any Priority</option>
                  <option value="5">High</option>
                  <option value="3">Medium</option>
                  <option value="1">Low</option>
                  <option value="0">None</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Tag</label>
                <select
                  value={newFilterTag}
                  onChange={(e) => setNewFilterTag(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--bg-input)] border border-[var(--border-strong)]"
                >
                  <option value="">Any Tag</option>
                  {state.tags.map((tg) => (
                    <option key={tg.id} value={tg.name}>
                      #{tg.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-white cursor-pointer"
              >
                Save Filter
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
};
