import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileCheck2,
  History,
  ListTodo,
  MessageSquarePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type SubtaskItem,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { useAppStore } from '../store/useAppStore';
import { formatShortDate, todayISO } from '../utils/dateUtils';

interface Props {
  taskId: number | null;
  onClose: () => void;
}

type PanelTab = 'overview' | 'subtasks' | 'updates' | 'history';

export const TaskDetailPanel: React.FC<Props> = ({ taskId, onClose }) => {
  const { tasks, projects, appSettings, upsertTask, deleteTask, notify } = useAppStore();
  const task = tasks.find((t) => t.id === taskId) || null;
  const [tab, setTab] = useState<PanelTab>('overview');
  const [form, setForm] = useState<TaskItem | null>(null);

  // Subtask form
  const [subTitle, setSubTitle] = useState('');
  const [subDue, setSubDue] = useState('');
  const [subAssignee, setSubAssignee] = useState('');

  // Progress update form
  const [updText, setUpdText] = useState('');
  const [updDate, setUpdDate] = useState(todayISO());

  // Postpone due date form
  const [postDate, setPostDate] = useState('');
  const [postReason, setPostReason] = useState('');

  useEffect(() => {
    if (task) {
      setForm({ ...task });
      setPostDate(task.dueDate || '');
    } else {
      setForm(null);
    }
  }, [task]);

  if (!task || !form) return null;

  const projectNames = Array.from(
    new Set([...projects.map((p) => p.name), ...tasks.map((t) => t.project)].filter(Boolean))
  ).sort();
  const assignees = Array.from(
    new Set([...(appSettings.persons || []), ...tasks.map((t) => t.assignee), ...tasks.map((t) => t.followWith || '')].filter(Boolean))
  ).sort();

  const subtasks = form.subtasks || [];
  const subDone = subtasks.filter((s) => s.done).length;
  const subPct = subtasks.length ? Math.round((subDone / subtasks.length) * 100) : 0;

  const saveOverview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    upsertTask({ ...form, title: form.title.trim(), progress: Number(form.progress) || 0 });
  };

  const addSubtask = () => {
    if (!subTitle.trim()) return;
    const next: SubtaskItem[] = [
      ...subtasks,
      { title: subTitle.trim(), done: false, due: subDue || undefined, assignee: subAssignee.trim() || undefined },
    ];
    upsertTask({ ...form, subtasks: next });
    setSubTitle('');
    setSubDue('');
    setSubAssignee('');
  };

  const toggleSubtask = (idx: number) => {
    const next = subtasks.map((s, i) => (i === idx ? { ...s, done: !s.done } : s));
    upsertTask({ ...form, subtasks: next });
  };

  const removeSubtask = (idx: number) => {
    const next = subtasks.filter((_, i) => i !== idx);
    upsertTask({ ...form, subtasks: next });
  };

  const saveUpdate = () => {
    if (!updText.trim()) return;
    const next = [
      ...(form.updates || []),
      { ts: Date.now(), date: updDate || todayISO(), text: updText.trim() },
    ];
    upsertTask({ ...form, updates: next });
    setUpdText('');
  };

  const savePostpone = () => {
    if (!postDate) {
      notify('Select a new due date first.', 'err');
      return;
    }
    if (!postReason.trim()) {
      notify('Enter a reason for postponing the due date.', 'err');
      return;
    }
    const nextHist = [
      ...(form.followupHistory || []),
      {
        ts: Date.now(),
        date: todayISO(),
        oldDueDate: form.dueDate || '',
        newDueDate: postDate,
        issue: postReason.trim(),
      },
    ];
    upsertTask({ ...form, dueDate: postDate, followupHistory: nextHist });
    setPostReason('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-400">Task #{form.id}</div>
            <h3 className="font-semibold text-base truncate">{form.title}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                deleteTask(form.id);
                onClose();
              }}
              className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              title="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Panel Tabs */}
        <div className="px-5 pt-2 border-b border-slate-200 dark:border-slate-800 flex gap-1 text-xs font-medium">
          {[
            { id: 'overview' as const, label: 'Overview & Docs', icon: <FileCheck2 className="w-3.5 h-3.5" /> },
            { id: 'subtasks' as const, label: `Subtasks (${subDone}/${subtasks.length})`, icon: <ListTodo className="w-3.5 h-3.5" /> },
            { id: 'updates' as const, label: `Updates (${(form.updates || []).length})`, icon: <MessageSquarePlus className="w-3.5 h-3.5" /> },
            {
              id: 'history' as const,
              label: `Postpone & History (${(form.followupHistory || []).length + (form.priorityHistory || []).length})`,
              icon: <History className="w-3.5 h-3.5" />,
            },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 text-sm">
          {tab === 'overview' && (
            <form onSubmit={saveOverview} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-500">Title</span>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Project</span>
                  <input
                    list="tp-dl-proj"
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <datalist id="tp-dl-proj">
                    {projectNames.map((n) => <option key={n} value={n} />)}
                  </datalist>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Owner / Assignee</span>
                  <input
                    list="tp-dl-ass"
                    value={form.assignee}
                    onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <datalist id="tp-dl-ass">
                    {assignees.map((a) => <option key={a} value={a} />)}
                  </datalist>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Working With (PIC)</span>
                  <input
                    list="tp-dl-ass"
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
                    {(appSettings.teams || []).map((tm) => <option key={tm} value={tm}>{tm}</option>)}
                    {form.team && !(appSettings.teams || []).includes(form.team) && <option value={form.team}>{form.team}</option>}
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
                    {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Priority</span>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Category</span>
                  <select
                    value={form.category || ''}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">— Category —</option>
                    {(appSettings.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
                    {form.category && !(appSettings.categories || []).includes(form.category) && <option value={form.category}>{form.category}</option>}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Product</span>
                  <select
                    value={form.product || ''}
                    onChange={(e) => setForm({ ...form, product: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">— Product —</option>
                    {(appSettings.products || []).map((p) => <option key={p} value={p}>{p}</option>)}
                    {form.product && !(appSettings.products || []).includes(form.product) && <option value={form.product}>{form.product}</option>}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Project Type</span>
                  <select
                    value={form.projectType || ''}
                    onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">— Type —</option>
                    {(appSettings.projectTypes || []).map((p) => <option key={p} value={p}>{p}</option>)}
                    {form.projectType && !(appSettings.projectTypes || []).includes(form.projectType) && <option value={form.projectType}>{form.projectType}</option>}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Phase</span>
                  <select
                    value={form.projectPhase || ''}
                    onChange={(e) => setForm({ ...form, projectPhase: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="">— Phase —</option>
                    {(appSettings.projectPhases || []).map((p) => <option key={p} value={p}>{p}</option>)}
                    {form.projectPhase && !(appSettings.projectPhases || []).includes(form.projectPhase) && <option value={form.projectPhase}>{form.projectPhase}</option>}
                  </select>
                </label>
              </div>

              {/* Documents Tracking Section */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
                <label className="flex items-center gap-2 font-medium text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.needsDocs)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        needsDocs: e.target.checked,
                        docCount: form.docCount || 1,
                        docsSubmitted: form.docsSubmitted || 0,
                      })
                    }
                  />
                  <span>Requires Documents (enables Document Alarm if incomplete)</span>
                </label>
                {form.needsDocs && (
                  <div className="grid grid-cols-3 gap-3 items-center">
                    <label className="block">
                      <span className="text-xs text-slate-500">Required Docs</span>
                      <input
                        type="number"
                        min={1}
                        value={form.docCount ?? 1}
                        onChange={(e) => setForm({ ...form, docCount: Math.max(1, Number(e.target.value) || 1) })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-500">Submitted Docs</span>
                      <input
                        type="number"
                        min={0}
                        value={form.docsSubmitted ?? 0}
                        onChange={(e) => setForm({ ...form, docsSubmitted: Math.max(0, Number(e.target.value) || 0) })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </label>
                    <div className="pt-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          (form.docsSubmitted || 0) >= (form.docCount || 1)
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {(form.docsSubmitted || 0) >= (form.docCount || 1)
                          ? 'Complete'
                          : `Pending (${form.docsSubmitted || 0}/${form.docCount || 1})`}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 items-center">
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
                <label className="block">
                  <span className="text-xs font-medium text-slate-500">Est. Hours</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.estimatedHours ?? ''}
                    onChange={(e) => setForm({ ...form, estimatedHours: e.target.value ? Number(e.target.value) : undefined })}
                    className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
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
                    className="mt-1 w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-500">3DEXPERIENCE Link</span>
                <div className="mt-1 flex gap-1.5">
                  <input
                    value={form.task3DEXP || ''}
                    onChange={(e) => setForm({ ...form, task3DEXP: e.target.value })}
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

              <label className="block">
                <span className="text-xs font-medium text-slate-500">Description / Notes</span>
                <textarea
                  rows={3}
                  value={form.notes || form.desc || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value, desc: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
                  Save Task Changes
                </button>
              </div>
            </form>
          )}

          {tab === 'subtasks' && (
            <div className="space-y-4">
              {subtasks.length > 0 && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">{subDone} of {subtasks.length} completed</span>
                    <span className="font-mono font-semibold">{subPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${subPct}%` }} />
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-slate-800/40">
                <input
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
                  placeholder="Add a subtask title ..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={subAssignee}
                    onChange={(e) => setSubAssignee(e.target.value)}
                    placeholder="Assignee (optional)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    type="date"
                    value={subDue}
                    onChange={(e) => setSubDue(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addSubtask}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Subtask
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {subtasks.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400">No subtasks yet.</div>
                ) : (
                  subtasks.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    >
                      <button onClick={() => toggleSubtask(idx)} className="text-blue-600 shrink-0">
                        {s.done ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-slate-400" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm ${s.done ? 'line-through text-slate-400' : 'font-medium'}`}>{s.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {s.assignee || 'Unassigned'}{s.due ? ` · Due ${formatShortDate(s.due)}` : ''}
                        </div>
                      </div>
                      <button onClick={() => removeSubtask(idx)} className="p-1 text-slate-400 hover:text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'updates' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-slate-800/40">
                <textarea
                  rows={2}
                  value={updText}
                  onChange={(e) => setUpdText(e.target.value)}
                  placeholder="Write a progress update or follow-up comment ..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="date"
                    value={updDate}
                    onChange={(e) => setUpdDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    onClick={saveUpdate}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Post Update
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {!(form.updates || []).length ? (
                  <div className="text-center py-10 text-xs text-slate-400">No progress updates yet.</div>
                ) : (
                  [...(form.updates || [])].reverse().map((u, i) => (
                    <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                        <span className="font-mono">{formatShortDate(u.date)}</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300 font-medium">
                          Update
                        </span>
                      </div>
                      <div className="text-sm whitespace-pre-wrap">{u.text}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-5">
              {/* Postpone due date box */}
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-xs text-amber-800 dark:text-amber-300">
                  <CalendarClock className="w-4 h-4" /> Postpone / Reschedule Due Date
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={postDate}
                    onChange={(e) => setPostDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    value={postReason}
                    onChange={(e) => setPostReason(e.target.value)}
                    placeholder="Reason / issue for reschedule ..."
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={savePostpone}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium"
                  >
                    Save New Due Date &amp; Log Reason
                  </button>
                </div>
              </div>

              {/* Due date history */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Due Date History ({(form.followupHistory || []).length})
                </h4>
                {!(form.followupHistory || []).length ? (
                  <div className="text-xs text-slate-400">No due-date changes recorded.</div>
                ) : (
                  <div className="space-y-2">
                    {[...(form.followupHistory || [])].reverse().map((h, i) => (
                      <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div className="flex justify-between text-slate-500 font-mono mb-1">
                          <span>{formatShortDate(h.oldDueDate)} → <b className="text-slate-900 dark:text-white">{formatShortDate(h.newDueDate)}</b></span>
                          <span>Logged {formatShortDate(h.date)}</span>
                        </div>
                        <div className="text-sm">{h.issue}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Priority history */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Priority History ({(form.priorityHistory || []).length})
                </h4>
                {!(form.priorityHistory || []).length ? (
                  <div className="text-xs text-slate-400">No priority changes recorded.</div>
                ) : (
                  <div className="space-y-1.5">
                    {[...(form.priorityHistory || [])].reverse().map((h, i) => (
                      <div key={i} className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex justify-between">
                        <span>{h.oldPriority} → <b>{h.newPriority}</b></span>
                        <span className="font-mono text-slate-400">{formatShortDate(h.date)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
