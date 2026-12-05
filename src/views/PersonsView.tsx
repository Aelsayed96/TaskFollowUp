import React, { useMemo } from 'react';
import { STATUS_COLORS, type TaskItem } from '../types';
import { useAppStore } from '../store/useAppStore';

interface Props {
  onEditTask: (t: TaskItem) => void;
}

export const PersonsView: React.FC<Props> = ({ onEditTask }) => {
  const { tasks, globalSearch } = useAppStore();
  const q = globalSearch.trim().toLowerCase();

  const members = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const t of tasks) {
      const name = t.assignee?.trim() || 'Unassigned';
      if (q && !name.toLowerCase().includes(q) && !t.title.toLowerCase().includes(q)) continue;
      const arr = map.get(name) || [];
      arr.push(t);
      map.set(name, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [tasks, q]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-semibold text-lg">Team &amp; Workload ({members.length} members)</h2>
        <p className="text-xs text-slate-500">Per-engineer task distribution and progress overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {members.map(([name, list]) => {
          const done = list.filter((t) => t.status === 'Done').length;
          const blocked = list.filter((t) => t.status === 'Blocked').length;
          const avg = Math.round(list.reduce((s, t) => s + (t.progress || 0), 0) / Math.max(1, list.length));
          const initials = name
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() || '')
            .join('');

          return (
            <div
              key={name}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                  {initials || '?'}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">{name}</div>
                  <div className="text-xs text-slate-500">
                    {list.length} tasks · {done} done{blocked ? ` · ${blocked} blocked` : ''} · avg {avg}%
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {list.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onEditTask(t)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-medium">{t.title}</span>
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px] text-white shrink-0"
                      style={{ backgroundColor: STATUS_COLORS[t.status] }}
                    >
                      {t.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
