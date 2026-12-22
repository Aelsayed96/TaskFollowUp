export interface LocalBridgeHealth {
  ok: boolean;
  platform: string;
  nodeVersion: string;
  gitInstalled: boolean;
  gitVersion: string;
  cwd: string;
}

export interface LocalFolderFile {
  path: string;
  size: number;
  mtime: string;
}

export interface TrackedFileStatus {
  path: string;
  status: 'clean' | 'modified' | 'added' | 'untracked' | 'deleted' | 'missing';
  size: number;
  mtime: string;
}

export interface LocalGitCommit {
  hash: string;
  shortHash: string;
  date: string;
  author: string;
  subject: string;
  tags: string[];
}

export interface LocalGitStatusResponse {
  ok: boolean;
  msg?: string;
  folderPath: string;
  isRepo: boolean;
  branch: string;
  tags: string[];
  commits: LocalGitCommit[];
  fileStatuses: TrackedFileStatus[];
}

async function postJson<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(`/api/local/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as T & { ok?: boolean; msg?: string };
  if (!res.ok && data && typeof data === 'object' && !('ok' in data)) {
    throw new Error(`HTTP ${res.status}`);
  }
  return data;
}

export async function checkLocalBridge(): Promise<LocalBridgeHealth | null> {
  try {
    const res = await fetch('/api/local/health', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as LocalBridgeHealth;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function pickLocalFolder(): Promise<{ ok: boolean; folderPath?: string; msg?: string }> {
  return postJson('pick-folder', {});
}

export interface LocalDirEntry {
  name: string;
  path: string;
}

export async function listLocalDirs(dirPath = ''): Promise<{
  ok: boolean;
  currentPath?: string;
  parentPath?: string;
  homePath?: string;
  dirs?: LocalDirEntry[];
  msg?: string;
}> {
  return postJson('list-dirs', { dirPath });
}

export async function listFolderFiles(
  folderPath: string,
  options?: { maxDepth?: number; includeHidden?: boolean }
): Promise<{ ok: boolean; folderPath?: string; files?: LocalFolderFile[]; msg?: string }> {
  return postJson('list-files', {
    folderPath,
    maxDepth: options?.maxDepth ?? 4,
    includeHidden: options?.includeHidden ?? false,
  });
}

export async function getLocalGitStatus(
  folderPath: string,
  trackedFiles: string[]
): Promise<LocalGitStatusResponse> {
  return postJson('git-status', { folderPath, trackedFiles });
}

export async function initLocalGitRepo(
  folderPath: string,
  userName?: string,
  userEmail?: string
): Promise<{ ok: boolean; msg: string }> {
  return postJson('git-init', { folderPath, userName, userEmail });
}

export async function commitLocalGitVersion(params: {
  folderPath: string;
  trackedFiles: string[];
  version: string;
  message: string;
  createTag?: boolean;
  userName?: string;
  userEmail?: string;
}): Promise<{
  ok: boolean;
  msg: string;
  shortHash?: string;
  version?: string;
  status?: LocalGitStatusResponse;
}> {
  return postJson('git-commit', params);
}

export async function getCommitChangedFiles(
  folderPath: string,
  hash: string
): Promise<{ ok: boolean; files?: { status: string; path: string }[]; msg?: string }> {
  return postJson('git-commit-files', { folderPath, hash });
}

export async function restoreFilesFromVersion(
  folderPath: string,
  ref: string,
  files: string[]
): Promise<{ ok: boolean; msg: string }> {
  return postJson('git-restore', { folderPath, ref, files });
}

export async function openLocalFolder(folderPath: string): Promise<{ ok: boolean; msg: string }> {
  return postJson('open-folder', { folderPath });
}

export async function launchLocalProgram(params: {
  folderPath: string;
  programPath?: string;
  filePath?: string;
}): Promise<{ ok: boolean; msg: string }> {
  return postJson('open-program', params);
}

export type LocalFolderTool = 'powershell' | 'anaconda' | 'vscode';

export async function openFolderInTool(
  folderPath: string,
  tool: LocalFolderTool
): Promise<{ ok: boolean; msg: string }> {
  return postJson('open-tool', { folderPath, tool });
}

export function suggestNextVersion(current?: string): string {
  const v = (current || '').trim();
  if (!v) return 'v1.0';
  const match = v.match(/^(.*?)(\d+)(\D*)$/);
  if (!match) return `${v}.1`;
  const [, prefix, num, suffix] = match;
  return `${prefix}${Number(num) + 1}${suffix}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
