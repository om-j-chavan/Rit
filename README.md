# Rit — Productivity, Tasks, Calendar, Habits, Pomodoro & Eisenhower Matrix

A full-featured, local-first web application inspired by [TickTick](https://ticktick.com/webapp), built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- **4-Pane TickTick Workspace Layout:**
  - **Navigation Rail:** Account & settings menu, Tasks, Calendar, Habit Tracker, Pomodoro Focus Timer, Countdown, Eisenhower Matrix, Global Search (`Ctrl/Cmd+K`), Sync, Due-Today Notifications, and Keyboard Shortcuts (`?`).
  - **Collapsible Sidebar:** Smart lists (`All`, `Today`, `Tomorrow`, `Next 7 Days`, `Inbox`), custom color/emoji **Lists**, collapsible **Folders**, **Smart Filters**, **Tags** (with drag-and-drop assignment), `Completed`, and `Trash`.
  - **Task Views:** Switch per-list between **List View** (with collapsible sections), **Kanban Board View** (drag-and-drop across columns), and **Timeline (Gantt) View**.
  - **Task Detail Inspector:** Rich notes with Markdown preview, subtasks/checklists with progress bar, priority flags (`High` / `Medium` / `Low` / `None`), due date/time/repeat rules, tags, pin to top, comments, and direct Pomodoro launching.
- **Smart Input (NLP) Parsing:** Type natural language in any Quick Add bar (e.g. `Review PR tomorrow at 3pm !high #deep-work every week`) with live token recognition.
- **Full Calendar:** Month, Week, Day, and Agenda views with an unscheduled tasks drawer for drag-and-drop time blocking.
- **Eisenhower Matrix:** 2×2 priority quadrants (`I` Urgent & Important through `IV` Not Urgent & Unimportant) with drag-and-drop reprioritization and inline task creation.
- **Habit Tracker:** 7-day interactive check-in strip, streak & best-streak tracking, monthly check-in calendar, grid heatmap view, and daily reflection notes.
- **Pomodoro & Stopwatch Timer:** Circular progress ring, task linking, break phases, synthesized Web Audio ambient sounds (Rain, White Noise, Deep Focus, Breeze), 2×2 overview metrics, and Focus Record timeline.
- **Countdown Cards:** Track milestones with click-to-cycle formats (`Days` / `Weeks + Days` / `Hours`).
- **Themes, Stats & Backup:** Dark & Light themes, 5 accent color palettes, 7-day productivity statistics, and JSON export/import persistence in `localStorage`.

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check with TypeScript and build production bundle
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run unit and integration test suite with Vitest
