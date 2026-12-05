import React from 'react';
import { Calendar, Plus, Target, User } from 'lucide-react';
import type { ProjectItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { formatShortDate } from '../utils/dateUtils';

interface Props {
  onNewProject: () => void;
  onEditProject: (p: ProjectItem) => void;
}

export const ProjectsView: React.FC<Props> = ({ onNewProject, onEditProject }) => {
  const { projects, tasks, globalSearch } = useAppStore();
  const q = globalSearch.trim().toLowerCase();

  const filtered = projects.filter(
    (p) => !q || `${p.name} ${p.pic || ''} ${p.platform || ''} ${p.objectives || ''}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Engineering Projects ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Track objectives, KPIs, 3DEXP references, and live task progress.</p>
        </div>
        <button
          onClick={onNewProject}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const linked = tasks.filter((t) => t.project.toLowerCase() === p.name.toLowerCase());
          const done = linked.filter((t) => t.status === 'Done').length;
          const pct = linked.length
            ? Math.round(linked.reduce((s, t) => s + (t.progress || 0), 0) / linked.length)
            : 0;

          return (
            <div
              key={p.id}
              onClick={() => onEditProject(p)}
              className="cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all flex flex-col"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-base leading-snug">{p.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {p.platform || 'General Platform'} · {p.type || 'Development'}
                  </div>
                </div>
                {p.stage && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 shrink-0">
                    {p.stage}
                  </span>
                )}
              </div>

              {p.objectives && (
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 flex items-start gap-1.5">
                  <Target className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  <span>{p.objectives}</span>
                </p>
              )}

              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">
                    Tasks: {done}/{linked.length} done
                  </span>
                  <span className="font-mono font-semibold">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> {p.pic || 'No PIC'}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5" /> {formatShortDate(p.endDate)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
