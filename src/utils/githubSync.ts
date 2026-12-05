import type { BackupPayload, GitHubConfig } from '../types';

const GH_CFG_KEY = 'github-config';

export function loadGitHubConfig(): GitHubConfig {
  try {
    const raw = localStorage.getItem(GH_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GitHubConfig>;
      return {
        username: parsed.username || '',
        repo: parsed.repo || '',
        token: parsed.token || '',
        branch: parsed.branch || 'main',
        filepath: parsed.filepath || 'backup.json',
        autoSync: Boolean(parsed.autoSync),
      };
    }
  } catch {
    // ignore corrupt config
  }
  return {
    username: 'Aelsayed96',
    repo: 'TaskFollowUp',
    token: '',
    branch: 'main',
    filepath: 'backup.json',
    autoSync: false,
  };
}

export function saveGitHubConfig(cfg: GitHubConfig): void {
  localStorage.setItem(GH_CFG_KEY, JSON.stringify(cfg));
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function fromBase64Utf8(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function testGitHubConnection(cfg: GitHubConfig): Promise<{ ok: boolean; msg: string }> {
  if (!cfg.username || !cfg.repo) {
    return { ok: false, msg: 'Enter GitHub username and repository name.' };
  }
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
  if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`;
  const res = await fetch(`https://api.github.com/repos/${cfg.username}/${cfg.repo}`, { headers });
  if (!res.ok) {
    return { ok: false, msg: `GitHub returned HTTP ${res.status} (${res.statusText})` };
  }
  const info = await res.json();
  return { ok: true, msg: `Connected to ${info.full_name} (default branch: ${info.default_branch})` };
}

export async function pushToGitHub(
  cfg: GitHubConfig,
  payload: BackupPayload
): Promise<{ ok: boolean; msg: string }> {
  if (!cfg.username || !cfg.repo || !cfg.token) {
    return { ok: false, msg: 'GitHub username, repo, and personal access token are required to push.' };
  }
  const url = `https://api.github.com/repos/${cfg.username}/${cfg.repo}/contents/${cfg.filepath}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${cfg.token}`,
    'Content-Type': 'application/json',
  };

  let sha: string | undefined;
  const getRes = await fetch(url + (cfg.branch ? `?ref=${encodeURIComponent(cfg.branch)}` : ''), {
    headers,
  });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  }

  const content = toBase64Utf8(JSON.stringify(payload, null, 2));
  const body: Record<string, unknown> = {
    message: `TaskFollowUp sync (${new Date().toISOString().slice(0, 16)})`,
    content,
    branch: cfg.branch || 'main',
  };
  if (sha) body.sha = sha;

  const putRes = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(body) });
  if (!putRes.ok) {
    const errText = await putRes.text();
    return { ok: false, msg: `Push failed (HTTP ${putRes.status}): ${errText.slice(0, 180)}` };
  }
  return { ok: true, msg: `Synced ${payload.tasks.length} tasks & ${payload.projects.length} projects to ${cfg.filepath}` };
}

export async function pullFromGitHub(
  cfg: GitHubConfig
): Promise<{ ok: boolean; data?: BackupPayload; msg: string }> {
  if (!cfg.username || !cfg.repo) {
    return { ok: false, msg: 'Enter GitHub username and repository name first.' };
  }
  const url =
    `https://api.github.com/repos/${cfg.username}/${cfg.repo}/contents/${cfg.filepath}` +
    (cfg.branch ? `?ref=${encodeURIComponent(cfg.branch)}` : '');
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
  if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    return { ok: false, msg: `Load failed (HTTP ${res.status}): ${res.statusText}` };
  }
  const fileObj = await res.json();
  const decoded = fromBase64Utf8(fileObj.content || '');
  const data = JSON.parse(decoded) as BackupPayload;
  return {
    ok: true,
    data,
    msg: `Loaded ${data.tasks?.length || 0} tasks & ${data.projects?.length || 0} projects from GitHub`,
  };
}
