import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Calendar,
  ExternalLink,
  FileCheck2,
  Kanban,
  ListTodo,
  Table2,
  User,
} from 'lucide-react';
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskItem,
  type TaskStatus,
} from '../types';
import { useAppStore } from '../store/useAppStore';
import { daysUntil, formatShortDate } from '../utils/dateUtils';

interface Props {
  onEditTask: (t: TaskItem) => void;
}

export const TasksView: React.FC<Props> = ({ onEditTask }) => {
  const { tasks, appSettings, globalSearch, moveTaskStatus } = useAppStore();
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'title' | 'dueDate' | 'priority' | 'progress'>('id');
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [dragId, setDragId] = useState<number | null>(null);

  const projectsList = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.project).filter(Boolean))).sort(),
    [tasks]
  );
  const assigneesList = useMemo(
    () =>
      Array.from(
        new Set([...(appSettings.persons || []), ...tasks.map((t) => t.assignee), ...tasks.map((t) => t.followWith || '')].filter(Boolean))
      ).sort(),
    [tasks, appSettings.persons]
  );
  const teamsList = useMemo(
    () => Array.from(new Set([...(appSettings.teams || []), ...tasks.map((t) => t.team || '')].filter(Boolean))).sort(),
    [tasks, appSettings.teams]
  );
  const categoriesList = useMemo(
    () => Array.from(new Set([...(appSettings.categories || []), ...tasks.map((t) => t.category || '')].filter(Boolean))).sort(),
    [tasks, appSettings.categories]
  );

  const colorOf = (name?: string) => (name && appSettings.itemColors?.[name]) || '#6366f1';

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (statusFilter && t.status !== statusFilter) return false;
        if (priorityFilter && t.priority !== priorityFilter) return false;
        if (projectFilter && t.project !== projectFilter) return false;
        if (assigneeFilter && t.assignee !== assigneeFilter && (t.followWith || '') !== assigneeFilter) return false;
        if (teamFilter && (t.team || '') !== teamFilter) return false;
        if (categoryFilter && (t.category || '') !== categoryFilter) return false;
        if (q) {
          const hay = `${t.id} ${t.title} ${t.project} ${t.assignee} ${t.followWith || ''} ${t.team || ''} ${t.category || ''} ${t.product || ''} ${t.notes || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const av = a[sortBy] ?? '';
        const bv = b[sortBy] ?? '';
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
        return String(av).localeCompare(String(bv)) * sortDir;
      });
  }, [tasks, globalSearch, statusFilter, priorityFilter, projectFilter, assigneeFilter, teamFilter, categoryFilter, sortBy, sortDir]);

  const kpis = useMemo(() => {
    const total = filtered.length;
    const done = filtered.filter((t) => t.status === 'Done').length;
    const inProg = filtered.filter((t) => t.status === 'In Progress').length;
    const blocked = filtered.filter((t) => t.status === 'Blocked').length;
    const overdue = filtered.filter((t) => {
      if (t.status === 'Done') return false;
      const d = daysUntil(t.dueDate);
      return d !== null && d < 0;
    }).length;
    return { total, done, inProg, blocked, overdue };
  }, [filtered]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortBy(col);
      setSortDir(1);
    }
  };

  const docAlarmed = useMemo(
    () =>
      tasks.filter(
        (t) => t.needsDocs && t.status !== 'Done' && (t.docsSubmitted || 0) < (t.docCount || 1)
      ),
    [tasks]
  );

  return (
    <div className="space-y-4">
      {/* Document Alarm Banner (from Task_Followup_EDIT) */}
      {docAlarmed.length > 0 && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
            <BellRing className="w-4 h-4" />
            {docAlarmed.length === 1
              ? '1 task has pending documents:'
              : `${docAlarmed.length} tasks have pending documents:`}
          </span>
          <div className="flex flex-wrap gap-2">
            {docAlarmed.map((t) => (
              <button
                key={t.id}
                onClick={() => onEditTask(t)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 hover:border-amber-400 font-medium text-amber-900 dark:text-amber-200"
              >
                <span className="underline">{t.title}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/60">
                  {t.docsSubmitted || 0}/{t.docCount || 1} docs
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Tasks', val: kpis.total, cls: 'text-slate-900 dark:text-white' },
          { label: 'In Progress', val: kpis.inProg, cls: 'text-amber-600 dark:text-amber-400' },
          { label: 'Completed', val: kpis.done, cls: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Blocked', val: kpis.blocked, cls: 'text-red-600 dark:text-red-400' },
          { label: 'Overdue', val: kpis.overdue, cls: 'text-rose-600 dark:text-rose-400' },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 shadow-xs"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
            <div className={`text-2xl font-bold font-mono mt-0.5 ${k.cls}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Filters + view switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs max-w-[180px]"
        >
          <option value="">All Projects</option>
          {projectsList.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="">All Assignees</option>
          {assigneesList.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="">All Categories</option>
          {categoriesList.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {teamsList.length > 0 && (
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="">All Teams</option>
            {teamsList.map((tm) => (
              <option key={tm} value={tm}>{tm}</option>
            ))}
          </select>
        )}

        {(statusFilter || priorityFilter || projectFilter || assigneeFilter || teamFilter || categoryFilter) && (
          <button
            onClick={() => {
              setStatusFilter('');
              setPriorityFilter('');
              setProjectFilter('');
              setAssigneeFilter('');
              setTeamFilter('');
              setCategoryFilter('');
            }}
            className="text-xs text-blue-600 hover:underline px-2"
          >
            Clear filters
          </button>
        )}

        <div className="ml-auto inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
          <button
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'kanban'
                ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" /> Kanban
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" /> Table
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3.5 items-start">
          {TASK_STATUSES.map((status: TaskStatus) => {
            const colTasks = filtered.filter((t) => t.status === status);
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId != null) {
                    moveTaskStatus(dragId, status);
                    setDragId(null);
                  }
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 p-2.5 min-h-[260px]"
              >
                <div className="flex items-center justify-between px-1.5 pb-2.5 mb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: STATUS_COLORS[status] }}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wide">{status}</span>
                  </div>
                  <span className="text-xs font-mono px-1.5 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => {
                    const du = daysUntil(t.dueDate);
                    const overdue = t.status !== 'Done' && du !== null && du < 0;
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDragId(t.id)}
                        onClick={() => onEditTask(t)}
                        className="group cursor-pointer rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-mono text-slate-400">#{t.id}</span>
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: PRIORITY_COLORS[t.priority] || '#64748b' }}
                          >
                            {t.priority}
                          </span>
                        </div>
                        <div className="text-sm font-medium leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {t.title}
                        </div>
                        {(t.category || t.team) && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {t.category && (
                              <span
                                style={{
                                  backgroundColor: `${colorOf(t.category)}18`,
                                  color: colorOf(t.category),
                                  borderColor: `${colorOf(t.category)}50`,
                                }}
                                className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold border"
                              >
                                {t.category}
                              </span>
                            )}
                            {t.team && (
                              <span
                                style={{
                                  backgroundColor: `${colorOf(t.team)}15`,
                                  color: colorOf(t.team),
                                  borderColor: `${colorOf(t.team)}45`,
                                }}
                                className="px-1.5 py-0.5 rounded-full text-[10px] font-medium border"
                              >
                                {t.team}
                              </span>
                            )}
                          </div>
                        )}
                        {t.project && (
                          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {t.project}
                            {t.projectPhase ? ` · ${t.projectPhase}` : ''}
                            {t.followWith ? ` · w/ ${t.followWith}` : ''}
                          </div>
                        )}
                        {(t.needsDocs || (t.subtasks && t.subtasks.length > 0)) && (
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-mono">
                            {t.needsDocs && (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${
                                  (t.docsSubmitted || 0) >= (t.docCount || 1)
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                <FileCheck2 className="w-3 h-3" />
                                {t.docsSubmitted || 0}/{t.docCount || 1} docs
                              </span>
                            )}
                            {t.subtasks && t.subtasks.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                <ListTodo className="w-3 h-3" />
                                {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="mt-2.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(0, t.progress || 0))}%`,
                              backgroundColor: STATUS_COLORS[t.status],
                            }}
                          />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 truncate max-w-[120px]">
                            <User className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t.assignee || 'Unassigned'}</span>
                          </span>
                          {t.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 font-mono ${
                                overdue ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                              }`}
                            >
                              {overdue ? <AlertCircle className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                              {t.dueDate.slice(5)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort('id')}>ID</th>
                  <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort('title')}>Title</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Project</th>
                  <th className="px-3 py-2.5">Owner / Working With</th>
                  <th className="px-3 py-2.5">Team</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort('priority')}>Priority</th>
                  <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort('dueDate')}>Due</th>
                  <th className="px-3 py-2.5 cursor-pointer text-right" onClick={() => toggleSort('progress')}>Progress</th>
                  <th className="px-3 py-2.5">3DEXP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => onEditTask(t)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-400">#{t.id}</td>
                    <td className="px-3 py-2.5 font-medium">{t.title}</td>
                    <td className="px-3 py-2.5">
                      {t.category ? (
                        <span
                          style={{
                            backgroundColor: `${colorOf(t.category)}18`,
                            color: colorOf(t.category),
                            borderColor: `${colorOf(t.category)}50`,
                          }}
                          className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap"
                        >
                          {t.category}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">{t.project}</td>
                    <td className="px-3 py-2.5 text-xs">
                      <div>{t.assignee || '—'}</div>
                      {t.followWith && <div className="text-[11px] text-slate-400">w/ {t.followWith}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {t.team ? (
                        <span
                          style={{
                            backgroundColor: `${colorOf(t.team)}15`,
                            color: colorOf(t.team),
                            borderColor: `${colorOf(t.team)}45`,
                          }}
                          className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap"
                        >
                          {t.team}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium text-white"
                        style={{ backgroundColor: STATUS_COLORS[t.status] }}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium">{t.priority}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{formatShortDate(t.dueDate)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs">{t.progress}%</td>
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      {t.task3DEXP ? (
                        <a href={t.task3DEXP} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1 text-xs">
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
