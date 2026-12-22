import React from 'react';
import { Calendar, Code2, Cpu, FileCode2, FolderOpen, GitBranch, Play, Plus, Target, Terminal, TerminalSquare, User } from 'lucide-react';
import type { ProjectItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { formatShortDate } from '../utils/dateUtils';
import { launchLocalProgram, openFolderInTool, openLocalFolder, type LocalFolderTool } from '../utils/localGitApi';

interface Props {
  onNewProject: () => void;
  onEditProject: (p: ProjectItem) => void;
  onOpenGit: (p: ProjectItem) => void;
}

export const ProjectsView: React.FC<Props> = ({ onNewProject, onEditProject, onOpenGit }) => {
  const { projects, tasks, globalSearch, appSettings, notify } = useAppStore();
  const q = globalSearch.trim().toLowerCase();

  const filtered = projects.filter(
    (p) =>
      !q ||
      `${p.name} ${p.pic || ''} ${p.platform || ''} ${p.objectives || ''} ${p.programName || ''} ${p.folderPath || ''}`
        .toLowerCase()
        .includes(q)
  );

  const resolveExe = (p: ProjectItem) => {
    if (p.programPath?.trim()) return p.programPath.trim();
    const match = (appSettings.programs || []).find(
      (pr) => pr.name.toLowerCase() === (p.programName || '').trim().toLowerCase()
    );
    return match?.executablePath?.trim() || undefined;
  };

  const handleOpenFolder = async (e: React.MouseEvent, p: ProjectItem) => {
    e.stopPropagation();
    if (!p.folderPath) return;
    try {
      const res = await openLocalFolder(p.folderPath);
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch {
      notify('Run Start-TaskFollowUp.bat to open local folders directly.', 'err');
    }
  };

  const handleLaunchProgram = async (e: React.MouseEvent, p: ProjectItem) => {
    e.stopPropagation();
    if (!p.folderPath) return;
    try {
      const res = await launchLocalProgram({
        folderPath: p.folderPath,
        programPath: resolveExe(p),
      });
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch {
      notify('Run Start-TaskFollowUp.bat to launch local programs directly.', 'err');
    }
  };

  const handleOpenTool = async (e: React.MouseEvent, p: ProjectItem, tool: LocalFolderTool) => {
    e.stopPropagation();
    if (!p.folderPath) return;
    try {
      const res = await openFolderInTool(p.folderPath, tool);
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch {
      notify(`Run Start-TaskFollowUp.bat to open ${tool} directly.`, 'err');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Engineering Projects ({filtered.length})</h2>
          <p className="text-xs text-slate-500">
            Track objectives, KPIs, 3DEXP references, local folders, assigned programs, and offline Git versions.
          </p>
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
          const fileCount = p.trackedFiles?.length || 0;

          return (
            <div
              key={p.id}
              onClick={() => onEditProject(p)}
              className="cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all flex flex-col"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-semibold text-base leading-snug truncate">{p.name}</h3>
                    {p.currentVersion && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 shrink-0">
                        {p.currentVersion}
                      </span>
                    )}
                  </div>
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

              {/* Local Folder / Program / Files Summary */}
              {(p.programName || p.folderPath || fileCount > 0) && (
                <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 px-2.5 py-2 space-y-1 text-[11px]">
                  {p.programName && (
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                      <Cpu className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span className="truncate">{p.programName}</span>
                    </div>
                  )}
                  {p.folderPath && (
                    <div className="flex items-center gap-1.5 text-slate-500 font-mono truncate" title={p.folderPath}>
                      <FolderOpen className="w-3 h-3 text-amber-500 shrink-0" />
                      <span className="truncate">{p.folderPath}</span>
                    </div>
                  )}
                  {fileCount > 0 && (
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <FileCode2 className="w-3 h-3 text-blue-500 shrink-0" />
                      <span>{fileCount} specified file{fileCount === 1 ? '' : 's'} tracked</span>
                    </div>
                  )}
                </div>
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

              {/* Action Strip */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5 no-print">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenGit(p);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-300 text-[11px] font-medium"
                >
                  <GitBranch className="w-3.5 h-3.5" /> Git &amp; Files
                </button>
                {p.folderPath && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => handleOpenFolder(e, p)}
                      title="Open project folder"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-amber-600" /> Folder
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleLaunchProgram(e, p)}
                      title={`Launch ${p.programName || 'program'}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <Play className="w-3.5 h-3.5 text-emerald-600" /> Run
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenTool(e, p, 'powershell')}
                      title="Open PowerShell in project folder"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <Terminal className="w-3.5 h-3.5 text-sky-600" /> PS
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenTool(e, p, 'anaconda')}
                      title="Open Anaconda Prompt in project folder"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <TerminalSquare className="w-3.5 h-3.5 text-green-600" /> Conda
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenTool(e, p, 'vscode')}
                      title="Open VS Code in project folder"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <Code2 className="w-3.5 h-3.5 text-blue-600" /> VS Code
                    </button>
                  </>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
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
