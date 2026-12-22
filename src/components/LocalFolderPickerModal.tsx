import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUp, Folder, FolderOpen, HardDrive, Home, Monitor, X } from 'lucide-react';
import { listLocalDirs, pickLocalFolder, type LocalDirEntry } from '../utils/localGitApi';

interface Props {
  open: boolean;
  initialPath?: string;
  onSelect: (folderPath: string) => void;
  onClose: () => void;
}

export const LocalFolderPickerModal: React.FC<Props> = ({ open, initialPath, onSelect, onClose }) => {
  const [currentPath, setCurrentPath] = useState('');
  const [parentPath, setParentPath] = useState('');
  const [homePath, setHomePath] = useState('');
  const [dirs, setDirs] = useState<LocalDirEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [manualInput, setManualInput] = useState('');

  const loadDir = useCallback(async (targetPath: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await listLocalDirs(targetPath);
      if (res.ok) {
        setCurrentPath(res.currentPath || '');
        setParentPath(res.parentPath || '');
        setHomePath(res.homePath || '');
        setDirs(res.dirs || []);
        setManualInput(res.currentPath || '');
      } else {
        setError(res.msg || 'Could not read folder.');
      }
    } catch (err) {
      setError(`Local server unreachable (${String(err)}). Make sure Start-TaskFollowUp.bat is running.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadDir((initialPath || '').trim()).catch(() => {});
  }, [open, initialPath, loadDir]);

  if (!open) return null;

  const handleNativeDialog = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await pickLocalFolder();
      if (res.ok && res.folderPath) {
        onSelect(res.folderPath);
        onClose();
      } else if (res.msg) {
        setError(res.msg);
      }
    } catch (err) {
      setError(`Windows dialog failed: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <FolderOpen className="w-4 h-4 text-amber-500" />
            Browse Local Folder
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNativeDialog}
              disabled={loading}
              title="Open native Windows folder dialog"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium"
            >
              <Monitor className="w-3.5 h-3.5 text-blue-600" /> Windows Dialog
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => loadDir('')}
            title="Show all drives"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <HardDrive className="w-3.5 h-3.5" />
          </button>
          {homePath && (
            <button
              type="button"
              onClick={() => loadDir(homePath)}
              title="Go to Home folder"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={!currentPath}
            onClick={() => loadDir(parentPath)}
            title="Go up one folder"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <input
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                loadDir(manualInput.trim());
              }
            }}
            placeholder="Drives (or type path like D:\Engineering and press Enter)"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => loadDir(manualInput.trim())}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 font-medium"
          >
            Go
          </button>
        </div>

        {error && (
          <div className="px-4 py-2 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs border-b border-red-200 dark:border-red-900/50">
            {error}
          </div>
        )}

        {/* Directory List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 min-h-[240px]">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading folders...</div>
          ) : dirs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No subfolders inside this directory. Click <strong>Select This Folder</strong> below to use it.
            </div>
          ) : (
            dirs.map((d) => (
              <button
                key={d.path}
                type="button"
                onClick={() => loadDir(d.path)}
                className="w-full px-4 py-2.5 flex items-center gap-2.5 text-left text-xs hover:bg-blue-50/70 dark:hover:bg-slate-800/70 transition-colors"
              >
                {currentPath ? (
                  <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                ) : (
                  <HardDrive className="w-4 h-4 text-blue-500 shrink-0" />
                )}
                <span className="font-mono truncate flex-1">{d.name}</span>
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] text-slate-500 truncate" title={currentPath || 'Select a drive/folder'}>
            {currentPath || 'Select a drive or folder'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!currentPath}
              onClick={() => {
                if (!currentPath) return;
                onSelect(currentPath);
                onClose();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-medium"
            >
              Select This Folder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
