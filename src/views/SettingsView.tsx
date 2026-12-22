import React, { useRef, useState } from 'react';
import { Cpu, Download, Image as ImageIcon, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { AppSettings, ProgramPreset } from '../types';
import { useAppStore } from '../store/useAppStore';

type ListKey = 'categories' | 'products' | 'projectTypes' | 'projectPhases' | 'teams' | 'persons';

const SECTIONS: { key: ListKey; label: string; placeholder: string; defaultColor: string }[] = [
  { key: 'categories', label: 'Task Categories (with custom colors)', placeholder: 'e.g. Motor Simulation', defaultColor: '#7c3aed' },
  { key: 'teams', label: 'Teams (with custom colors)', placeholder: 'e.g. SHA TEAM, Motor R&D', defaultColor: '#0284c7' },
  { key: 'persons', label: 'Persons / PICs (Working With)', placeholder: 'e.g. Ahmed Elsayed', defaultColor: '#0f766e' },
  { key: 'products', label: 'Products', placeholder: 'e.g. STAND FAN, BLDC', defaultColor: '#2563eb' },
  { key: 'projectTypes', label: 'Project Types', placeholder: 'e.g. Cost Reduction', defaultColor: '#d97706' },
  { key: 'projectPhases', label: 'Project Phases', placeholder: 'e.g. ES, PP, MP', defaultColor: '#059669' },
];

export const SettingsView: React.FC = () => {
  const { appSettings, updateAppSettings, resetAppSettings, companyLogo, setCompanyLogo, notify } = useAppStore();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [colors, setColors] = useState<Record<string, string>>({});
  const [newProgName, setNewProgName] = useState('');
  const [newProgExe, setNewProgExe] = useState('');
  const impRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCompanyLogo(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const addItem = (key: ListKey, fallbackColor: string) => {
    const val = (inputs[key] || '').trim();
    if (!val) return;
    const cur = appSettings[key] || [];
    const chosenColor = colors[key] || fallbackColor;
    const nextColors = { ...(appSettings.itemColors || {}), [val]: chosenColor };
    if (cur.includes(val)) {
      updateAppSettings({ ...appSettings, itemColors: nextColors });
      setInputs({ ...inputs, [key]: '' });
      return;
    }
    updateAppSettings({ ...appSettings, [key]: [...cur, val], itemColors: nextColors });
    setInputs({ ...inputs, [key]: '' });
  };

  const changeItemColor = (item: string, color: string) => {
    updateAppSettings({
      ...appSettings,
      itemColors: { ...(appSettings.itemColors || {}), [item]: color },
    });
  };

  const removeItem = (key: ListKey, idx: number) => {
    updateAppSettings({
      ...appSettings,
      [key]: (appSettings[key] || []).filter((_, i) => i !== idx),
    });
  };

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(appSettings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'task-followup-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importSettings = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text()) as Partial<AppSettings>;
      updateAppSettings({
        ...appSettings,
        ...parsed,
        itemColors: { ...(appSettings.itemColors || {}), ...(parsed.itemColors || {}) },
      });
    } catch (err) {
      notify(`Invalid settings file: ${String(err)}`, 'err');
    }
  };

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Company Logo Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {companyLogo ? (
            <img
              src={companyLogo}
              alt="Company logo preview"
              className="h-12 max-w-[140px] object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <ImageIcon className="w-6 h-6" />
            </div>
          )}
          <div>
            <h2 className="font-semibold text-sm">Company / Team Logo</h2>
            <p className="text-xs text-slate-500">
              Shown in the sidebar and PDF status reports (PNG, JPG, SVG, or WebP).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => logoRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            <Upload className="w-3.5 h-3.5" /> {companyLogo ? 'Change Logo' : 'Upload Logo'}
          </button>
          {companyLogo && (
            <button
              onClick={() => setCompanyLogo('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 dark:border-red-900/60 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          )}
          <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoFile} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div>
          <h2 className="font-semibold text-base">Custom Lists &amp; Badge Colors</h2>
          <p className="text-xs text-slate-500">
            Items and colors defined here appear live in New Task, Task Detail Panel, Kanban cards, Table, and Filters.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button
            onClick={() => impRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-3.5 h-3.5" /> Import
          </button>
          <input ref={impRef} type="file" accept=".json" className="hidden" onChange={importSettings} />
          <button
            onClick={resetAppSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 dark:border-red-900/60 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SECTIONS.map((sec) => {
          const pickerVal = colors[sec.key] || sec.defaultColor;
          return (
            <div
              key={sec.key}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
            >
              <div className="font-semibold text-sm">{sec.label}</div>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={pickerVal}
                  onChange={(e) => setColors({ ...colors, [sec.key]: e.target.value })}
                  title="Pick badge color for new item"
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                />
                <input
                  value={inputs[sec.key] || ''}
                  onChange={(e) => setInputs({ ...inputs, [sec.key]: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && addItem(sec.key, sec.defaultColor)}
                  placeholder={sec.placeholder}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  onClick={() => addItem(sec.key, sec.defaultColor)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(appSettings[sec.key] || []).map((item, idx) => {
                  const c = (appSettings.itemColors || {})[item] || sec.defaultColor;
                  return (
                    <span
                      key={item}
                      style={{ backgroundColor: `${c}18`, borderColor: `${c}55`, color: c }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border"
                    >
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => changeItemColor(item, e.target.value)}
                        title={`Change color for ${item}`}
                        className="w-3.5 h-3.5 rounded-full border-0 p-0 cursor-pointer bg-transparent"
                      />
                      <span>{item}</span>
                      <button
                        onClick={() => removeItem(sec.key, idx)}
                        className="opacity-70 hover:opacity-100"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Engineering Programs & Local Executable Paths */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-600" />
          <div>
            <h3 className="font-semibold text-sm">Engineering Programs &amp; Local Executable Paths</h3>
            <p className="text-xs text-slate-500">
              Assign optional local <code className="font-mono">.exe</code> paths once (e.g. ANSYS Maxwell, SolidWorks, MATLAB) so any project can launch them directly offline.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
          <input
            value={newProgName}
            onChange={(e) => setNewProgName(e.target.value)}
            placeholder="Program name (e.g. ANSYS Maxwell)"
            className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
          <input
            value={newProgExe}
            onChange={(e) => setNewProgExe(e.target.value)}
            placeholder="Optional .exe path (leave blank to use Windows default app)"
            className="sm:col-span-6 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={() => {
              const name = newProgName.trim();
              if (!name) return;
              const existing: ProgramPreset[] = appSettings.programs || [];
              const filtered = existing.filter((p) => p.name.toLowerCase() !== name.toLowerCase());
              updateAppSettings({
                ...appSettings,
                programs: [...filtered, { name, executablePath: newProgExe.trim() }],
              });
              setNewProgName('');
              setNewProgExe('');
            }}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
          {(appSettings.programs || []).map((prog, idx) => (
            <div key={prog.name} className="px-3 py-2 flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs">
              <span className="font-medium w-40 shrink-0 truncate">{prog.name}</span>
              <input
                value={prog.executablePath || ''}
                onChange={(e) => {
                  const next = [...(appSettings.programs || [])];
                  next[idx] = { ...prog, executablePath: e.target.value };
                  updateAppSettings({ ...appSettings, programs: next });
                }}
                placeholder="OS default app (or paste C:\Program Files\...\app.exe)"
                className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() =>
                  updateAppSettings({
                    ...appSettings,
                    programs: (appSettings.programs || []).filter((_, i) => i !== idx),
                  })
                }
                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600"
                title="Remove program"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
