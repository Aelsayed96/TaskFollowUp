import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const LOCAL_BACKUP_FILE = path.join(DATA_DIR, 'backup.json');

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.vs',
  '.idea',
  '__pycache__',
  'dist',
  '.cache',
]);

const IGNORED_DIR_SUFFIXES = ['.aedtresults', '.aedb', '.ansys'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 25 * 1024 * 1024) {
      throw new Error('Request payload too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function normalizeRelPath(p) {
  return String(p || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .trim();
}

function assertFolderExists(folderPath) {
  if (!folderPath || typeof folderPath !== 'string') {
    throw new Error('Project folder path is required.');
  }
  const resolved = path.resolve(folderPath.trim());
  if (!fs.existsSync(resolved)) {
    throw new Error(`Folder does not exist: ${resolved}`);
  }
  const stat = fs.statSync(resolved);
  if (!stat.isDirectory()) {
    throw new Error(`Path is not a directory: ${resolved}`);
  }
  return resolved;
}

function resolveSafeSubpath(folderPath, relPath) {
  const cleanRel = normalizeRelPath(relPath);
  if (!cleanRel || cleanRel.includes('..')) {
    throw new Error(`Invalid relative file path: ${relPath}`);
  }
  const full = path.resolve(folderPath, cleanRel);
  const relCheck = path.relative(folderPath, full);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    throw new Error(`File path escapes project folder: ${relPath}`);
  }
  return { cleanRel, full };
}

async function runGit(cwd, args) {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    return { ok: true, stdout: stdout || '', stderr: stderr || '' };
  } catch (err) {
    return {
      ok: false,
      stdout: err?.stdout || '',
      stderr: err?.stderr || err?.message || String(err),
      code: err?.code,
    };
  }
}

async function ensureGitIdentity(cwd, userName, userEmail) {
  const nameCheck = await runGit(cwd, ['config', 'user.name']);
  if (!nameCheck.ok || !nameCheck.stdout.trim()) {
    await runGit(cwd, ['config', 'user.name', (userName || '').trim() || os.userInfo().username || 'TaskFollowUp Engineer']);
  }
  const emailCheck = await runGit(cwd, ['config', 'user.email']);
  if (!emailCheck.ok || !emailCheck.stdout.trim()) {
    await runGit(cwd, ['config', 'user.email', (userEmail || '').trim() || 'engineer@local.taskfollowup']);
  }
}

function walkFiles(baseDir, currentDir, depth, maxDepth, includeHidden, results, maxFiles = 1500) {
  if (depth > maxDepth || results.length >= maxFiles) return;
  let entries;
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  for (const entry of entries) {
    if (results.length >= maxFiles) break;
    const name = entry.name;
    if (!includeHidden && name.startsWith('.')) continue;
    if (name.startsWith('~$')) continue;

    const fullPath = path.join(currentDir, name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(name)) continue;
      if (IGNORED_DIR_SUFFIXES.some((s) => name.toLowerCase().endsWith(s))) continue;
      walkFiles(baseDir, fullPath, depth + 1, maxDepth, includeHidden, results, maxFiles);
    } else if (entry.isFile()) {
      try {
        const stat = fs.statSync(fullPath);
        results.push({
          path: normalizeRelPath(path.relative(baseDir, fullPath)),
          size: stat.size,
          mtime: stat.mtime.toISOString(),
        });
      } catch {
        // skip unreadable file
      }
    }
  }
}

async function getGitHealth() {
  const res = await runGit(ROOT_DIR, ['--version']);
  return {
    ok: true,
    platform: process.platform,
    nodeVersion: process.version,
    gitInstalled: res.ok,
    gitVersion: res.ok ? res.stdout.trim() : '',
    cwd: ROOT_DIR,
  };
}

function parsePorcelainStatus(stdout) {
  const map = new Map();
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    if (line.length < 4) continue;
    const xy = line.slice(0, 2);
    let filePath = line.slice(3).trim();
    if (filePath.includes(' -> ')) {
      filePath = filePath.split(' -> ').pop().trim();
    }
    if (filePath.startsWith('"') && filePath.endsWith('"')) {
      filePath = filePath.slice(1, -1);
    }
    filePath = normalizeRelPath(filePath);
    let state = 'modified';
    if (xy === '??') state = 'untracked';
    else if (xy.includes('D')) state = 'deleted';
    else if (xy.includes('A')) state = 'added';
    map.set(filePath, { xy, state });
  }
  return map;
}

async function getProjectGitStatus(folderPath, trackedFiles = []) {
  const resolved = assertFolderExists(folderPath);
  const gitDir = path.join(resolved, '.git');
  const isRepo = fs.existsSync(gitDir);

  const normalizedTracked = Array.from(
    new Set((Array.isArray(trackedFiles) ? trackedFiles : []).map(normalizeRelPath).filter(Boolean))
  );

  if (!isRepo) {
    const fileStatuses = normalizedTracked.map((rel) => {
      const full = path.join(resolved, rel);
      const exists = fs.existsSync(full);
      const stat = exists ? fs.statSync(full) : null;
      return {
        path: rel,
        status: exists ? 'untracked' : 'missing',
        size: stat ? stat.size : 0,
        mtime: stat ? stat.mtime.toISOString() : '',
      };
    });
    return {
      ok: true,
      folderPath: resolved,
      isRepo: false,
      branch: '',
      tags: [],
      commits: [],
      fileStatuses,
    };
  }

  const branchRes = await runGit(resolved, ['branch', '--show-current']);
  const statusRes = await runGit(resolved, ['status', '--porcelain', '-uall']);
  const tagRes = await runGit(resolved, ['tag', '--sort=-creatordate']);
  const logRes = await runGit(resolved, [
    'log',
    '-n',
    '30',
    '--date=iso-strict',
    '--pretty=format:%H%x1f%h%x1f%ad%x1f%an%x1f%s%x1f%D',
  ]);

  const statusMap = parsePorcelainStatus(statusRes.stdout);

  const fileStatuses = normalizedTracked.map((rel) => {
    const full = path.join(resolved, rel);
    const exists = fs.existsSync(full);
    const stat = exists ? fs.statSync(full) : null;
    const entry = statusMap.get(rel);
    let status = 'clean';
    if (!exists) {
      status = entry?.state === 'deleted' ? 'deleted' : 'missing';
    } else if (entry) {
      status = entry.state;
    }
    return {
      path: rel,
      status,
      size: stat ? stat.size : 0,
      mtime: stat ? stat.mtime.toISOString() : '',
    };
  });

  const commits = logRes.ok
    ? logRes.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [hash, shortHash, date, author, subject, refs] = line.split('\x1f');
          const tags = (refs || '')
            .split(',')
            .map((r) => r.trim())
            .filter((r) => r.startsWith('tag: '))
            .map((r) => r.replace(/^tag:\s*/, ''));
          return { hash, shortHash, date, author, subject, tags };
        })
    : [];

  const tags = tagRes.ok ? tagRes.stdout.split(/\r?\n/).filter(Boolean) : [];

  return {
    ok: true,
    folderPath: resolved,
    isRepo: true,
    branch: branchRes.ok ? branchRes.stdout.trim() || 'main' : 'main',
    tags,
    commits,
    fileStatuses,
  };
}

function listLocalDirectories(dirPath) {
  const raw = String(dirPath || '').trim();
  if (!raw) {
    const entries = [];
    if (process.platform === 'win32') {
      for (let code = 65; code <= 90; code++) {
        const drive = `${String.fromCharCode(code)}:\\`;
        try {
          if (fs.existsSync(drive)) {
            entries.push({ name: drive, path: drive });
          }
        } catch {
          // ignore inaccessible drive
        }
      }
    } else {
      entries.push({ name: '/', path: '/' });
      entries.push({ name: os.homedir(), path: os.homedir() });
    }
    return {
      ok: true,
      currentPath: '',
      parentPath: '',
      homePath: os.homedir(),
      dirs: entries,
    };
  }

  const resolved = assertFolderExists(raw);
  const parsed = path.parse(resolved);
  const parentPath = resolved === parsed.root ? '' : path.dirname(resolved);
  const dirs = [];
  try {
    const items = fs.readdirSync(resolved, { withFileTypes: true });
    for (const item of items) {
      if (!item.isDirectory()) continue;
      if (item.name.startsWith('.') || item.name === '$RECYCLE.BIN' || item.name === 'System Volume Information') {
        continue;
      }
      dirs.push({
        name: item.name,
        path: path.join(resolved, item.name),
      });
    }
    dirs.sort((a, b) => a.name.localeCompare(b.name));
  } catch (err) {
    throw new Error(`Cannot read folder "${resolved}": ${err?.message || err}`);
  }

  return {
    ok: true,
    currentPath: resolved,
    parentPath,
    homePath: os.homedir(),
    dirs,
  };
}

async function pickFolderNative() {
  if (process.platform === 'win32') {
    const psScript = [
      'Add-Type -AssemblyName System.Windows.Forms',
      '$owner = New-Object System.Windows.Forms.Form',
      '$owner.TopMost = $true',
      '$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::CenterScreen',
      '$dlg = New-Object System.Windows.Forms.FolderBrowserDialog',
      '$dlg.Description = "Select Project Folder"',
      '$dlg.ShowNewFolderButton = $true',
      '$res = $dlg.ShowDialog($owner)',
      '$owner.Dispose()',
      'if ($res -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dlg.SelectedPath }',
    ].join('; ');
    try {
      const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-STA', '-Command', psScript], {
        windowsHide: true,
        timeout: 120000,
      });
      return { ok: true, folderPath: stdout.trim() };
    } catch (err) {
      return { ok: false, msg: `Folder dialog unavailable: ${err?.message || err}` };
    }
  }
  return {
    ok: false,
    msg: 'Native folder picker is supported on Windows. Please use the in-app folder browser or paste the path.',
  };
}

function openInExplorer(folderPath) {
  const resolved = assertFolderExists(folderPath);
  if (process.platform === 'win32') {
    const child = spawn('explorer.exe', [resolved], { detached: true, stdio: 'ignore', windowsHide: false });
    child.unref();
  } else if (process.platform === 'darwin') {
    const child = spawn('open', [resolved], { detached: true, stdio: 'ignore' });
    child.unref();
  } else {
    const child = spawn('xdg-open', [resolved], { detached: true, stdio: 'ignore' });
    child.unref();
  }
  return { ok: true, msg: `Opened folder: ${resolved}` };
}

function launchProgram(folderPath, programPath, filePath) {
  const resolvedFolder = assertFolderExists(folderPath);
  let targetFile = '';
  if (filePath) {
    const { full } = resolveSafeSubpath(resolvedFolder, filePath);
    if (!fs.existsSync(full)) {
      throw new Error(`File does not exist: ${full}`);
    }
    targetFile = full;
  }

  const exe = (programPath || '').trim();
  if (exe) {
    if (!fs.existsSync(exe)) {
      throw new Error(`Program executable not found: ${exe}`);
    }
    const args = targetFile ? [targetFile] : [resolvedFolder];
    const child = spawn(exe, args, {
      cwd: resolvedFolder,
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
    return { ok: true, msg: `Launched ${path.basename(exe)}${targetFile ? ` with ${path.basename(targetFile)}` : ''}` };
  }

  const target = targetFile || resolvedFolder;
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', target], {
      cwd: resolvedFolder,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
  } else if (process.platform === 'darwin') {
    const child = spawn('open', [target], { detached: true, stdio: 'ignore' });
    child.unref();
  } else {
    const child = spawn('xdg-open', [target], { detached: true, stdio: 'ignore' });
    child.unref();
  }
  return { ok: true, msg: `Opened ${path.basename(target)} with default program` };
}

function findAnacondaRoot() {
  const home = os.homedir();
  const candidates = [
    process.env.ANACONDA_HOME,
    process.env.CONDA_PREFIX,
    path.join(home, 'anaconda3'),
    path.join(home, 'miniconda3'),
    path.join(home, 'AppData', 'Local', 'anaconda3'),
    path.join(home, 'AppData', 'Local', 'miniconda3'),
    path.join(home, 'AppData', 'Local', 'Continuum', 'anaconda3'),
    'C:\\ProgramData\\anaconda3',
    'C:\\ProgramData\\miniconda3',
    'C:\\anaconda3',
    'C:\\miniconda3',
  ].filter(Boolean);

  for (const dir of candidates) {
    const activateBat = path.join(dir, 'Scripts', 'activate.bat');
    if (fs.existsSync(activateBat)) {
      return { root: dir, activateBat };
    }
  }
  return null;
}

function findVsCodeExecutable() {
  if (process.platform !== 'win32') return 'code';
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidates = [
    path.join(localAppData, 'Programs', 'Microsoft VS Code', 'Code.exe'),
    'C:\\Program Files\\Microsoft VS Code\\Code.exe',
    'C:\\Program Files (x86)\\Microsoft VS Code\\Code.exe',
  ];
  for (const exe of candidates) {
    if (fs.existsSync(exe)) return exe;
  }
  return 'code';
}

function openFolderInTool(folderPath, tool) {
  const resolved = assertFolderExists(folderPath);
  const kind = String(tool || '').toLowerCase();

  if (kind === 'powershell') {
    if (process.platform === 'win32') {
      const child = spawn('cmd.exe', ['/c', 'start', '"PowerShell"', 'powershell.exe', '-NoExit'], {
        cwd: resolved,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
      return { ok: true, msg: `Opened PowerShell in ${resolved}` };
    }
    const child = spawn('pwsh', ['-NoExit'], { cwd: resolved, detached: true, stdio: 'ignore' });
    child.unref();
    return { ok: true, msg: `Opened PowerShell in ${resolved}` };
  }

  if (kind === 'anaconda') {
    if (process.platform === 'win32') {
      const found = findAnacondaRoot();
      if (found) {
        const child = spawn(
          'cmd.exe',
          ['/c', 'start', '"Anaconda Prompt"', 'cmd.exe', '/K', `"${found.activateBat}" "${found.root}"`],
          {
            cwd: resolved,
            detached: true,
            stdio: 'ignore',
            windowsHide: true,
            shell: true,
          }
        );
        child.unref();
        return { ok: true, msg: `Opened Anaconda Prompt in ${resolved}` };
      }
      const child = spawn(
        'cmd.exe',
        ['/c', 'start', '"Anaconda Prompt"', 'cmd.exe', '/K', 'conda activate base'],
        {
          cwd: resolved,
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
        }
      );
      child.unref();
      return {
        ok: true,
        msg: `Opened Conda terminal in ${resolved} (ensure Anaconda/Miniconda is installed or in PATH)`,
      };
    }
    return { ok: false, msg: 'Anaconda Prompt launcher is configured for Windows.' };
  }

  if (kind === 'vscode') {
    const codeBin = findVsCodeExecutable();
    if (process.platform === 'win32') {
      if (codeBin.toLowerCase().endsWith('.exe')) {
        const child = spawn(codeBin, [resolved], {
          cwd: resolved,
          detached: true,
          stdio: 'ignore',
          windowsHide: false,
        });
        child.unref();
      } else {
        const child = spawn('cmd.exe', ['/c', 'start', '""', 'code', resolved], {
          cwd: resolved,
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
        });
        child.unref();
      }
      return { ok: true, msg: `Opened VS Code in ${resolved}` };
    }
    const child = spawn('code', [resolved], { cwd: resolved, detached: true, stdio: 'ignore' });
    child.unref();
    return { ok: true, msg: `Opened VS Code in ${resolved}` };
  }

  throw new Error(`Unsupported tool "${tool}". Expected powershell, anaconda, or vscode.`);
}

/**
 * Shared HTTP middleware for both Vite dev server and standalone offline production server.
 * Returns true if the request was handled by /api/local/*.
 */
export async function handleLocalApiRequest(req, res) {
  const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
  if (!urlObj.pathname.startsWith('/api/local/')) {
    return false;
  }

  const route = urlObj.pathname.slice('/api/local/'.length);

  try {
    if (req.method === 'GET' && route === 'health') {
      sendJson(res, 200, await getGitHealth());
      return true;
    }

    if (req.method === 'GET' && route === 'backup') {
      if (!fs.existsSync(LOCAL_BACKUP_FILE)) {
        sendJson(res, 200, { ok: true, exists: false, data: null });
        return true;
      }
      const raw = fs.readFileSync(LOCAL_BACKUP_FILE, 'utf8');
      sendJson(res, 200, { ok: true, exists: true, data: JSON.parse(raw) });
      return true;
    }

    if (req.method === 'POST' && route === 'backup') {
      const body = await readJsonBody(req);
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(LOCAL_BACKUP_FILE, JSON.stringify(body, null, 2), 'utf8');
      sendJson(res, 200, { ok: true, path: LOCAL_BACKUP_FILE });
      return true;
    }

    if (req.method === 'POST' && route === 'pick-folder') {
      sendJson(res, 200, await pickFolderNative());
      return true;
    }

    if (req.method === 'POST' && route === 'list-dirs') {
      const body = await readJsonBody(req);
      sendJson(res, 200, listLocalDirectories(body.dirPath));
      return true;
    }

    if (req.method === 'POST' && route === 'list-files') {
      const body = await readJsonBody(req);
      const resolved = assertFolderExists(body.folderPath);
      const maxDepth = Number(body.maxDepth) || 4;
      const includeHidden = Boolean(body.includeHidden);
      const files = [];
      walkFiles(resolved, resolved, 0, maxDepth, includeHidden, files);
      sendJson(res, 200, { ok: true, folderPath: resolved, files });
      return true;
    }

    if (req.method === 'POST' && route === 'git-status') {
      const body = await readJsonBody(req);
      const data = await getProjectGitStatus(body.folderPath, body.trackedFiles);
      sendJson(res, 200, data);
      return true;
    }

    if (req.method === 'POST' && route === 'git-init') {
      const body = await readJsonBody(req);
      const resolved = assertFolderExists(body.folderPath);
      const initRes = await runGit(resolved, ['init']);
      if (!initRes.ok) {
        sendJson(res, 400, { ok: false, msg: initRes.stderr || 'git init failed' });
        return true;
      }
      await ensureGitIdentity(resolved, body.userName, body.userEmail);
      sendJson(res, 200, { ok: true, msg: `Initialized Git repository in ${resolved}` });
      return true;
    }

    if (req.method === 'POST' && route === 'git-commit') {
      const body = await readJsonBody(req);
      const resolved = assertFolderExists(body.folderPath);
      const trackedFiles = Array.isArray(body.trackedFiles)
        ? Array.from(new Set(body.trackedFiles.map(normalizeRelPath).filter(Boolean)))
        : [];
      if (!trackedFiles.length) {
        sendJson(res, 400, { ok: false, msg: 'Select at least one file to include in the version commit.' });
        return true;
      }

      const version = String(body.version || '').trim();
      const message = String(body.message || '').trim();
      if (!version && !message) {
        sendJson(res, 400, { ok: false, msg: 'Enter a version tag or commit note.' });
        return true;
      }

      const safeFiles = trackedFiles.map((rel) => resolveSafeSubpath(resolved, rel).cleanRel);

      if (!fs.existsSync(path.join(resolved, '.git'))) {
        const initRes = await runGit(resolved, ['init']);
        if (!initRes.ok) {
          sendJson(res, 400, { ok: false, msg: `git init failed: ${initRes.stderr}` });
          return true;
        }
      }

      await ensureGitIdentity(resolved, body.userName, body.userEmail);

      // Stage only the exact specified files (handles new, modified, and deleted tracked files)
      const addRes = await runGit(resolved, ['add', '-A', '--', ...safeFiles]);
      if (!addRes.ok) {
        sendJson(res, 400, { ok: false, msg: `git add failed: ${addRes.stderr}` });
        return true;
      }

      const fullMsg = version && message ? `[${version}] ${message}` : version ? `[${version}] Version update` : message;
      // Commit ONLY those specified files so unrelated staged files in the repo are untouched
      const commitRes = await runGit(resolved, ['commit', '-m', fullMsg, '--', ...safeFiles]);
      if (!commitRes.ok) {
        const combined = `${commitRes.stdout}\n${commitRes.stderr}`.trim();
        if (combined.toLowerCase().includes('nothing to commit')) {
          sendJson(res, 400, { ok: false, msg: 'No changes detected in the specified files since the last version.' });
          return true;
        }
        sendJson(res, 400, { ok: false, msg: `git commit failed: ${combined.slice(0, 300)}` });
        return true;
      }

      const hashRes = await runGit(resolved, ['rev-parse', '--short', 'HEAD']);
      const shortHash = hashRes.ok ? hashRes.stdout.trim() : '';

      let tagWarning = '';
      if (body.createTag !== false && version) {
        const cleanTag = version.replace(/\s+/g, '-');
        const tagRes = await runGit(resolved, ['tag', '-a', cleanTag, '-m', fullMsg]);
        if (!tagRes.ok) {
          tagWarning = ` (Commit saved, but tag "${cleanTag}" could not be created: ${tagRes.stderr.trim()})`;
        }
      }

      const updatedStatus = await getProjectGitStatus(resolved, safeFiles);
      sendJson(res, 200, {
        ok: true,
        shortHash,
        version,
        msg: `Saved ${version || shortHash} (${safeFiles.length} file${safeFiles.length > 1 ? 's' : ''})${tagWarning}`,
        status: updatedStatus,
      });
      return true;
    }

    if (req.method === 'POST' && route === 'git-commit-files') {
      const body = await readJsonBody(req);
      const resolved = assertFolderExists(body.folderPath);
      const hash = String(body.hash || '').trim();
      if (!/^[0-9a-fA-F]{4,40}$/.test(hash)) {
        sendJson(res, 400, { ok: false, msg: 'Invalid commit hash.' });
        return true;
      }
      const resFiles = await runGit(resolved, ['diff-tree', '--no-commit-id', '--name-status', '-r', '--root', hash]);
      if (!resFiles.ok) {
        sendJson(res, 400, { ok: false, msg: resFiles.stderr || 'Failed to read commit files.' });
        return true;
      }
      const files = resFiles.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [status, ...rest] = line.split('\t');
          return { status: status.trim(), path: normalizeRelPath(rest.join('\t')) };
        });
      sendJson(res, 200, { ok: true, files });
      return true;
    }

    if (req.method === 'POST' && route === 'git-restore') {
      const body = await readJsonBody(req);
      const resolved = assertFolderExists(body.folderPath);
      const ref = String(body.ref || '').trim();
      if (!ref || ref.startsWith('-')) {
        sendJson(res, 400, { ok: false, msg: 'Valid commit hash or tag is required.' });
        return true;
      }
      const files = Array.isArray(body.files)
        ? body.files.map((f) => resolveSafeSubpath(resolved, f).cleanRel)
        : [];
      if (!files.length) {
        sendJson(res, 400, { ok: false, msg: 'No files specified to restore.' });
        return true;
      }
      const restoreRes = await runGit(resolved, ['checkout', ref, '--', ...files]);
      if (!restoreRes.ok) {
        sendJson(res, 400, { ok: false, msg: `Restore failed: ${restoreRes.stderr}` });
        return true;
      }
      sendJson(res, 200, {
        ok: true,
        msg: `Restored ${files.length} file(s) from ${ref}`,
      });
      return true;
    }

    if (req.method === 'POST' && route === 'open-folder') {
      const body = await readJsonBody(req);
      sendJson(res, 200, openInExplorer(body.folderPath));
      return true;
    }

    if (req.method === 'POST' && route === 'open-program') {
      const body = await readJsonBody(req);
      sendJson(res, 200, launchProgram(body.folderPath, body.programPath, body.filePath));
      return true;
    }

    if (req.method === 'POST' && route === 'open-tool') {
      const body = await readJsonBody(req);
      sendJson(res, 200, openFolderInTool(body.folderPath, body.tool));
      return true;
    }

    sendJson(res, 404, { ok: false, msg: `Unknown local API route: ${route}` });
    return true;
  } catch (err) {
    sendJson(res, 400, { ok: false, msg: err?.message || String(err) });
    return true;
  }
}

function serveStaticFile(req, res) {
  const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  let filePath = path.join(DIST_DIR, reqPath);
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('dist/index.html not found. Run "npm run build" first.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

// Run standalone when invoked directly: `node server/localBridge.mjs`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT) || 4173;
  const host = '127.0.0.1';

  const server = http.createServer(async (req, res) => {
    const handled = await handleLocalApiRequest(req, res);
    if (!handled) {
      serveStaticFile(req, res);
    }
  });

  server.listen(port, host, async () => {
    const health = await getGitHealth();
    console.log(`\n==================================================`);
    console.log(`  TaskFollowUp Offline Server running!`);
    console.log(`  URL:   http://${host}:${port}`);
    console.log(`  Node:  ${health.nodeVersion}`);
    console.log(`  Git:   ${health.gitInstalled ? health.gitVersion : 'NOT FOUND (install Git for Windows)'}`);
    console.log(`==================================================\n`);
  });
}
