import chokidar from 'chokidar';
import { spawn } from 'node:child_process';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const IDLE_DEBOUNCE_MS = 20_000;
const managedDirectories = ['css', 'js', 'images', 'docs'];
const managedRootFiles = new Set([
  'README.md', 'netlify.toml', '_headers', '_redirects', 'robots.txt',
  'sitemap.xml', 'manifest.webmanifest', 'favicon.ico'
]);
const attempts = 3;

function git(args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn('git', args, { cwd: root, windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) {
        resolvePromise(stdout.trimEnd());
      } else {
        reject(new Error(`git ${args[0]} failed: ${stderr.trim() || `exit code ${code}`}`));
      }
    });
  });
}

export function isManagedPath(pathname) {
  const normalized = pathname.replace(/\\/g, '/').replace(/^\.\//, '');
  if (managedRootFiles.has(normalized) || /^[^/]+\.html$/i.test(normalized)) {
    return true;
  }

  const [directory, ...remaining] = normalized.split('/');
  if (remaining.length === 0) {
    return false;
  }
  if (directory === 'css') {
    return /\.css$/i.test(normalized);
  }
  if (directory === 'js') {
    return /\.js$/i.test(normalized);
  }
  return directory === 'images' || directory === 'docs';
}

export function isWebsitePath(pathname) {
  const normalized = pathname.replace(/\\/g, '/').replace(/^\.\//, '');
  if ((normalized !== 'README.md' && managedRootFiles.has(normalized)) ||
      /^[^/]+\.html$/i.test(normalized)) {
    return true;
  }
  const [directory] = normalized.split('/');
  return directory === 'css' || directory === 'js' || directory === 'images';
}

function isManagedDirectory(pathname) {
  const normalized = pathname.replace(/\\/g, '/');
  return managedDirectories.some(directory =>
    normalized === directory || normalized.startsWith(`${directory}/`));
}

function statusPaths(status) {
  return status.split('\0').filter(Boolean).map(record => record.slice(3));
}

async function changedManagedPaths() {
  const status = await git(['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all']);
  return [...new Set(statusPaths(status).filter(isManagedPath))];
}

async function retry(label, operation) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await operation();
      return;
    } catch (error) {
      lastError = error;
      console.error(`[sync] ${label} attempt ${attempt}/${attempts} failed: ${error.message}`);
      if (attempt < attempts) {
        await new Promise(resolvePromise => setTimeout(resolvePromise, 1000 * (2 ** (attempt - 1))));
      }
    }
  }
  throw lastError;
}

async function assertSafeUpstream() {
  const upstream = await git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
    .catch(() => {
      throw new Error('This branch has no upstream. Configure a Git upstream before enabling automatic pushes.');
    });

  await retry('fetch from origin', () => git(['fetch', '--quiet', 'origin']));
  const counts = (await git(['rev-list', '--left-right', '--count', `${upstream}...HEAD`]))
    .split(/\s+/).map(Number);
  const [remoteOnly, localOnly] = counts;

  if (remoteOnly > 0) {
    throw new Error(`The branch is behind ${upstream}; sync it manually before automatic commits.`);
  }
  if (localOnly > 0) {
    const commits = (await git(['log', '--format=%B%x00', `${upstream}..HEAD`]))
      .split('\0').filter(Boolean);
    if (commits.length !== localOnly || commits.some(message => !message.includes('Ikapa-Auto-Commit: true'))) {
      throw new Error('Local commits not created by this watcher are ahead of the upstream; nothing was pushed.');
    }
  }
}

async function runNodeScript(script) {
  await new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [script], { cwd: root, windowsHide: true });
    child.stdout.pipe(process.stdout);
    child.stderr.pipe(process.stderr);
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) {
        resolvePromise();
      } else {
        reject(new Error(`${script} failed with exit code ${code}`));
      }
    });
  });
}

async function processChanges() {
  let paths = await changedManagedPaths();
  if (paths.length === 0) {
    return;
  }

  await assertSafeUpstream();
  await runNodeScript('scripts/update-readme.mjs');
  paths = await changedManagedPaths();
  if (paths.length === 0) {
    return;
  }

  const documentationOnly = paths.every(pathname => !isWebsitePath(pathname));
  const message = documentationOnly
    ? 'docs: update project documentation'
    : 'site: update website content';
  await git(['add', '-A', '--', ...paths]);
  await git([
    'commit', '--only', '-m', message, '-m', 'Ikapa-Auto-Commit: true', '--', ...paths
  ]);
  console.info(`[sync] Created ${documentationOnly ? 'documentation' : 'website'} commit: ${message}`);
  await retry('push to the configured upstream', () => git(['push']));
  console.info('[sync] Changes pushed successfully.');
}

let timer;
let running = false;
let rerunRequested = false;

function scheduleFlush(delay = IDLE_DEBOUNCE_MS) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    timer = undefined;
    if (running) {
      rerunRequested = true;
      return;
    }

    running = true;
    processChanges()
      .catch(error => console.error(`[sync] Automatic sync paused: ${error.message}`))
      .finally(() => {
        running = false;
        if (rerunRequested) {
          rerunRequested = false;
          scheduleFlush(0);
        }
      });
  }, delay);
}

export function startWatcher() {
  const watcher = chokidar.watch(root, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 800, pollInterval: 100 },
    ignored: (pathname, stats) => {
      const relativePath = relative(root, pathname).split(sep).join('/');
      if (!relativePath) {
        return false;
      }
      if (relativePath === '.git' || relativePath.startsWith('.git/') ||
          relativePath === 'node_modules' || relativePath.startsWith('node_modules/')) {
        return true;
      }
      if (!stats) {
        return false;
      }
      return stats?.isDirectory()
        ? !isManagedDirectory(relativePath)
        : !isManagedPath(relativePath);
    }
  });

  watcher.on('all', (event, pathname) => {
    if (isManagedPath(relative(root, pathname))) {
      console.info(`[sync] ${event}: ${relative(root, pathname)}`);
      scheduleFlush();
    }
  });
  watcher.on('error', error => console.error(`[sync] File watcher error: ${error.message}`));
  watcher.on('ready', () => {
    console.info('[sync] Watching website files and docs; syncing after 20 seconds of inactivity.');
  });
  return watcher;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  startWatcher();
}
