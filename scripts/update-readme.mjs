import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const startMarker = '<!-- BEGIN AUTO-GENERATED PROJECT REFERENCE -->';
const endMarker = '<!-- END AUTO-GENERATED PROJECT REFERENCE -->';
const ignoredEntries = new Set(['.git', 'docs', 'node_modules', 'dist']);

async function listEntries(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const visible = entries
    .filter(entry => !ignoredEntries.has(entry.name))
    .sort((left, right) => {
      if (left.isDirectory() !== right.isDirectory()) {
        return left.isDirectory() ? -1 : 1;
      }
      return left.name.localeCompare(right.name);
    });

  const lines = [];
  for (let index = 0; index < visible.length; index += 1) {
    const entry = visible[index];
    const last = index === visible.length - 1;
    lines.push(`${prefix}${last ? '`-- ' : '|-- '}${entry.name}${entry.isDirectory() ? '/' : ''}`);

    if (entry.isDirectory()) {
      lines.push(...await listEntries(join(directory, entry.name), `${prefix}${last ? '    ' : '|   '}`));
    }
  }
  return lines;
}

export async function renderProjectStructure(directory = root) {
  const lines = await listEntries(directory);
  const entries = await readdir(directory, { withFileTypes: true });
  const pages = [];
  for (const entry of entries.filter(item => item.isFile() && item.name.toLowerCase().endsWith('.html'))
    .sort((left, right) => left.name.localeCompare(right.name))) {
    const source = await readFile(join(directory, entry.name), 'utf8');
    const plainText = value => value.replace(/<[^>]*>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
    const heading = source.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
    const sections = [...source.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)]
      .map(match => plainText(match[1]))
      .filter(Boolean);
    if (heading) {
      pages.push({
        name: entry.name,
        heading: plainText(heading),
        sections
      });
    }
  }

  let commands = [];
  try {
    const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
    commands = Object.entries(manifest.scripts || {})
      .map(([name]) => `- \`${name === 'test' ? 'npm test' : `npm run ${name}`}\``);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  const servicesPath = join(directory, 'services.html');
  let services = [];
  try {
    const source = await readFile(servicesPath, 'utf8');
    services = [...source.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
      .map(match => match[1].replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  return [
    '## Project structure',
    '',
    '\`\`\`text',
    'ikapa-trolley-website/',
    ...lines,
    '\`\`\`',
    '',
    '## Website pages',
    '',
    ...(pages.length ? pages.map(page => `- \`${page.name}\` — ${page.heading}`) : ['No root HTML pages found.']),
    '',
    '## Page sections and features',
    '',
    ...(pages.length
      ? pages.flatMap(page => [
        `### ${page.name}`,
        '',
        ...(page.sections.length ? page.sections.map(section => `- ${section}`) : ['- No section headings found.']),
        ''
      ])
      : ['No page sections found.']),
    '## Services listed on the website',
    '',
    ...(services.length ? services.map(service => `- ${service}`) : ['No service headings found.']),
    '',
    '## Available project commands',
    '',
    ...(commands.length ? commands : ['No package scripts found.'])
  ].join('\n');
}

export async function updateReadme(directory = root) {
  const readmePath = join(directory, 'README.md');
  const readme = await readFile(readmePath, 'utf8');
  const start = readme.indexOf(startMarker);
  const end = readme.indexOf(endMarker);

  if (start === -1 || end === -1 || end < start ||
      readme.indexOf(startMarker, start + startMarker.length) !== -1 ||
      readme.indexOf(endMarker, end + endMarker.length) !== -1) {
    throw new Error('README.md must contain one valid pair of generated-reference markers.');
  }

  const structure = await renderProjectStructure(directory);
  const updated = `${readme.slice(0, start)}${startMarker}\n${structure}\n${endMarker}${readme.slice(end + endMarker.length)}`;
  if (updated !== readme) {
    await writeFile(readmePath, updated, 'utf8');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await updateReadme();
  console.log('Updated the generated project structure in README.md.');
}
