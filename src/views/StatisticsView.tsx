import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PRIORITY_COLORS, STATUS_COLORS, TASK_PRIORITIES, TASK_STATUSES } from '../types';
import { useAppStore } from '../store/useAppStore';

export const StatisticsView: React.FC = () => {
  const { tasks } = useAppStore();

  const statusData = useMemo(
    () =>
      TASK_STATUSES.map((s) => ({
        name: s,
        value: tasks.filter((t) => t.status === s).length,
        color: STATUS_COLORS[s],
      })).filter((d) => d.value > 0),
    [tasks]
  );

  const priorityData = useMemo(
    () =>
      TASK_PRIORITIES.map((p) => ({
        name: p,
        count: tasks.filter((t) => t.priority === p).length,
        color: PRIORITY_COLORS[p],
      })),
    [tasks]
  );

  const workloadData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tasks) {
      if (t.status === 'Done') continue;
      const a = t.assignee || 'Unassigned';
      map.set(a, (map.get(a) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, active]) => ({ name, active }))
      .sort((a, b) => b.active - a.active)
      .slice(0, 10);
  }, [tasks]);

  const completionPct = tasks.length
    ? Math.round((tasks.filter((t) => t.status === 'Done').length / tasks.length) * 100)
    : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Analytics &amp; KPIs</h2>
          <p className="text-xs text-slate-500">
            Overall completion rate: <b className="font-mono">{completionPct}%</b> across {tasks.length} tasks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h3 className="font-semibold text-sm mb-3">Tasks by Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-2 text-xs">
            {statusData.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}: <b className="font-mono">{s.value}</b>
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h3 className="font-semibold text-sm mb-3">Tasks by Priority</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 lg:col-span-2">
          <h3 className="font-semibold text-sm mb-3">Active Workload by Engineer</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis dataKey="name" type="category" width={130} fontSize={12} />
                <Tooltip />
                <Bar dataKey="active" fill="#3b82f6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
