import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { ProjectItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { LocalFolderPickerModal } from './LocalFolderPickerModal';

interface Props {
  open: boolean;
  initial?: ProjectItem | null;
  onClose: () => void;
}

const EMPTY: Omit<ProjectItem, 'id'> = {
  name: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  objectives: '',
  kpis: '',
  pic: '',
  project3DEXP: '',
  stage: 'Design',
  type: 'New Development',
  platform: '',
  priority: 'Medium',
};

export const ProjectModal: React.FC<Props> = ({ open, initial, onClose }) => {
  const { upsertProject, deleteProject, appSettings } = useAppStore();
  const [form, setForm] = useState<Omit<ProjectItem, 'id'> & { id?: number }>(EMPTY);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);

  useEffect(() => {
    if (open) setForm(initial ? { ...EMPTY, ...initial } : { ...EMPTY });
  }, [open, initial]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsertProject({ ...form, name: form.name.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold">{form.id ? 'Edit Project' : 'New Project'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 text-sm max-h-[75vh] overflow-y-auto">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Project Name *</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">PIC (Owner)</span>
              <input
                value={form.pic || ''}
                onChange={(e) => setForm({ ...form, pic: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Platform</span>
              <input
                value={form.platform || ''}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Stage</span>
              <input
                value={form.stage || ''}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                placeholder="Design / Validation / Deployment"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Type</span>
              <input
                value={form.type || ''}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">3DEXP Ref</span>
              <input
                value={form.project3DEXP || ''}
                onChange={(e) => setForm({ ...form, project3DEXP: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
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
            <span className="text-xs font-medium text-slate-500">Objectives</span>
            <textarea
              rows={2}
              value={form.objectives || ''}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">KPIs</span>
            <textarea
              rows={2}
              value={form.kpis || ''}
              onChange={(e) => setForm({ ...form, kpis: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>

          {/* Local Folder & Program Section */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Local Folder, Program &amp; Offline Git
            </div>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Project Folder Path (Local PC)</span>
              <div className="mt-1 flex gap-1.5">
                <input
                  value={form.folderPath || ''}
                  onChange={(e) => setForm({ ...form, folderPath: e.target.value })}
                  placeholder="e.g. D:\Engineering\BLDC_StandFan"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setFolderPickerOpen(true)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium shrink-0"
                >
                  Browse
                </button>
              </div>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-500">Assigned Program</span>
                <input
                  list="modal-program-presets"
                  value={form.programName || ''}
                  onChange={(e) => setForm({ ...form, programName: e.target.value })}
                  placeholder="e.g. ANSYS Maxwell, SolidWorks"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                <datalist id="modal-program-presets">
                  {(appSettings.programs || []).map((pr) => (
                    <option key={pr.name} value={pr.name} />
                  ))}
                </datalist>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-500">Program .exe Override (Optional)</span>
                <input
                  value={form.programPath || ''}
                  onChange={(e) => setForm({ ...form, programPath: e.target.value })}
                  placeholder="Uses Settings path if blank"
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {form.id && (
            <button
              type="button"
              onClick={() => {
                deleteProject(form.id!);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
              Save Project
            </button>
          </div>
        </div>
      </form>

      <LocalFolderPickerModal
        open={folderPickerOpen}
        initialPath={form.folderPath || ''}
        onSelect={(folderPath) => setForm((prev) => ({ ...prev, folderPath }))}
        onClose={() => setFolderPickerOpen(false)}
      />
    </div>
  );
};
