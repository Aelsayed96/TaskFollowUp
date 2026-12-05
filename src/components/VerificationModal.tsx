import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { VF_STATUSES, type VerificationItem, type VerificationStatus } from '../types';
import { useAppStore } from '../store/useAppStore';

interface Props {
  open: boolean;
  initial?: VerificationItem | null;
  onClose: () => void;
}

const EMPTY: Omit<VerificationItem, 'id'> = {
  title: '',
  project: '',
  assignee: '',
  status: 'Planned',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  testType: 'Thermal / Endurance',
  lab: '',
  result: '',
  notes: '',
};

export const VerificationModal: React.FC<Props> = ({ open, initial, onClose }) => {
  const { projects, upsertVerification, deleteVerification } = useAppStore();
  const [form, setForm] = useState<Omit<VerificationItem, 'id'> & { id?: number }>(EMPTY);

  useEffect(() => {
    if (open) setForm(initial ? { ...EMPTY, ...initial } : { ...EMPTY });
  }, [open, initial]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    upsertVerification({ ...form, title: form.title.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold">{form.id ? 'Edit Verification Test' : 'New Verification Test'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Test Title *</span>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Project</span>
              <input
                list="dl-vf-proj"
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="dl-vf-proj">
                {projects.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VerificationStatus })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {VF_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Assignee</span>
              <input
                value={form.assignee || ''}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Lab / Bench</span>
              <input
                value={form.lab || ''}
                onChange={(e) => setForm({ ...form, lab: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              <span className="text-xs font-medium text-slate-500">End Date</span>
              <input
                type="date"
                value={form.endDate || ''}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Result / Notes</span>
            <textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
        </div>
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {form.id && (
            <button
              type="button"
              onClick={() => {
                deleteVerification(form.id!);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
