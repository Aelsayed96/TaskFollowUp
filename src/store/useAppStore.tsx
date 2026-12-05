import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APP_SETTINGS,
  type AppNotification,
  type AppSettings,
  type BackupPayload,
  type CustomColumn,
  type GitHubConfig,
  type NavTab,
  type ProjectItem,
  type QuickNoteItem,
  type ReminderItem,
  type SampleLotItem,
  type TaskItem,
  type TaskStatus,
  type VerificationItem,
} from '../types';
import { daysUntil } from '../utils/dateUtils';
import {
  loadGitHubConfig,
  pullFromGitHub,
  pushToGitHub,
  saveGitHubConfig,
} from '../utils/githubSync';

const STORAGE_KEY = 'task_followup_v2_state';
const DARK_KEY = 'dark-mode';
const LOGO_KEY = 'companyLogo';

interface ToastMsg {
  id: number;
  text: string;
  tone: 'ok' | 'err' | 'info';
}

interface AppContextValue {
  tasks: TaskItem[];
  projects: ProjectItem[];
  sampleLots: SampleLotItem[];
  vfItems: VerificationItem[];
  whWorkdays: number[];
  customCols: CustomColumn[];
  notesList: QuickNoteItem[];
  remindersList: ReminderItem[];
  appSettings: AppSettings;
  companyLogo: string;
  darkMode: boolean;
  activeTab: NavTab;
  globalSearch: string;
  ghConfig: GitHubConfig;
  syncing: boolean;
  notifications: AppNotification[];
  toasts: ToastMsg[];
  setActiveTab: (t: NavTab) => void;
  setGlobalSearch: (s: string) => void;
  toggleDarkMode: () => void;
  notify: (text: string, tone?: 'ok' | 'err' | 'info') => void;
  upsertTask: (t: Omit<TaskItem, 'id'> & { id?: number }) => void;
  deleteTask: (id: number) => void;
  moveTaskStatus: (id: number, status: TaskStatus) => void;
  addTasksBulk: (newTasks: TaskItem[]) => void;
  upsertProject: (p: Omit<ProjectItem, 'id'> & { id?: number }) => void;
  deleteProject: (id: number) => void;
  upsertSampleLot: (s: Omit<SampleLotItem, 'id'> & { id?: number }) => void;
  deleteSampleLot: (id: number) => void;
  upsertVerification: (v: Omit<VerificationItem, 'id'> & { id?: number }) => void;
  deleteVerification: (id: number) => void;
  setWhWorkdays: (days: number[]) => void;
  // Notes & Reminders
  addNote: (text: string) => void;
  deleteNote: (id: number) => void;
  addReminder: (text: string, date?: string) => void;
  toggleReminder: (id: number) => void;
  deleteReminder: (id: number) => void;
  // Settings
  updateAppSettings: (next: AppSettings) => void;
  resetAppSettings: () => void;
  setCompanyLogo: (dataUrl: string) => void;
  // Backup & GitHub Sync
  buildBackupPayload: () => BackupPayload;
  importBackupPayload: (payload: BackupPayload) => void;
  updateGhConfig: (cfg: GitHubConfig) => void;
  syncPushGitHub: () => Promise<void>;
  syncPullGitHub: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function nextId(items: { id: number }[]): number {
  return items.reduce((m, it) => Math.max(m, Number(it.id) || 0), 0) + 1;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [sampleLots, setSampleLots] = useState<SampleLotItem[]>([]);
  const [vfItems, setVfItems] = useState<VerificationItem[]>([]);
  const [whWorkdays, setWhWorkdaysState] = useState<number[]>([0, 1, 2, 3, 4]);
  const [customCols, setCustomCols] = useState<CustomColumn[]>([]);
  const [notesList, setNotesList] = useState<QuickNoteItem[]>([]);
  const [remindersList, setRemindersList] = useState<ReminderItem[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [companyLogo, setCompanyLogoState] = useState<string>(() => {
    try {
      return localStorage.getItem(LOGO_KEY) || '';
    } catch {
      return '';
    }
  });
  const [hydrated, setHydrated] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DARK_KEY) === 'true' || localStorage.getItem(DARK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>('tasks');
  const [globalSearch, setGlobalSearch] = useState('');
  const [ghConfig, setGhConfig] = useState<GitHubConfig>(() => loadGitHubConfig());
  const [syncing, setSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const notify = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(DARK_KEY, darkMode ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    let loaded = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<BackupPayload>;
        if (Array.isArray(d.tasks)) setTasks(d.tasks);
        if (Array.isArray(d.projects)) setProjects(d.projects);
        if (Array.isArray(d.sampleLots)) setSampleLots(d.sampleLots);
        if (Array.isArray(d.vfItems)) setVfItems(d.vfItems);
        if (Array.isArray(d.whWorkdays) && d.whWorkdays.length) setWhWorkdaysState(d.whWorkdays);
        if (Array.isArray(d.customCols)) setCustomCols(d.customCols);
        if (Array.isArray(d.notesList)) setNotesList(d.notesList);
        if (Array.isArray(d.remindersList)) setRemindersList(d.remindersList);
        if (d.appSettings) {
          setAppSettings({
            ...DEFAULT_APP_SETTINGS,
            ...d.appSettings,
            itemColors: { ...DEFAULT_APP_SETTINGS.itemColors, ...(d.appSettings.itemColors || {}) },
          });
        }
        loaded = true;
      }
    } catch {
      // ignore
    }
    if (loaded) {
      setHydrated(true);
      return;
    }
    fetch('./backup.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Partial<BackupPayload> | null) => {
        if (d) {
          if (Array.isArray(d.tasks)) setTasks(d.tasks);
          if (Array.isArray(d.projects)) setProjects(d.projects);
          if (Array.isArray(d.sampleLots)) setSampleLots(d.sampleLots);
          if (Array.isArray(d.vfItems)) setVfItems(d.vfItems);
          if (Array.isArray(d.whWorkdays) && d.whWorkdays.length) setWhWorkdaysState(d.whWorkdays);
          if (Array.isArray(d.customCols)) setCustomCols(d.customCols);
          if (Array.isArray(d.notesList)) setNotesList(d.notesList);
          if (Array.isArray(d.remindersList)) setRemindersList(d.remindersList);
          if (d.appSettings) {
          setAppSettings({
            ...DEFAULT_APP_SETTINGS,
            ...d.appSettings,
            itemColors: { ...DEFAULT_APP_SETTINGS.itemColors, ...(d.appSettings.itemColors || {}) },
          });
        }
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  const buildBackupPayload = useCallback(
    (): BackupPayload => ({
      version: '2.1',
      exportDate: new Date().toISOString(),
      tasks,
      projects,
      sampleLots,
      vfItems,
      whWorkdays,
      customCols,
      notesList,
      remindersList,
      appSettings,
    }),
    [tasks, projects, sampleLots, vfItems, whWorkdays, customCols, notesList, remindersList, appSettings]
  );

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildBackupPayload()));
      localStorage.setItem('wh_workdays_v2', JSON.stringify(whWorkdays));
    } catch {
      // ignore quota errors
    }
  }, [hydrated, buildBackupPayload, whWorkdays]);

  const importBackupPayload = useCallback(
    (payload: BackupPayload) => {
      try {
        localStorage.setItem('task-manager-pre-import-backup', JSON.stringify(buildBackupPayload()));
      } catch {
        // ignore
      }
      setTasks(Array.isArray(payload.tasks) ? payload.tasks : []);
      setProjects(Array.isArray(payload.projects) ? payload.projects : []);
      setSampleLots(Array.isArray(payload.sampleLots) ? payload.sampleLots : []);
      setVfItems(Array.isArray(payload.vfItems) ? payload.vfItems : []);
      if (Array.isArray(payload.whWorkdays) && payload.whWorkdays.length) {
        setWhWorkdaysState(payload.whWorkdays);
      }
      setCustomCols(Array.isArray(payload.customCols) ? payload.customCols : []);
      if (Array.isArray(payload.notesList)) setNotesList(payload.notesList);
      if (Array.isArray(payload.remindersList)) setRemindersList(payload.remindersList);
      if (payload.appSettings) setAppSettings({ ...DEFAULT_APP_SETTINGS, ...payload.appSettings });
      notify(
        `Imported ${payload.tasks?.length || 0} tasks, ${payload.projects?.length || 0} projects, ${payload.sampleLots?.length || 0} sample lots`,
        'ok'
      );
    },
    [buildBackupPayload, notify]
  );

  const upsertTask = useCallback(
    (t: Omit<TaskItem, 'id'> & { id?: number }) => {
      setTasks((prev) => {
        const now = new Date().toISOString();
        if (t.id != null && prev.some((x) => x.id === t.id)) {
          return prev.map((x) => {
            if (x.id !== t.id) return x;
            let pHist = [...(t.priorityHistory ?? x.priorityHistory ?? [])];
            if (x.priority && t.priority && x.priority !== t.priority) {
              pHist.push({
                ts: Date.now(),
                date: now.slice(0, 10),
                oldPriority: x.priority,
                newPriority: t.priority,
              });
            }
            return { ...x, ...t, id: x.id, priorityHistory: pHist, lastModified: now };
          });
        }
        return [...prev, { ...t, id: nextId(prev), lastModified: now }];
      });
      notify(t.id ? 'Task updated' : 'Task created', 'ok');
    },
    [notify]
  );

  const deleteTask = useCallback(
    (id: number) => {
      setTasks((prev) => prev.filter((x) => x.id !== id));
      notify(`Deleted task #${id}`, 'info');
    },
    [notify]
  );

  const moveTaskStatus = useCallback((id: number, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((x) =>
        x.id === id
          ? {
              ...x,
              status,
              progress: status === 'Done' ? 100 : x.progress,
              lastModified: new Date().toISOString(),
            }
          : x
      )
    );
  }, []);

  const addTasksBulk = useCallback(
    (newTasks: TaskItem[]) => {
      setTasks((prev) => [...prev, ...newTasks]);
      notify(`Imported ${newTasks.length} tasks from Excel`, 'ok');
    },
    [notify]
  );

  const upsertProject = useCallback(
    (p: Omit<ProjectItem, 'id'> & { id?: number }) => {
      setProjects((prev) => {
        if (p.id != null && prev.some((x) => x.id === p.id)) {
          return prev.map((x) => (x.id === p.id ? { ...x, ...p, id: x.id } : x));
        }
        return [...prev, { ...p, id: nextId(prev) }];
      });
      notify(p.id ? 'Project updated' : 'Project added', 'ok');
    },
    [notify]
  );

  const deleteProject = useCallback(
    (id: number) => {
      setProjects((prev) => prev.filter((x) => x.id !== id));
      notify('Project removed', 'info');
    },
    [notify]
  );

  const upsertSampleLot = useCallback(
    (s: Omit<SampleLotItem, 'id'> & { id?: number }) => {
      setSampleLots((prev) => {
        const now = new Date().toISOString();
        if (s.id != null && prev.some((x) => x.id === s.id)) {
          return prev.map((x) => (x.id === s.id ? { ...x, ...s, id: x.id, updatedAt: now } : x));
        }
        return [...prev, { ...s, id: nextId(prev), createdAt: now, updatedAt: now }];
      });
      notify(s.id ? 'Sample lot updated' : 'Sample lot added', 'ok');
    },
    [notify]
  );

  const deleteSampleLot = useCallback(
    (id: number) => {
      setSampleLots((prev) => prev.filter((x) => x.id !== id));
      notify('Sample lot removed', 'info');
    },
    [notify]
  );

  const upsertVerification = useCallback(
    (v: Omit<VerificationItem, 'id'> & { id?: number }) => {
      setVfItems((prev) => {
        if (v.id != null && prev.some((x) => x.id === v.id)) {
          return prev.map((x) => (x.id === v.id ? { ...x, ...v, id: x.id } : x));
        }
        return [...prev, { ...v, id: nextId(prev) }];
      });
      notify(v.id ? 'Verification item updated' : 'Verification item added', 'ok');
    },
    [notify]
  );

  const deleteVerification = useCallback(
    (id: number) => {
      setVfItems((prev) => prev.filter((x) => x.id !== id));
      notify('Verification item removed', 'info');
    },
    [notify]
  );

  // Notes & Reminders
  const addNote = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setNotesList((prev) => [{ id: nextId(prev), text: clean, ts: Date.now() }, ...prev]);
      notify('Note added', 'ok');
    },
    [notify]
  );

  const deleteNote = useCallback((id: number) => {
    setNotesList((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addReminder = useCallback(
    (text: string, date?: string) => {
      const clean = text.trim();
      if (!clean) return;
      setRemindersList((prev) => [
        { id: nextId(prev), text: clean, date: date || '', done: false, ts: Date.now() },
        ...prev,
      ]);
      notify('Reminder added', 'ok');
    },
    [notify]
  );

  const toggleReminder = useCallback((id: number) => {
    setRemindersList((prev) => prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r)));
  }, []);

  const deleteReminder = useCallback((id: number) => {
    setRemindersList((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Settings
  const updateAppSettings = useCallback(
    (next: AppSettings) => {
      setAppSettings(next);
      notify('Settings saved', 'ok');
    },
    [notify]
  );

  const resetAppSettings = useCallback(() => {
    setAppSettings(DEFAULT_APP_SETTINGS);
    notify('Settings reset to defaults', 'info');
  }, [notify]);

  const setCompanyLogo = useCallback(
    (dataUrl: string) => {
      setCompanyLogoState(dataUrl);
      try {
        if (dataUrl) localStorage.setItem(LOGO_KEY, dataUrl);
        else localStorage.removeItem(LOGO_KEY);
      } catch {
        notify('Logo image is too large for browser storage (try < 500 KB).', 'err');
        return;
      }
      notify(dataUrl ? 'Company logo updated' : 'Company logo removed', 'ok');
    },
    [notify]
  );

  const updateGhConfig = useCallback(
    (cfg: GitHubConfig) => {
      setGhConfig(cfg);
      saveGitHubConfig(cfg);
      notify('GitHub sync settings saved', 'ok');
    },
    [notify]
  );

  const syncPushGitHub = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await pushToGitHub(ghConfig, buildBackupPayload());
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch (err) {
      notify(`GitHub push error: ${String(err)}`, 'err');
    } finally {
      setSyncing(false);
    }
  }, [ghConfig, buildBackupPayload, notify]);

  const syncPullGitHub = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await pullFromGitHub(ghConfig);
      if (res.ok && res.data) {
        importBackupPayload(res.data);
      } else {
        notify(res.msg, 'err');
      }
    } catch (err) {
      notify(`GitHub load error: ${String(err)}`, 'err');
    } finally {
      setSyncing(false);
    }
  }, [ghConfig, importBackupPayload, notify]);

  const notifications = useMemo<AppNotification[]>(() => {
    const list: AppNotification[] = [];
    for (const t of tasks) {
      if (t.status === 'Done') continue;
      if (t.needsDocs && (t.docsSubmitted || 0) < (t.docCount || 1)) {
        list.push({
          id: `doc-${t.id}`,
          severity: 'warning',
          title: `Pending Docs (${t.docsSubmitted || 0}/${t.docCount || 1}): ${t.title}`,
          detail: `${t.project || 'Unassigned'} · ${t.assignee || 'No owner'}`,
          tab: 'tasks',
          targetId: t.id,
        });
      }
      if (t.status === 'Blocked') {
        list.push({
          id: `blk-${t.id}`,
          severity: 'danger',
          title: `Blocked: ${t.title}`,
          detail: `${t.project || 'Unassigned'} · ${t.assignee || 'No owner'}`,
          tab: 'tasks',
          targetId: t.id,
        });
      }
      const d = daysUntil(t.dueDate);
      if (d !== null && d < 0) {
        list.push({
          id: `ovd-${t.id}`,
          severity: 'danger',
          title: `Overdue (${Math.abs(d)}d): ${t.title}`,
          detail: `Due ${t.dueDate} · ${t.assignee || 'Unassigned'}`,
          tab: 'tasks',
          targetId: t.id,
        });
      } else if (d !== null && d <= 3) {
        list.push({
          id: `soon-${t.id}`,
          severity: 'warning',
          title: d === 0 ? `Due Today: ${t.title}` : `Due in ${d}d: ${t.title}`,
          detail: `${t.project || ''} · ${t.assignee || 'Unassigned'}`,
          tab: 'tasks',
          targetId: t.id,
        });
      }
    }
    for (const r of remindersList) {
      if (r.done) continue;
      const d = daysUntil(r.date);
      if (d !== null && d <= 2) {
        list.push({
          id: `rem-${r.id}`,
          severity: d < 0 ? 'danger' : 'warning',
          title: `Reminder: ${r.text}`,
          detail: r.date ? `Due ${r.date}` : 'Active reminder',
          tab: 'notes',
        });
      }
    }
    for (const s of sampleLots) {
      const pending = (s.teams || []).filter((tm) => !tm.received);
      if (pending.length > 0) {
        list.push({
          id: `smp-${s.id}`,
          severity: 'info',
          title: `Sample Lot #${s.lotNumber} (${s.project})`,
          detail: `Pending receipt by ${pending.map((p) => p.name).join(', ')}`,
          tab: 'samples',
          targetId: s.id,
        });
      }
    }
    return list;
  }, [tasks, sampleLots, remindersList]);

  return (
    <AppContext.Provider
      value={{
        tasks,
        projects,
        sampleLots,
        vfItems,
        whWorkdays,
        customCols,
        notesList,
        remindersList,
        appSettings,
        companyLogo,
        darkMode,
        activeTab,
        globalSearch,
        ghConfig,
        syncing,
        notifications,
        toasts,
        setActiveTab,
        setGlobalSearch,
        toggleDarkMode: () => setDarkMode((d) => !d),
        notify,
        upsertTask,
        deleteTask,
        moveTaskStatus,
        addTasksBulk,
        upsertProject,
        deleteProject,
        upsertSampleLot,
        deleteSampleLot,
        upsertVerification,
        deleteVerification,
        setWhWorkdays: setWhWorkdaysState,
        addNote,
        deleteNote,
        addReminder,
        toggleReminder,
        deleteReminder,
        updateAppSettings,
        resetAppSettings,
        setCompanyLogo,
        buildBackupPayload,
        importBackupPayload,
        updateGhConfig,
        syncPushGitHub,
        syncPullGitHub,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
