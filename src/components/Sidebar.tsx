import React, { useRef } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  FlaskConical,
  FolderKanban,
  GanttChartSquare,
  Package,
  Settings,
  StickyNote,
  Users,
} from 'lucide-react';
import type { NavTab } from '../types';
import { useAppStore } from '../store/useAppStore';

interface SidebarProps {
  collapsed: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed }) => {
  const { activeTab, setActiveTab, tasks, projects, sampleLots, vfItems, remindersList, companyLogo, setCompanyLogo } =
    useAppStore();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCompanyLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const openTasks = tasks.filter((t) => t.status !== 'Done').length;
  const openReminders = remindersList.filter((r) => !r.done).length;

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'tasks', label: 'Tasks Board', icon: <CheckSquare className="w-4 h-4" />, badge: openTasks },
    { id: 'gantt', label: 'Gantt Timeline', icon: <GanttChartSquare className="w-4 h-4" /> },
    { id: 'projects', label: 'Projects', icon: <FolderKanban className="w-4 h-4" />, badge: projects.length },
    { id: 'samples', label: 'Sample Lots', icon: <Package className="w-4 h-4" />, badge: sampleLots.length },
    { id: 'weekwh', label: 'Weekly Hours', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'verification', label: 'Verification', icon: <FlaskConical className="w-4 h-4" />, badge: vfItems.length },
    { id: 'persons', label: 'Team & Workload', icon: <Users className="w-4 h-4" /> },
    { id: 'statistics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'notes', label: 'Notes & Reminders', icon: <StickyNote className="w-4 h-4" />, badge: openReminders },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <aside
      className={`no-print shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 flex flex-col ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="h-14 px-4 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => logoInputRef.current?.click()}
          title="Click to upload / change company logo"
          className="shrink-0 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        >
          {companyLogo ? (
            <img src={companyLogo} alt="Company logo" className="w-8 h-8 object-contain bg-white rounded-lg border border-slate-200 dark:border-slate-700 p-0.5" />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center shadow-sm">
              TF
            </div>
          )}
        </button>
        <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
        {!collapsed && (
          <div className="min-w-0">
            <div className="font-semibold text-sm tracking-tight truncate">TaskFollowUp</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Engineering Board v2.1</div>
          </div>
        )}
      </div>

      <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full ${
                    active
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/25 dark:text-blue-200'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
