import React, { useState } from 'react';
import { AppProvider, useAppStore } from './store/useAppStore';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { TaskModal } from './components/TaskModal';
import { TaskDetailPanel } from './components/TaskDetailPanel';
import { ProjectModal } from './components/ProjectModal';
import { ProjectGitDrawer } from './components/ProjectGitDrawer';
import { SampleLotModal } from './components/SampleLotModal';
import { VerificationModal } from './components/VerificationModal';
import { TasksView } from './views/TasksView';
import { GanttView } from './views/GanttView';
import { ProjectsView } from './views/ProjectsView';
import { SamplesView } from './views/SamplesView';
import { WeeklyHoursView } from './views/WeeklyHoursView';
import { VerificationView } from './views/VerificationView';
import { PersonsView } from './views/PersonsView';
import { StatisticsView } from './views/StatisticsView';
import { NotesView } from './views/NotesView';
import { SettingsView } from './views/SettingsView';
import type { ProjectItem, SampleLotItem, VerificationItem } from './types';

const Shell: React.FC = () => {
  const { activeTab, toasts } = useAppStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [ghOpen, setGhOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [panelTaskId, setPanelTaskId] = useState<number | null>(null);
  const [projModal, setProjModal] = useState<{ open: boolean; item: ProjectItem | null }>({ open: false, item: null });
  const [gitProjectId, setGitProjectId] = useState<number | null>(null);
  const [lotModal, setLotModal] = useState<{ open: boolean; item: SampleLotItem | null }>({ open: false, item: null });
  const [vfModal, setVfModal] = useState<{ open: boolean; item: VerificationItem | null }>({ open: false, item: null });

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar collapsed={sidebarCollapsed} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          onNewTask={() => setNewTaskOpen(true)}
          onOpenGitHub={() => setGhOpen(true)}
          onOpenNotifications={() => setNotifOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {activeTab === 'tasks' && <TasksView onEditTask={(t) => setPanelTaskId(t.id)} />}
          {activeTab === 'gantt' && <GanttView onEditTask={(t) => setPanelTaskId(t.id)} />}
          {activeTab === 'projects' && (
            <ProjectsView
              onNewProject={() => setProjModal({ open: true, item: null })}
              onEditProject={(p) => setProjModal({ open: true, item: p })}
              onOpenGit={(p) => setGitProjectId(p.id)}
            />
          )}
          {activeTab === 'samples' && (
            <SamplesView
              onNewLot={() => setLotModal({ open: true, item: null })}
              onEditLot={(s) => setLotModal({ open: true, item: s })}
            />
          )}
          {activeTab === 'weekwh' && <WeeklyHoursView onEditTask={(t) => setPanelTaskId(t.id)} />}
          {activeTab === 'verification' && (
            <VerificationView
              onNewVf={() => setVfModal({ open: true, item: null })}
              onEditVf={(v) => setVfModal({ open: true, item: v })}
            />
          )}
          {activeTab === 'persons' && <PersonsView onEditTask={(t) => setPanelTaskId(t.id)} />}
          {activeTab === 'statistics' && <StatisticsView />}
          {activeTab === 'notes' && <NotesView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Modals & Slide-out Drawers */}
      <TaskModal open={newTaskOpen} initial={null} onClose={() => setNewTaskOpen(false)} />
      <TaskDetailPanel taskId={panelTaskId} onClose={() => setPanelTaskId(null)} />
      <ProjectModal open={projModal.open} initial={projModal.item} onClose={() => setProjModal({ open: false, item: null })} />
      <ProjectGitDrawer projectId={gitProjectId} onClose={() => setGitProjectId(null)} />
      <SampleLotModal open={lotModal.open} initial={lotModal.item} onClose={() => setLotModal({ open: false, item: null })} />
      <VerificationModal open={vfModal.open} initial={vfModal.item} onClose={() => setVfModal({ open: false, item: null })} />
      <GitHubSyncModal open={ghOpen} onClose={() => setGhOpen(false)} />
      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />

      {/* Toasts */}
      <div className="no-print fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium text-white ${
              t.tone === 'ok' ? 'bg-emerald-600' : t.tone === 'err' ? 'bg-red-600' : 'bg-slate-800'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <Shell />
  </AppProvider>
);

export default App;
