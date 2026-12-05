import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DAY_NAMES, getWeekDates } from '../utils/dateUtils';
import { useAppStore } from '../store/useAppStore';
import { STATUS_COLORS, type TaskItem } from '../types';

interface Props {
  onEditTask: (t: TaskItem) => void;
}

export const WeeklyHoursView: React.FC<Props> = ({ onEditTask }) => {
  const { tasks, whWorkdays, setWhWorkdays } = useAppStore();
  const [weekOffset, setWeekOffset] = useState(0);

  const anchor = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);

  const weekDates = useMemo(() => getWeekDates(anchor), [anchor]);

  const toggleWorkday = (dayIdx: number) => {
    const next = whWorkdays.includes(dayIdx)
      ? whWorkdays.filter((d) => d !== dayIdx)
      : [...whWorkdays, dayIdx].sort();
    setWhWorkdays(next);
  };

  const perPerson = useMemo(() => {
    const map = new Map<string, { est: number; logged: number; active: number }>();
    for (const t of tasks) {
      const owner = t.assignee || 'Unassigned';
      const cur = map.get(owner) || { est: 0, logged: 0, active: 0 };
      cur.est += Number(t.estimatedHours || 0);
      cur.logged += Number(t.loggedHours || 0);
      if (t.status !== 'Done') cur.active += 1;
      map.set(owner, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].active - a[1].active);
  }, [tasks]);

  const weeklyCapacity = whWorkdays.length * 8;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <h2 className="font-semibold text-base">Weekly Working Hours &amp; Schedule</h2>
          <p className="text-xs text-slate-500">
            Workweek capacity: <b>{weeklyCapacity} h/person</b> ({whWorkdays.length} workdays × 8h)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {DAY_NAMES.map((name, idx) => {
              const on = whWorkdays.includes(idx);
              return (
                <button
                  key={name}
                  onClick={() => toggleWorkday(idx)}
                  className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                    on
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 ml-2">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setWeekOffset(0)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              This Week
            </button>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 7-day calendar grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
        {weekDates.map((d, idx) => {
          const iso = d.toISOString().slice(0, 10);
          const isWorkday = whWorkdays.includes(idx);
          const dueToday = tasks.filter((t) => t.dueDate === iso || t.startDate === iso);
          return (
            <div
              key={iso}
              className={`rounded-xl border p-2.5 min-h-[170px] ${
                isWorkday
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  : 'border-dashed border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/40 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between text-xs pb-1.5 mb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="font-semibold">{DAY_NAMES[idx]}</span>
                <span className="font-mono text-slate-400">{iso.slice(5)}</span>
              </div>
              <div className="space-y-1.5">
                {dueToday.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onEditTask(t)}
                    className="w-full text-left p-1.5 rounded-lg text-[11px] font-medium text-white truncate shadow-xs"
                    style={{ backgroundColor: STATUS_COLORS[t.status] }}
                    title={`${t.title} (${t.assignee})`}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hours summary per engineer */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
          Team Capacity &amp; Logged Hours
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Engineer</th>
                <th className="px-4 py-2.5 text-right">Active Tasks</th>
                <th className="px-4 py-2.5 text-right">Est. Hours</th>
                <th className="px-4 py-2.5 text-right">Logged Hours</th>
                <th className="px-4 py-2.5 text-right">Weekly Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {perPerson.map(([name, info]) => (
                <tr key={name}>
                  <td className="px-4 py-2.5 font-medium">{name}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{info.active}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{info.est} h</td>
                  <td className="px-4 py-2.5 text-right font-mono">{info.logged} h</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-500">{weeklyCapacity} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
