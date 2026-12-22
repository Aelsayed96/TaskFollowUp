import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  FileCode2,
  FolderOpen,
  GitBranch,
  GitCommitHorizontal,
  History,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Square,
  Tag,
  Terminal,
  TerminalSquare,
  Trash2,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import {
  checkLocalBridge,
  commitLocalGitVersion,
  formatBytes,
  getCommitChangedFiles,
  getLocalGitStatus,
  initLocalGitRepo,
  launchLocalProgram,
  listFolderFiles,
  openFolderInTool,
  openLocalFolder,
  restoreFilesFromVersion,
  suggestNextVersion,
  type LocalBridgeHealth,
  type LocalFolderFile,
  type LocalFolderTool,
  type LocalGitStatusResponse,
} from '../utils/localGitApi';
import { LocalFolderPickerModal } from './LocalFolderPickerModal';

interface Props {
  projectId: number | null;
  onClose: () => void;
}

const STATUS_BADGE: Record<string, string> = {
  modified: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  added: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  untracked: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
  clean: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  deleted: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
  missing: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
};

export const ProjectGitDrawer: React.FC<Props> = ({ projectId, onClose }) => {
  const { projects, upsertProject, appSettings, notify } = useAppStore();
  const project: ProjectItem | undefined = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId]
  );

  const [tab, setTab] = useState<'files' | 'history'>('files');
  const [bridge, setBridge] = useState<LocalBridgeHealth | null>(null);
  const [checkingBridge, setCheckingBridge] = useState(false);

  const [folderPath, setFolderPath] = useState('');
  const [programName, setProgramName] = useState('');
  const [programPath, setProgramPath] = useState('');
  const [trackedFiles, setTrackedFiles] = useState<string[]>([]);
  const [manualFile, setManualFile] = useState('');

  const [folderFiles, setFolderFiles] = useState<LocalFolderFile[]>([]);
  const [fileFilter, setFileFilter] = useState('');
  const [showAllFiles, setShowAllFiles] = useState(true);
  const [scanning, setScanning] = useState(false);

  const [gitStatus, setGitStatus] = useState<LocalGitStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [versionInput, setVersionInput] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const [createTag, setCreateTag] = useState(true);
  const [committing, setCommitting] = useState(false);

  const [expandedHash, setExpandedHash] = useState<string | null>(null);
  const [commitFilesMap, setCommitFilesMap] = useState<Record<string, { status: string; path: string }[]>>({});
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);

  const programs = appSettings.programs || [];

  const resolvedProgramPath = useMemo(() => {
    if (programPath.trim()) return programPath.trim();
    const preset = programs.find((p) => p.name.toLowerCase() === programName.trim().toLowerCase());
    return preset?.executablePath?.trim() || '';
  }, [programPath, programName, programs]);

  useEffect(() => {
    if (!project) return;
    setFolderPath(project.folderPath || '');
    setProgramName(project.programName || '');
    setProgramPath(project.programPath || '');
    setTrackedFiles(project.trackedFiles || []);
    setVersionInput(suggestNextVersion(project.currentVersion));
    setCommitMsg('');
    setFolderFiles([]);
    setGitStatus(null);
    setExpandedHash(null);
    setTab('files');
  }, [project?.id]);

  const refreshBridgeAndStatus = useCallback(
    async (targetFolder?: string, targetFiles?: string[]) => {
      setCheckingBridge(true);
      const health = await checkLocalBridge();
      setBridge(health);
      setCheckingBridge(false);

      const fp = (targetFolder ?? folderPath).trim();
      const tf = targetFiles ?? trackedFiles;
      if (!health || !fp) {
        setGitStatus(null);
        return;
      }

      setLoadingStatus(true);
      try {
        const st = await getLocalGitStatus(fp, tf);
        if (st.ok) {
          setGitStatus(st);
        } else {
          setGitStatus(null);
        }
      } catch {
        setGitStatus(null);
      } finally {
        setLoadingStatus(false);
      }
    },
    [folderPath, trackedFiles]
  );

  useEffect(() => {
    if (!project) return;
    refreshBridgeAndStatus(project.folderPath || '', project.trackedFiles || []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  const statusByPath = useMemo(() => {
    const m = new Map<string, string>();
    for (const fs of gitStatus?.fileStatuses || []) {
      m.set(fs.path, fs.status);
    }
    return m;
  }, [gitStatus]);

  const displayedFiles = useMemo(() => {
    const q = fileFilter.trim().toLowerCase();
    const map = new Map<string, LocalFolderFile>();
    for (const f of folderFiles) map.set(f.path, f);
    for (const t of trackedFiles) {
      if (!map.has(t)) map.set(t, { path: t, size: 0, mtime: '' });
    }
    let list = Array.from(map.values());
    if (!showAllFiles) {
      list = list.filter((f) => trackedFiles.includes(f.path));
    }
    if (q) {
      list = list.filter((f) => f.path.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      const aT = trackedFiles.includes(a.path) ? 0 : 1;
      const bT = trackedFiles.includes(b.path) ? 0 : 1;
      if (aT !== bT) return aT - bT;
      return a.path.localeCompare(b.path);
    });
    return list;
  }, [folderFiles, trackedFiles, fileFilter, showAllFiles]);

  if (!project) return null;

  const saveConfigToProject = (
    overrides?: Partial<Pick<ProjectItem, 'folderPath' | 'programName' | 'programPath' | 'trackedFiles' | 'currentVersion' | 'versionHistory'>>
  ) => {
    upsertProject({
      ...project,
      folderPath: (overrides?.folderPath ?? folderPath).trim(),
      programName: (overrides?.programName ?? programName).trim(),
      programPath: (overrides?.programPath ?? programPath).trim(),
      trackedFiles: overrides?.trackedFiles ?? trackedFiles,
      currentVersion: overrides?.currentVersion ?? project.currentVersion,
      versionHistory: overrides?.versionHistory ?? project.versionHistory,
    });
  };

  const handlePickFolder = () => {
    if (!bridge) {
      notify('Local server not running. Start TaskFollowUp via Start-TaskFollowUp.bat to browse folders.', 'err');
      return;
    }
    setFolderPickerOpen(true);
  };

  const handleFolderSelected = async (selectedPath: string) => {
    setFolderPath(selectedPath);
    saveConfigToProject({ folderPath: selectedPath });
    await handleScanFiles(selectedPath);
    await refreshBridgeAndStatus(selectedPath, trackedFiles);
  };

  const handleScanFiles = async (overrideFolder?: string) => {
    const fp = (overrideFolder ?? folderPath).trim();
    if (!fp) {
      notify('Enter a project folder path first.', 'err');
      return;
    }
    if (!bridge) {
      notify('Start the local offline server (Start-TaskFollowUp.bat) to scan folders.', 'err');
      return;
    }
    setScanning(true);
    try {
      const res = await listFolderFiles(fp);
      if (res.ok && res.files) {
        setFolderFiles(res.files);
        setShowAllFiles(true);
        notify(`Found ${res.files.length} files in folder`, 'ok');
      } else {
        notify(res.msg || 'Failed to scan folder', 'err');
      }
    } catch (err) {
      notify(`Scan failed: ${String(err)}`, 'err');
    } finally {
      setScanning(false);
    }
  };

  const toggleTrackedFile = (relPath: string) => {
    const exists = trackedFiles.includes(relPath);
    const next = exists ? trackedFiles.filter((f) => f !== relPath) : [...trackedFiles, relPath];
    setTrackedFiles(next);
    saveConfigToProject({ trackedFiles: next });
  };

  const addManualFile = () => {
    const clean = manualFile.replace(/\\/g, '/').replace(/^\/+/, '').trim();
    if (!clean) return;
    if (!trackedFiles.includes(clean)) {
      const next = [...trackedFiles, clean];
      setTrackedFiles(next);
      saveConfigToProject({ trackedFiles: next });
    }
    setManualFile('');
  };

  const handleInitGit = async () => {
    if (!folderPath.trim()) {
      notify('Assign a project folder path first.', 'err');
      return;
    }
    try {
      const res = await initLocalGitRepo(folderPath.trim(), project.pic || undefined);
      if (res.ok) {
        notify(res.msg, 'ok');
        await refreshBridgeAndStatus(folderPath.trim(), trackedFiles);
      } else {
        notify(res.msg || 'git init failed', 'err');
      }
    } catch (err) {
      notify(`git init error: ${String(err)}`, 'err');
    }
  };

  const handleOpenFolder = async () => {
    if (!folderPath.trim()) return;
    try {
      const res = await openLocalFolder(folderPath.trim());
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch (err) {
      notify(`Open folder failed: ${String(err)}`, 'err');
    }
  };

  const handleLaunchProgram = async (filePath?: string) => {
    if (!folderPath.trim()) {
      notify('Assign a project folder path first.', 'err');
      return;
    }
    try {
      const res = await launchLocalProgram({
        folderPath: folderPath.trim(),
        programPath: resolvedProgramPath || undefined,
        filePath,
      });
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch (err) {
      notify(`Launch failed: ${String(err)}`, 'err');
    }
  };

  const handleOpenTool = async (tool: LocalFolderTool) => {
    if (!folderPath.trim()) {
      notify('Assign a project folder path first.', 'err');
      return;
    }
    try {
      const res = await openFolderInTool(folderPath.trim(), tool);
      notify(res.msg, res.ok ? 'ok' : 'err');
    } catch (err) {
      notify(`Failed to open ${tool}: ${String(err)}`, 'err');
    }
  };

  const handleCommitVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bridge) {
      notify('Local Git server is not running. Launch via Start-TaskFollowUp.bat.', 'err');
      return;
    }
    if (!folderPath.trim()) {
      notify('Assign a project folder path first.', 'err');
      return;
    }
    if (!trackedFiles.length) {
      notify('Specify at least one file to commit in this version.', 'err');
      return;
    }
    const ver = versionInput.trim();
    const msg = commitMsg.trim();
    if (!ver && !msg) {
      notify('Enter a version label (e.g. v1.0) or change note.', 'err');
      return;
    }

    setCommitting(true);
    try {
      const res = await commitLocalGitVersion({
        folderPath: folderPath.trim(),
        trackedFiles,
        version: ver,
        message: msg,
        createTag,
        userName: project.pic || undefined,
      });
      if (!res.ok) {
        notify(res.msg || 'Commit failed', 'err');
        return;
      }

      const newVersion = ver || res.shortHash || project.currentVersion || 'v1.0';
      const nextHistory = [
        {
          version: newVersion,
          date: new Date().toISOString(),
          message: msg || 'Version update',
          hash: res.shortHash,
          files: [...trackedFiles],
        },
        ...(project.versionHistory || []),
      ].slice(0, 50);

      saveConfigToProject({
        folderPath: folderPath.trim(),
        programName: programName.trim(),
        programPath: programPath.trim(),
        trackedFiles,
        currentVersion: newVersion,
        versionHistory: nextHistory,
      });

      if (res.status) setGitStatus(res.status);
      setVersionInput(suggestNextVersion(newVersion));
      setCommitMsg('');
      notify(res.msg, 'ok');
    } catch (err) {
      notify(`Version commit failed: ${String(err)}`, 'err');
    } finally {
      setCommitting(false);
    }
  };

  const handleToggleCommitExpand = async (hash: string) => {
    if (expandedHash === hash) {
      setExpandedHash(null);
      return;
    }
    setExpandedHash(hash);
    if (!commitFilesMap[hash] && bridge && folderPath.trim()) {
      try {
        const res = await getCommitChangedFiles(folderPath.trim(), hash);
        if (res.ok && res.files) {
          setCommitFilesMap((prev) => ({ ...prev, [hash]: res.files! }));
        }
      } catch {
        // ignore
      }
    }
  };

  const handleRestoreFiles = async (ref: string, files: string[]) => {
    if (!bridge || !folderPath.trim() || !files.length) return;
    if (!window.confirm(`Restore ${files.length} file(s) from ${ref}? Uncommitted changes to those files will be overwritten.`)) {
      return;
    }
    try {
      const res = await restoreFilesFromVersion(folderPath.trim(), ref, files);
      notify(res.msg, res.ok ? 'ok' : 'err');
      if (res.ok) await refreshBridgeAndStatus(folderPath.trim(), trackedFiles);
    } catch (err) {
      notify(`Restore failed: ${String(err)}`, 'err');
    }
  };

  const changedTrackedCount = (gitStatus?.fileStatuses || []).filter(
    (f) => f.status !== 'clean'
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <GitBranch className="w-4 h-4 text-blue-600 shrink-0" />
              <h3 className="font-semibold text-base truncate">{project.name}</h3>
              {project.currentVersion && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {project.currentVersion}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px]">
              {checkingBridge ? (
                <span className="text-slate-400">Checking local Git bridge...</span>
              ) : bridge ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Local Offline Server Connected · {bridge.gitInstalled ? bridge.gitVersion : 'Git NOT installed'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Static Browser Mode — run <code className="font-mono">Start-TaskFollowUp.bat</code> for local Git &amp; folder actions
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Folder & Program Bar */}
        <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-8">
              <label className="text-[11px] font-medium text-slate-500 block mb-1">Local Project Folder</label>
              <div className="flex gap-1.5">
                <input
                  value={folderPath}
                  onChange={(e) => setFolderPath(e.target.value)}
                  onBlur={() => saveConfigToProject()}
                  placeholder="e.g. D:\Engineering\BLDC_StandFan"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handlePickFolder}
                  title="Browse local folder (Windows)"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 font-medium shrink-0"
                >
                  Browse
                </button>
              </div>
            </div>
            <div className="sm:col-span-4">
              <label className="text-[11px] font-medium text-slate-500 block mb-1">Assigned Program</label>
              <input
                list="project-program-presets"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                onBlur={() => saveConfigToProject()}
                placeholder="ANSYS / SolidWorks..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <datalist id="project-program-presets">
                {programs.map((p) => (
                  <option key={p.name} value={p.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={!bridge || !folderPath.trim()}
              onClick={handleOpenFolder}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-600" /> Open Folder
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim()}
              onClick={() => handleLaunchProgram()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <Play className="w-3.5 h-3.5 text-emerald-600" /> Launch {programName || 'Program'}
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim()}
              onClick={() => handleOpenTool('powershell')}
              title="Open PowerShell at this folder"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <Terminal className="w-3.5 h-3.5 text-sky-600" /> PowerShell
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim()}
              onClick={() => handleOpenTool('anaconda')}
              title="Open Anaconda Prompt at this folder"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <TerminalSquare className="w-3.5 h-3.5 text-green-600" /> Anaconda
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim()}
              onClick={() => handleOpenTool('vscode')}
              title="Open VS Code at this folder"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <Code2 className="w-3.5 h-3.5 text-blue-600" /> VS Code
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim() || scanning}
              onClick={() => handleScanFiles()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <Search className="w-3.5 h-3.5 text-blue-600" /> {scanning ? 'Scanning...' : 'Scan Files'}
            </button>
            <button
              type="button"
              disabled={!bridge || !folderPath.trim() || loadingStatus}
              onClick={() => refreshBridgeAndStatus()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} /> Git Status
            </button>
            <button
              type="button"
              onClick={() => {
                saveConfigToProject();
                notify('Saved project folder & program settings', 'ok');
              }}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Paths
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab('files')}
              className={`pb-2.5 border-b-2 inline-flex items-center gap-1.5 ${
                tab === 'files'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" /> Specified Files &amp; Commit ({trackedFiles.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`pb-2.5 border-b-2 inline-flex items-center gap-1.5 ${
                tab === 'history'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Version History ({gitStatus?.commits.length ?? project.versionHistory?.length ?? 0})
            </button>
          </div>
          {gitStatus?.isRepo && (
            <span className="text-[11px] font-mono text-slate-500 pb-2">
              branch: <strong className="text-slate-700 dark:text-slate-300">{gitStatus.branch}</strong>
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'files' && (
            <>
              {/* Git Repo Init Banner */}
              {bridge && folderPath.trim() && gitStatus && !gitStatus.isRepo && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-blue-900 dark:text-blue-200">Git not initialized in this folder yet</div>
                    <div className="text-blue-700/80 dark:text-blue-300/80">
                      Click Initialize to create a local <code className="font-mono">.git</code> repository (no internet needed).
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleInitGit}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium shrink-0"
                  >
                    Init Local Git
                  </button>
                </div>
              )}

              {/* Commit New Version Form */}
              <form
                onSubmit={handleCommitVersion}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-xs flex items-center gap-1.5">
                    <GitCommitHorizontal className="w-4 h-4 text-blue-600" />
                    Update Project Version (Commits ONLY Specified Files)
                  </div>
                  {changedTrackedCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      {changedTrackedCount} file{changedTrackedCount > 1 ? 's' : ''} changed
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                  <div className="sm:col-span-4">
                    <label className="text-[11px] text-slate-500 block mb-1">Version Tag</label>
                    <input
                      value={versionInput}
                      onChange={(e) => setVersionInput(e.target.value)}
                      placeholder="v1.0"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-8">
                    <label className="text-[11px] text-slate-500 block mb-1">Change Summary / Commit Note</label>
                    <input
                      value={commitMsg}
                      onChange={(e) => setCommitMsg(e.target.value)}
                      placeholder="e.g. Updated rotor lamination & thermal spec sheet"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createTag}
                      onChange={(e) => setCreateTag(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <Tag className="w-3.5 h-3.5 text-slate-400" /> Create local Git tag (<code className="font-mono">{versionInput || 'v1.0'}</code>)
                  </label>
                  <button
                    type="submit"
                    disabled={committing || !bridge || !trackedFiles.length || !folderPath.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium"
                  >
                    <GitCommitHorizontal className="w-3.5 h-3.5" />
                    {committing ? 'Committing...' : `Commit ${trackedFiles.length} Specified File${trackedFiles.length === 1 ? '' : 's'}`}
                  </button>
                </div>
              </form>

              {/* File Specification List */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Specify Files to Version ({trackedFiles.length} selected)
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowAllFiles((v) => !v)}
                      className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {showAllFiles ? 'Show Selected Only' : 'Show All Scanned'}
                    </button>
                    {trackedFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setTrackedFiles([]);
                          saveConfigToProject({ trackedFiles: [] });
                        }}
                        className="px-2 py-1 rounded-md border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {/* Search + Manual Add */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input
                    value={fileFilter}
                    onChange={(e) => setFileFilter(e.target.value)}
                    placeholder="Filter files..."
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <div className="flex gap-1.5">
                    <input
                      value={manualFile}
                      onChange={(e) => setManualFile(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addManualFile())}
                      placeholder="Add relative path (e.g. docs/spec.xlsx)"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={addManualFile}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 shrink-0"
                      title="Add file path"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* File Table */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {displayedFiles.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {folderPath.trim()
                        ? 'Click "Scan Files" above to browse files in this folder, or add relative file paths manually.'
                        : 'Assign a local Project Folder above to scan and specify files.'}
                    </div>
                  ) : (
                    displayedFiles.map((file) => {
                      const isChecked = trackedFiles.includes(file.path);
                      const st = statusByPath.get(file.path);
                      return (
                        <div
                          key={file.path}
                          className={`px-3 py-2 flex items-center gap-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            isChecked ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleTrackedFile(file.path)}
                            className="text-blue-600 dark:text-blue-400 shrink-0"
                          >
                            {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                          </button>
                          <span className="font-mono text-[11px] truncate flex-1" title={file.path}>
                            {file.path}
                          </span>
                          {file.size > 0 && (
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {formatBytes(file.size)}
                            </span>
                          )}
                          {st && (
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${STATUS_BADGE[st] || STATUS_BADGE.clean}`}>
                              {st}
                            </span>
                          )}
                          {bridge && folderPath.trim() && (
                            <button
                              type="button"
                              onClick={() => handleLaunchProgram(file.path)}
                              title={`Open ${file.path} with ${programName || 'default program'}`}
                              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-emerald-600 shrink-0"
                            >
                              <Play className="w-3 h-3" />
                            </button>
                          )}
                          {isChecked && (
                            <button
                              type="button"
                              onClick={() => toggleTrackedFile(file.path)}
                              title="Remove from specified files"
                              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/50 text-slate-400 hover:text-red-600 shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'history' && (
            <div className="space-y-2.5">
              {gitStatus?.isRepo && gitStatus.commits.length > 0 ? (
                gitStatus.commits.map((c) => {
                  const expanded = expandedHash === c.hash;
                  const changedFiles = commitFilesMap[c.hash] || [];
                  return (
                    <div
                      key={c.hash}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleCommitExpand(c.hash)}
                        className="w-full px-3.5 py-2.5 flex items-start gap-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        {expanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {c.shortHash}
                            </span>
                            {c.tags.map((t) => (
                              <span
                                key={t}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                              >
                                <Tag className="w-2.5 h-2.5" /> {t}
                              </span>
                            ))}
                            <span className="text-xs font-medium truncate">{c.subject}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {c.author} · {new Date(c.date).toLocaleString()}
                          </div>
                        </div>
                      </button>

                      {expanded && (
                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-slate-500">
                              Files in this version ({changedFiles.length})
                            </span>
                            {changedFiles.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRestoreFiles(
                                    c.hash,
                                    changedFiles.map((f) => f.path)
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-[11px] font-medium"
                              >
                                <RotateCcw className="w-3 h-3" /> Restore These Files
                              </button>
                            )}
                          </div>
                          <div className="space-y-1">
                            {changedFiles.map((f) => (
                              <div key={f.path} className="flex items-center gap-2 font-mono text-[11px]">
                                <span className="w-4 text-center font-bold text-blue-600">{f.status}</span>
                                <span className="truncate">{f.path}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (project.versionHistory || []).length > 0 ? (
                (project.versionHistory || []).map((v, i) => (
                  <div
                    key={`${v.version}-${i}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full font-mono text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                        {v.version}
                      </span>
                      {v.hash && <span className="font-mono text-[11px] text-slate-400">{v.hash}</span>}
                      <span className="font-medium">{v.message}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(v.date).toLocaleString()} · {v.files.length} file(s)
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500 space-y-2">
                  <Terminal className="w-6 h-6 mx-auto text-slate-400" />
                  <div>No local Git versions recorded yet for this project.</div>
                  <div>Select your files in the first tab and click Commit to create v1.0.</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            {resolvedProgramPath ? `Exe: ${resolvedProgramPath}` : programName ? `Program: ${programName} (OS default)` : 'No program assigned'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>

      <LocalFolderPickerModal
        open={folderPickerOpen}
        initialPath={folderPath}
        onSelect={handleFolderSelected}
        onClose={() => setFolderPickerOpen(false)}
      />
    </div>
  );
};
