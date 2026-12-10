import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { IconRail } from './components/layout/IconRail';
import { Sidebar } from './components/layout/Sidebar';
import { TaskListPane } from './components/tasks/TaskListPane';
import { TaskDetailPane } from './components/tasks/TaskDetailPane';
import { CalendarView } from './components/calendar/CalendarView';
import { HabitView } from './components/habits/HabitView';
import { PomodoroView } from './components/pomodoro/PomodoroView';
import { CountdownView } from './components/countdown/CountdownView';
import { EisenhowerMatrixView } from './components/matrix/EisenhowerMatrixView';
import { SearchModal } from './components/modals/SearchModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { StatsModal } from './components/modals/StatsModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { QuickAddModal } from './components/modals/QuickAddModal';
import { ToastContainer } from './components/common/Toast';

const MainShell: React.FC = () => {
  const { state, selection } = useApp();
  const activeList = state.lists.find((l) => l.id === selection.listTarget);
  const hideEmptyDetail =
    !selection.selectedTaskId &&
    (activeList?.viewMode === 'kanban' || activeList?.viewMode === 'timeline');

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      <IconRail />

      {selection.module === 'tasks' && (
        <>
          <Sidebar />
          <TaskListPane />
          {!hideEmptyDetail && <TaskDetailPane />}
        </>
      )}

      {selection.module === 'calendar' && <CalendarView />}
      {selection.module === 'habits' && <HabitView />}
      {selection.module === 'pomodoro' && <PomodoroView />}
      {selection.module === 'countdown' && <CountdownView />}
      {selection.module === 'matrix' && <EisenhowerMatrixView />}

      <SearchModal />
      <SettingsModal />
      <StatsModal />
      <ShortcutsModal />
      <QuickAddModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}

export default App;
