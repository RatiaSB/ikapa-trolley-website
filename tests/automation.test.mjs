import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildSite } from '../scripts/build-site.mjs';
import { renderProjectStructure, updateReadme } from '../scripts/update-readme.mjs';
import { IDLE_DEBOUNCE_MS, isManagedPath, isWebsitePath } from '../scripts/watch-and-sync.mjs';

test('the watcher uses the requested idle delay and scopes watched changes', () => {
  assert.equal(IDLE_DEBOUNCE_MS, 20_000);
  assert.equal(isManagedPath('contact.html'), true);
  assert.equal(isManagedPath('css/style.css'), true);
  assert.equal(isManagedPath('images/trolley.webp'), true);
  assert.equal(isManagedPath('docs/report.xlsx'), true);
  assert.equal(isManagedPath('README.md'), true);
  assert.equal(isManagedPath('scripts/watch-and-sync.mjs'), false);
  assert.equal(isManagedPath('node_modules/chokidar/index.js'), false);
  assert.equal(isWebsitePath('README.md'), false);
  assert.equal(isWebsitePath('docs/report.xlsx'), false);
  assert.equal(isWebsitePath('images/trolley.webp'), true);
});

test('a scoped Git commit preserves unrelated staged work', async t => {
  const directory = await mkdtemp(join(os.tmpdir(), 'ikapa-git-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const runGit = args => execFileSync('git', args, { cwd: directory, stdio: 'ignore' });

  runGit(['init', '--quiet']);
  runGit(['config', 'user.name', 'Automation Test']);
  runGit(['config', 'user.email', 'automation-test@example.invalid']);
  await writeFile(join(directory, 'index.html'), 'initial site');
  await writeFile(join(directory, 'notes.txt'), 'initial notes');
  runGit(['add', '.']);
  runGit(['commit', '-m', 'initial']);

  await writeFile(join(directory, 'index.html'), 'updated site');
  await writeFile(join(directory, 'new.html'), 'new site page');
  await writeFile(join(directory, 'notes.txt'), 'staged user notes');
  runGit(['add', 'notes.txt']);
  runGit(['add', '-A', '--', 'index.html', 'new.html']);
  runGit(['commit', '--only', '-m', 'automatic site update', '--', 'index.html', 'new.html']);

  const committedPaths = execFileSync('git', ['show', '--format=', '--name-only', 'HEAD'], {
    cwd: directory,
    encoding: 'utf8'
  }).trim().split(/\r?\n/);
  const stagedPaths = execFileSync('git', ['diff', '--cached', '--name-only'], {
    cwd: directory,
    encoding: 'utf8'
  }).trim().split(/\r?\n/);

  assert.deepEqual(committedPaths, ['index.html', 'new.html']);
  assert.deepEqual(stagedPaths, ['notes.txt']);
});

test('the production build publishes site files without project documentation', async t => {
  const directory = await mkdtemp(join(os.tmpdir(), 'ikapa-build-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'css'));
  await mkdir(join(directory, 'js'));
  await mkdir(join(directory, 'images'));
  await mkdir(join(directory, 'docs'));
  await writeFile(join(directory, 'index.html'), '<main>Site</main>');
  await writeFile(join(directory, '_headers'), '/*\n  X-Frame-Options: DENY\n');
  await writeFile(join(directory, 'netlify.toml'), '[build]\n');
  await writeFile(join(directory, 'README.md'), 'Do not publish');
  await writeFile(join(directory, 'css', 'style.css'), 'body {}');
  await writeFile(join(directory, 'js', 'script.js'), 'void 0;');
  await writeFile(join(directory, 'images', 'hero.jpg'), 'image');
  await writeFile(join(directory, 'docs', 'private.xlsx'), 'documentation');

  await buildSite(directory, join(directory, 'dist'));

  assert.equal(await readFile(join(directory, 'dist', 'index.html'), 'utf8'), '<main>Site</main>');
  assert.match(await readFile(join(directory, 'dist', '_headers'), 'utf8'), /X-Frame-Options/);
  assert.equal(await readFile(join(directory, 'dist', 'css', 'style.css'), 'utf8'), 'body {}');
  await assert.rejects(readFile(join(directory, 'dist', 'README.md')));
  await assert.rejects(readFile(join(directory, 'dist', 'docs', 'private.xlsx')));
  await assert.rejects(readFile(join(directory, 'dist', 'netlify.toml')));
});

test('the README structure reflects files and updates only its generated section', async t => {
  const directory = await mkdtemp(join(os.tmpdir(), 'ikapa-readme-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'docs'));
  await writeFile(join(directory, 'README.md'),
    `Intro\n<!-- BEGIN AUTO-GENERATED PROJECT REFERENCE -->\nold tree\n<!-- END AUTO-GENERATED PROJECT REFERENCE -->\nEnd\n`);
  await writeFile(join(directory, 'index.html'), '<h1>Home page</h1>');
  await writeFile(join(directory, 'docs', 'private.xlsx'), 'Private content');
  await writeFile(join(directory, 'package.json'),
    JSON.stringify({ scripts: { build: 'node build.mjs', test: 'node --test' } }));
  const structure = await renderProjectStructure(directory);
  assert.match(structure, /index\.html/);
  assert.doesNotMatch(structure, /docs|private\.xlsx/);
  assert.match(structure, /Home page/);
  assert.match(structure, /npm run build/);
  assert.match(structure, /npm test/);

  await updateReadme(directory);
  const updated = await readFile(join(directory, 'README.md'), 'utf8');
  assert.match(updated, /Intro[\s\S]*index\.html[\s\S]*Home page[\s\S]*End/);
  await updateReadme(directory);
  assert.equal(await readFile(join(directory, 'README.md'), 'utf8'), updated);
});

test('public contact links use the approved phone number consistently', async () => {
  const files = ['about.html', 'contact.html', 'index.html', 'pricing.html', 'services.html', 'js/script.js'];
  const sources = await Promise.all(files.map(file =>
    readFile(new URL(`../${file}`, import.meta.url), 'utf8')));
  const combined = sources.join('\n');
  const contact = sources[files.indexOf('contact.html')];

  assert.doesNotMatch(combined, /071 691 2730|079 846 1949|27716912730/);
  assert.match(contact, /tel:\+27661661469/);
  assert.doesNotMatch(contact, /tel:\+2766\s/);
  assert.match(combined, /27661661469/);
});
