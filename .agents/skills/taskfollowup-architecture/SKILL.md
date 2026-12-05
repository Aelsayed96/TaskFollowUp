---
name: taskfollowup-architecture
description: Project structure, tech stack, data schema, coding conventions, and build/deploy workflow for the TaskFollowUp v2.1 React + TypeScript + Vite web application. Load this skill whenever adding features, fixing bugs, or modifying UI/state/sync in TaskFollowUp.
---

# TaskFollowUp v2.1 — Project Structure & Engineering Guide

## 1. Tech Stack & Programming Type
- **Frontend Framework**: React 19 (functional components + hooks, strict TypeScript `5.8`).
- **Build Tool**: Vite 6 (`base: './'` for static & GitHub Pages deployment).
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, class-based dark mode via `@custom-variant dark (&:where(.dark, .dark *));`) + custom print styles in `src/index.css`.
- **Icons**: `lucide-react`.
- **Charts**: `recharts` (`PieChart`, `BarChart`, `ResponsiveContainer`).
- **Excel I/O**: SheetJS (`xlsx`) for multi-sheet `.xlsx` export and task import.
- **State & Persistence**: React Context (`src/store/useAppStore.tsx`) + `localStorage` (`task_followup_v2_state`, `dark-mode`, `github-config`, `wh_workdays_v2`) + GitHub REST Contents API sync (`src/utils/githubSync.ts`).
- **Architecture Style**: 100% client-side SPA (no backend server required), fully compatible with legacy `backup.json` files.

---

## 2. Folder & File Structure
```
TaskFollowUp/
├── .agents/skills/taskfollowup-architecture/
│   └── SKILL.md                    # This skill (project guide & conventions)
├── .github/workflows/
│   └── deploy.yml                  # Auto-builds & deploys dist/ to GitHub Pages on push to main
├── legacy/                         # Read-only archive of original v1 single-file app
│   ├── index.legacy.html
│   └── style.legacy.css
├── public/
│   └── backup.json                 # Initial seed loaded if localStorage is empty
├── index.html                      # Vite HTML entry point (DM Sans + DM Mono fonts)
├── package.json                    # Scripts: dev, build (tsc -b && vite build), preview, typecheck
├── tsconfig.json                   # Strict TypeScript config (ES2022, react-jsx)
├── vite.config.ts                  # React + Tailwind v4 plugins, base: './'
└── src/
    ├── main.tsx                    # ReactDOM root mount
    ├── index.css                   # Tailwind v4 import, dark-mode variant, scrollbars, print rules
    ├── types.ts                    # All domain interfaces, status/priority constants & color maps
    ├── App.tsx                     # AppProvider + Shell layout (Sidebar, Header, active view, modals, toasts)
    ├── store/
    │   └── useAppStore.tsx         # Central state, CRUD, localStorage sync, GitHub push/pull, live notifications
    ├── utils/
    │   ├── dateUtils.ts            # ISO date helpers, daysUntil/daysBetween, Egyptian Sun–Thu workweek
    │   ├── exportUtils.ts          # backup.json I/O, multi-sheet Excel export/import, print-ready PDF report
    │   └── githubSync.ts           # GitHub Contents API (UTF-8 safe Base64 push/pull/test)
    ├── components/
    │   ├── Sidebar.tsx             # Collapsible left navigation (10 views) with live badge counts
    │   ├── Header.tsx              # Global search, New Task, GitHub Sync, JSON/Excel/PDF, Notifications, Theme
    │   ├── TaskModal.tsx           # Quick modal for creating a new task (incl. Requires Documents)
    │   ├── TaskDetailPanel.tsx     # Slide-out 4-tab panel: Overview & Docs, Subtasks, Updates, Postpone & History
    │   ├── ProjectModal.tsx        # Create/edit Engineering Project modal
    │   ├── SampleLotModal.tsx      # Create/edit Sample Lot modal with dynamic receiving teams list
    │   ├── VerificationModal.tsx   # Create/edit Lab Verification test modal
    │   ├── GitHubSyncModal.tsx     # Configure username/repo/branch/filepath/PAT + Test/Push/Pull
    │   └── NotificationsDrawer.tsx # Slide-out alerts for overdue, due-soon, blocked, pending docs & samples
    └── views/
        ├── TasksView.tsx           # Document Alarm banner, KPI strip, filters, Drag-and-Drop Kanban + Table
        ├── GanttView.tsx           # Visual task timeline with Today marker & progress bars
        ├── ProjectsView.tsx        # Project cards with objectives, KPIs, 3DEXP ref & auto task progress
        ├── SamplesView.tsx         # Sample Lots tracker (prod/delivery dates, cost, team receipts)
        ├── WeeklyHoursView.tsx     # 7-day calendar, customizable workdays (Sun–Thu), engineer capacity table
        ├── VerificationView.tsx    # Lab/qualification verification items table
        ├── PersonsView.tsx         # Per-engineer workload cards
        ├── StatisticsView.tsx      # Recharts dashboards (Status Pie, Priority Bar, Workload Bar)
        ├── NotesView.tsx           # Quick Notes + Reminders with due dates & overdue flags
        └── SettingsView.tsx        # Manage Categories, Products, Project Types, Phases, Teams (import/export)
```

---

## 3. Core Data Model (`src/types.ts`)
- **`TaskItem`**: `id, title, desc, project, assignee, team, category, status, priority, startDate, dueDate, progress, estimatedHours, loggedHours, notes, deps, task3DEXP, projectType, product, projectPhase, needsDocs, docCount, docsSubmitted, subtasks[], updates[], followupHistory[], priorityHistory[], lastModified, customData`.
- **`ProjectItem`**: `id, name, startDate, endDate, objectives, kpis, pic, project3DEXP, stage, type, platform, priority`.
- **`SampleLotItem`**: `id, project, phase, lotNumber, pic, qty, dateProd, dateDelivery, price, costBearer, purpose, notes, teams[{name, received, receiveDate, qtyDelivered}]`.
- **`VerificationItem`**: `id, title, project, assignee, status ('Planned'|'Ongoing'|'Done'|'Blocked'|'Cancelled'), startDate, endDate, testType, lab, result, notes`.
- **`QuickNoteItem` & `ReminderItem`**: Notes & dated reminders persisted alongside `BackupPayload`.
- **`AppSettings`**: Reusable dropdown lists (`categories`, `products`, `projectTypes`, `projectPhases`, `teams`).
- **`BackupPayload`**: Single JSON schema shared by `localStorage`, `backup.json` import/export, and GitHub Sync.

---

## 4. Coding Conventions & Rules for Future Changes
1. **Type Safety First**: Define or extend interfaces in `src/types.ts` before adding fields to UI or store. Keep `tsc -b` at 0 errors.
2. **State Single Source of Truth**: All mutations go through `useAppStore()` (`upsert*`, `delete*`, etc.) so `localStorage`, notifications, and `backup.json` stay in sync automatically.
3. **Backward Compatibility**: Never break existing `backup.json` or `localStorage['github-config']` keys; treat new fields as optional with safe defaults.
4. **Dark Mode & Print**: Pair light/dark Tailwind classes (`bg-white dark:bg-slate-900`, `border-slate-200 dark:border-slate-800`) and tag chrome/nav elements with `no-print`.
5. **Corporate Windows Network Note**: If `npm install` hits `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, run with `$env:NODE_OPTIONS='--use-system-ca'`.

---

## 5. Build & Verification Commands
```powershell
cd c:\Users\aelsayed\Downloads\TaskFollowUp
npm run dev          # Local dev server (http://localhost:5173)
npm run typecheck    # TypeScript check only (tsc --noEmit)
npm run build        # Full type-check + production bundle (dist/)
```
