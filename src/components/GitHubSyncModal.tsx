import React, { useState } from 'react';
import { CloudDownload, CloudUpload, CheckCircle2, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { testGitHubConnection } from '../utils/githubSync';
import type { GitHubConfig } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const GitHubSyncModal: React.FC<Props> = ({ open, onClose }) => {
  const { ghConfig, updateGhConfig, syncPushGitHub, syncPullGitHub, syncing } = useAppStore();
  const [form, setForm] = useState<GitHubConfig>(ghConfig);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!open) return null;

  const handleTest = async () => {
    setTestMsg(null);
    const res = await testGitHubConnection(form);
    setTestMsg(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold">GitHub Sync (100% backup.json compatible)</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">GitHub Username</span>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Repository Name</span>
              <input
                type="text"
                value={form.repo}
                onChange={(e) => setForm({ ...form, repo: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">File Path</span>
              <input
                type="text"
                value={form.filepath}
                onChange={(e) => setForm({ ...form, filepath: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Branch</span>
              <input
                type="text"
                value={form.branch || 'main'}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Personal Access Token (repo contents scope)</span>
            <input
              type="password"
              value={form.token}
              onChange={(e) => setForm({ ...form, token: e.target.value })}
              placeholder="ghp_..."
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
            />
          </label>

          {testMsg && (
            <div
              className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                testMsg.ok
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{testMsg.msg}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <button
            onClick={handleTest}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Test Connection
          </button>
          <button
            onClick={() => updateGhConfig(form)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 text-xs font-medium"
          >
            Save Settings
          </button>
          <div className="ml-auto flex gap-2">
            <button
              disabled={syncing}
              onClick={() => {
                updateGhConfig(form);
                void syncPullGitHub();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 dark:border-blue-800 dark:text-blue-300 text-xs font-medium hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-50"
            >
              <CloudDownload className="w-3.5 h-3.5" /> Pull
            </button>
            <button
              disabled={syncing}
              onClick={() => {
                updateGhConfig(form);
                void syncPushGitHub();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" /> Push
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
