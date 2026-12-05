import React, { useRef } from 'react';
import {
  Bell,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FileText,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getISOWeekLabel } from '../utils/dateUtils';
import {
  downloadJSON,
  exportExcelWorkbook,
  exportPDFReport,
  importExcelTasks,
} from '../utils/exportUtils';
import type { BackupPayload } from '../types';

interface HeaderProps {
  onToggleSidebar: () => void;
  onNewTask: () => void;
  onOpenGitHub: () => void;
  onOpenNotifications: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  onNewTask,
  onOpenGitHub,
  onOpenNotifications,
}) => {
  const {
    darkMode,
    toggleDarkMode,
    globalSearch,
    setGlobalSearch,
    notifications,
    buildBackupPayload,
    importBackupPayload,
    addTasksBulk,
    tasks,
    syncing,
    notify,
  } = useAppStore();

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      importBackupPayload(parsed);
    } catch (err) {
      notify(`Invalid JSON backup: ${String(err)}`, 'err');
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = tasks.reduce((m, t) => Math.max(m, t.id), 0) + 1;
      const imported = await importExcelTasks(file, next);
      if (imported.length === 0) {
        notify('No valid task rows found in Excel file.', 'err');
      } else {
        addTasksBulk(imported);
      }
    } catch (err) {
      notify(`Excel import failed: ${String(err)}`, 'err');
    }
  };

  const dangerCount = notifications.filter((n) => n.severity === 'danger').length;

  return (
    <header className="no-print h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-4 flex items-center gap-3">
      <button
        onClick={onToggleSidebar}
        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        title="Toggle sidebar"
      >
        <Menu className="w-4 h-4" />
      </button>

      <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {getISOWeekLabel()}
      </span>

      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Search tasks, projects, owners, sample lots ..."
          className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        />
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={onNewTask}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Task</span>
        </button>

        <button
          onClick={onOpenGitHub}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
          title="GitHub Sync (push / pull backup.json)"
        >
          <CloudUpload className={`w-4 h-4 ${syncing ? 'animate-pulse text-blue-500' : ''}`} />
          <span className="hidden lg:inline">GitHub Sync</span>
        </button>

        <button
          onClick={() => downloadJSON(buildBackupPayload())}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Export backup.json"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          onClick={() => jsonInputRef.current?.click()}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Import backup.json"
        >
          <Upload className="w-4 h-4" />
        </button>
        <input ref={jsonInputRef} type="file" accept=".json" className="hidden" onChange={handleImportJson} />

        <button
          onClick={() => exportExcelWorkbook(buildBackupPayload())}
          onContextMenu={(e) => {
            e.preventDefault();
            excelInputRef.current?.click();
          }}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400"
          title="Export Excel (.xlsx) — right-click to import Excel"
        >
          <FileSpreadsheet className="w-4 h-4" />
        </button>
        <input
          ref={excelInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleImportExcel}
        />

        <button
          onClick={() => exportPDFReport(buildBackupPayload())}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-600 dark:text-rose-400"
          title="Print / Save PDF Status Report"
        >
          <FileText className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Notifications (overdue, due soon, blocked)"
        >
          <Bell className="w-4 h-4" />
          {notifications.length > 0 && (
            <span
              className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ${
                dangerCount > 0 ? 'bg-red-500' : 'bg-amber-500'
              }`}
            >
              {notifications.length}
            </span>
          )}
        </button>

        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Toggle dark / light theme"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
