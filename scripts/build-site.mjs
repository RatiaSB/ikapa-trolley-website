import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDirectory = resolve(root, 'dist');
const publicRootFiles = [
  '_headers',
  '_redirects',
  'robots.txt',
  'sitemap.xml',
  'manifest.webmanifest',
  'favicon.ico'
];

async function copyDirectory(source, destination) {
  await mkdir(destination, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = join(source, entry.name);
    const destinationPath = join(destination, entry.name);

    if (entry.isDirectory()) {
      await copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      await mkdir(dirname(destinationPath), { recursive: true });
      await copyFile(sourcePath, destinationPath);
    } else {
      throw new Error(`Unsupported site asset type: ${sourcePath}`);
    }
  }
}

export async function buildSite(sourceRoot = root, destination = outputDirectory) {
  const resolvedRoot = resolve(sourceRoot);
  const resolvedDestination = resolve(destination);
  if (!resolvedDestination.startsWith(`${resolvedRoot}${sep}`)) {
    throw new Error('The build output must be inside the project directory.');
  }

  await rm(resolvedDestination, { recursive: true, force: true });
  await mkdir(resolvedDestination, { recursive: true });

  const rootEntries = await readdir(resolvedRoot, { withFileTypes: true });
  for (const entry of rootEntries) {
    if (entry.isFile() && extname(entry.name).toLowerCase() === '.html') {
      await copyFile(join(resolvedRoot, entry.name), join(resolvedDestination, entry.name));
    }
  }

  for (const name of publicRootFiles) {
    const sourcePath = join(resolvedRoot, name);
    if (rootEntries.some(entry => entry.isFile() && entry.name === name)) {
      await copyFile(sourcePath, join(resolvedDestination, name));
    }
  }

  for (const directory of ['css', 'js', 'images']) {
    await copyDirectory(
      join(resolvedRoot, directory),
      join(resolvedDestination, directory)
    );
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await buildSite();
  console.log('Built the public website into dist/.');
}
