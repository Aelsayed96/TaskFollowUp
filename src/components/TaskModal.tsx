import React, { useEffect, useState } from 'react';
import { ExternalLink, Trash2, X } from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { useAppStore } from '../store/useAppStore';

interface Props {
  open: boolean;
  initial?: TaskItem | null;
  onClose: () => void;
}

const EMPTY_TASK: Omit<TaskItem, 'id'> = {
  title: '',
  desc: '',
  project: '',
  assignee: '',
  followWith: '',
  team: '',
  category: '',
  status: 'To Do',
  priority: 'Medium',
  startDate: new Date().toISOString().slice(0, 10),
  dueDate: '',
  progress: 0,
  estimatedHours: undefined,
  loggedHours: undefined,
  notes: '',
  deps: [],
  task3DEXP: '',
  projectType: '',
  product: '',
  projectPhase: '',
  customData: {},
};

export const TaskModal: React.FC<Props> = ({ open, initial, onClose }) => {
  const { projects, tasks, appSettings, upsertTask, deleteTask } = useAppStore();
  const [form, setForm] = useState<Omit<TaskItem, 'id'> & { id?: number }>(EMPTY_TASK);

  useEffect(() => {
    if (open) {
      setForm(initial ? { ...EMPTY_TASK, ...initial } : { ...EMPTY_TASK });
    }
  }, [open, initial]);

  if (!open) return null;

  const projectNames = Array.from(
    new Set([...projects.map((p) => p.name), ...tasks.map((t) => t.project)].filter(Boolean))
  ).sort();
  const assignees = Array.from(
    new Set([...(appSettings.persons || []), ...tasks.map((t) => t.assignee), ...tasks.map((t) => t.followWith || '')].filter(Boolean))
  ).sort();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    upsertTask({ ...form, title: form.title.trim(), progress: Number(form.progress) || 0 });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold">{form.id ? `Edit Task #${form.id}` : 'New Task'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Task Title *</span>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. 18&quot; Stand Fan Motor Thermal Validation"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Project</span>
              <input
                list="dl-projects"
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                placeholder="Pick or type project"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="dl-projects">
                {projectNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Owner / Assignee</span>
              <input
                list="dl-assignees"
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                placeholder="Your name or owner"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="dl-assignees">
                {assignees.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Working With (PIC / Person)</span>
              <input
                list="dl-assignees"
                value={form.followWith || ''}
                onChange={(e) => setForm({ ...form, followWith: e.target.value })}
                placeholder="Other PIC / colleague"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Team</span>
              <select
                value={form.team || ''}
                onChange={(e) => setForm({ ...form, team: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">— Select Team —</option>
                {(appSettings.teams || []).map((tm) => (
                  <option key={tm} value={tm}>{tm}</option>
                ))}
                {form.team && !(appSettings.teams || []).includes(form.team) && (
                  <option value={form.team}>{form.team}</option>
                )}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Task Category</span>
              <select
                value={form.category || ''}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">— Select Category —</option>
                {(appSettings.categories || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Product</span>
              <select
                value={form.product || ''}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">— Select Product —</option>
                {(appSettings.products || []).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Project Type</span>
              <select
                value={form.projectType || ''}
                onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">— Select Type —</option>
                {(appSettings.projectTypes || []).map((pt) => (
                  <option key={pt} value={pt}>{pt}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Phase</span>
              <select
                value={form.projectPhase || ''}
                onChange={(e) => setForm({ ...form, projectPhase: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">— Select Phase —</option>
                {(appSettings.projectPhases || []).map((ph) => (
                  <option key={ph} value={ph}>{ph}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Priority</span>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Start Date</span>
              <input
                type="date"
                value={form.startDate || ''}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Due Date</span>
              <input
                type="date"
                value={form.dueDate || ''}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 items-center">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Progress: {form.progress}%</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="mt-2 w-full accent-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Est. Hours</span>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.estimatedHours ?? ''}
                onChange={(e) => setForm({ ...form, estimatedHours: e.target.value ? Number(e.target.value) : undefined })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Logged Hours</span>
              <input
                type="number"
                min={0}
                step={0.5}
                value={form.loggedHours ?? ''}
                onChange={(e) => setForm({ ...form, loggedHours: e.target.value ? Number(e.target.value) : undefined })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-slate-500">3DEXPERIENCE Link</span>
              <div className="mt-1 flex gap-1">
                <input
                  type="text"
                  value={form.task3DEXP || ''}
                  onChange={(e) => setForm({ ...form, task3DEXP: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                {form.task3DEXP && (
                  <a
                    href={form.task3DEXP}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.needsDocs)}
                onChange={(e) =>
                  setForm({ ...form, needsDocs: e.target.checked, docCount: form.docCount || 1, docsSubmitted: form.docsSubmitted || 0 })
                }
              />
              <span>Requires Documents</span>
            </label>
            {form.needsDocs && (
              <label className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Required Docs:</span>
                <input
                  type="number"
                  min={1}
                  value={form.docCount ?? 1}
                  onChange={(e) => setForm({ ...form, docCount: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </label>
            )}
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Description / Notes</span>
            <textarea
              rows={3}
              value={form.notes || form.desc || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value, desc: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {form.id && (
            <button
              type="button"
              onClick={() => {
                deleteTask(form.id!);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              {form.id ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
