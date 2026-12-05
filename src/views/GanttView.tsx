import React, { useMemo, useState } from 'react';
import { STATUS_COLORS, type TaskItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { daysBetween, parseISODate } from '../utils/dateUtils';

interface Props {
  onEditTask: (t: TaskItem) => void;
}

export const GanttView: React.FC<Props> = ({ onEditTask }) => {
  const { tasks, globalSearch } = useAppStore();
  const [projectFilter, setProjectFilter] = useState('');

  const projectsList = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.project).filter(Boolean))).sort(),
    [tasks]
  );

  const items = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (projectFilter && t.project !== projectFilter) return false;
        if (q && !`${t.title} ${t.project} ${t.assignee}`.toLowerCase().includes(q)) return false;
        return Boolean(t.startDate || t.dueDate);
      })
      .map((t) => {
        const end = parseISODate(t.dueDate) || parseISODate(t.startDate) || new Date();
        const start = parseISODate(t.startDate) || new Date(end.getTime() - 7 * 86_400_000);
        return { task: t, start: start <= end ? start : end, end: end >= start ? end : start };
      })
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [tasks, projectFilter, globalSearch]);

  const { minDate, totalDays, todayPct } = useMemo(() => {
    if (!items.length) {
      const now = new Date();
      return { minDate: now, totalDays: 30, todayPct: 50 };
    }
    const min = new Date(Math.min(...items.map((i) => i.start.getTime())));
    const max = new Date(Math.max(...items.map((i) => i.end.getTime())));
    min.setDate(min.getDate() - 3);
    max.setDate(max.getDate() + 5);
    const span = Math.max(14, daysBetween(min, max));
    const todayOffset = daysBetween(min, new Date());
    return { minDate: min, totalDays: span, todayPct: (todayOffset / span) * 100 };
  }, [items]);

  const ticks = useMemo(() => {
    const count = 6;
    return Array.from({ length: count + 1 }, (_, i) => {
      const d = new Date(minDate);
      d.setDate(minDate.getDate() + Math.round((totalDays * i) / count));
      return {
        pct: (i / count) * 100,
        label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      };
    });
  }, [minDate, totalDays]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <h2 className="font-semibold text-base">Gantt Timeline</h2>
          <p className="text-xs text-slate-500">Visual schedule of tasks with start/due dates. Click any bar to edit.</p>
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="">All Projects</option>
          {projectsList.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No tasks have start or due dates yet. Add due dates to tasks to view them on the Gantt chart.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[780px]">
              {/* Header ticks */}
              <div className="grid grid-cols-12 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-500">
                <div className="col-span-4 px-4 py-2.5 border-r border-slate-200 dark:border-slate-800">Task / Owner</div>
                <div className="col-span-8 relative px-2 py-2.5">
                  {ticks.map((tk, i) => (
                    <span
                      key={i}
                      style={{ left: `${tk.pct}%` }}
                      className="absolute top-2 -translate-x-1/2 text-[11px] font-mono whitespace-nowrap"
                    >
                      {tk.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map(({ task, start, end }) => {
                  const leftPct = Math.max(0, (daysBetween(minDate, start) / totalDays) * 100);
                  const widthPct = Math.max(2.5, ((daysBetween(start, end) + 1) / totalDays) * 100);
                  return (
                    <div
                      key={task.id}
                      onClick={() => onEditTask(task)}
                      className="grid grid-cols-12 items-center hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <div className="col-span-4 px-4 py-2.5 border-r border-slate-200 dark:border-slate-800 min-w-0">
                        <div className="text-sm font-medium truncate">
                          <span className="text-xs font-mono text-slate-400 mr-1.5">#{task.id}</span>
                          {task.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {task.project} · {task.assignee || 'Unassigned'}
                        </div>
                      </div>
                      <div className="col-span-8 relative h-11 px-2 flex items-center">
                        {todayPct >= 0 && todayPct <= 100 && (
                          <div
                            style={{ left: `${todayPct}%` }}
                            className="absolute top-0 bottom-0 w-px bg-rose-500/70 z-10 pointer-events-none"
                          />
                        )}
                        <div
                          style={{
                            left: `${leftPct}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                            backgroundColor: STATUS_COLORS[task.status],
                          }}
                          className="absolute h-6 rounded-md shadow-xs overflow-hidden flex items-center px-2 text-[11px] font-medium text-white"
                          title={`${task.title} (${task.progress}%)`}
                        >
                          <div
                            style={{ width: `${task.progress}%` }}
                            className="absolute inset-y-0 left-0 bg-black/20"
                          />
                          <span className="relative truncate">{task.progress}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
