# TaskFollowUp v2.0

Modern **React + TypeScript + Vite + Tailwind CSS** remake of the engineering Team Task Follow-Up board.

## Features
- **Tasks Board**: Drag-and-drop Kanban + sortable Table views, multi-filters (status, priority, project, assignee, team), KPI strip, and 3DEXPERIENCE links.
- **Gantt Timeline**: Interactive visual schedule with today marker, progress bars, and click-to-edit.
- **Projects**: Project cards with objectives, KPIs, PIC, platform, 3DEXP ref, and live task completion %.
- **Sample Lots**: Prototype/ES/PP sample lot tracker with production/delivery dates, cost, and team receipt badges.
- **Weekly Hours**: 7-day calendar with customizable workweek (default Sun–Thu) and team capacity/logged hours table.
- **Verification**: Lab & qualification test tracker (`Planned`, `Ongoing`, `Done`, `Blocked`, `Cancelled`).
- **Team & Workload**: Per-engineer workload breakdown.
- **Analytics**: Interactive Recharts dashboards (Status, Priority, Active Workload).
- **Notifications Drawer**: Live alerts for overdue, due-soon (≤3 days), blocked tasks, and pending sample deliveries.
- **100% Data Compatible**: Imports/exports existing `backup.json` files, syncs directly with GitHub (`Contents API`), exports multi-sheet Excel (`.xlsx`) + print-ready PDF status reports, and supports Dark/Light theme.
- **Legacy backup**: Original single-file app preserved untouched in `legacy/index.legacy.html`.

## Quick Start
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
```

## GitHub Pages Deployment
Push to `main` — `.github/workflows/deploy.yml` automatically builds and deploys `dist/` to GitHub Pages (enable **Settings → Pages → Source: GitHub Actions** once in the repo).
