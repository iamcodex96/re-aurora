import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = join(root, 'src');
const domainNames = [
  'actions',
  'forms',
  'layout',
  'navigation',
  'data-display',
  'feedback',
  'overlays',
];
const sourceExtensions = new Set(['.ts', '.tsx', '.scss']);
const componentRequiredEntries = ['component', 'tests', 'stories', 'README.md', 'index.ts'];
const violations = [];
let componentCount = 0;

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(path)));
    else if (sourceExtensions.has(path.slice(path.lastIndexOf('.')))) files.push(path);
  }
  return files;
}

async function hasExpectedKind(path, expectedKind) {
  try {
    const details = await stat(path);
    return expectedKind === 'directory' ? details.isDirectory() : details.isFile();
  } catch {
    return false;
  }
}

for (const domain of domainNames) {
  const domainPath = join(sourceRoot, 'domains', domain);
  try {
    await readdir(domainPath);
  } catch {
    violations.push(`Missing domain boundary directory: src/domains/${domain}`);
    continue;
  }

  const entries = await readdir(domainPath, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('aurora-')) continue;

    componentCount += 1;
    const componentPath = join(domainPath, entry.name);
    for (const requiredEntry of componentRequiredEntries) {
      const expectedKind = ['component', 'tests', 'stories'].includes(requiredEntry)
        ? 'directory'
        : 'file';
      if (!(await hasExpectedKind(join(componentPath, requiredEntry), expectedKind))) {
        violations.push(
          `Component ${relative(sourceRoot, componentPath)} requires ${expectedKind} '${requiredEntry}'.`,
        );
      }
    }
    if (entry.name === 'aurora-' || entry.name !== entry.name.toLowerCase()) {
      violations.push(`Invalid public component directory name: ${relative(sourceRoot, componentPath)}.`);
    }
  }
}

const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const runtimeDependencies = Object.keys(packageJson.dependencies ?? {});
for (const packageName of ['@re-code/basics', '@re-code/flux', 'jquery']) {
  if (runtimeDependencies.includes(packageName)) {
    violations.push(`${packageName} must not be a required Aurora core runtime dependency.`);
  }
}

const files = await collect(sourceRoot);
const importPattern = /(?:from\s*|@use\s+|@forward\s+|import\s*\()\s*["']([^"']+)["']/g;

for (const file of files) {
  const content = await readFile(file, 'utf8');
  const currentRelative = relative(sourceRoot, file).replaceAll('\\', '/');
  const currentDomain = currentRelative.match(/^domains\/([^/]+)\//)?.[1];
  const currentLayer = currentRelative.split('/')[0];

  for (const match of content.matchAll(importPattern)) {
    const specifier = match[1];
    if (!specifier.startsWith('.')) continue;
    const resolved = resolve(dirname(file), specifier).replaceAll('\\', '/');
    const targetRelative = relative(sourceRoot, resolved).replaceAll('\\', '/');
    const targetDomain = targetRelative.match(/^domains\/([^/]+)(?:\/|$)/)?.[1];
    const targetLayer = targetRelative.split('/')[0];

    if (currentDomain && targetDomain && currentDomain !== targetDomain) {
      violations.push(`${currentRelative} imports another domain (${targetRelative}).`);
    }
    if (['foundations', 'shared'].includes(currentLayer) && ['domains', 'integrations'].includes(targetLayer)) {
      violations.push(`${currentRelative} crosses inward into ${targetLayer} (${targetRelative}).`);
    }
    if (currentLayer === 'integrations' && targetDomain) {
      violations.push(`${currentRelative} integration imports a domain implementation (${targetRelative}).`);
    }
    if (currentLayer === 'integrations' && targetLayer === 'integrations') {
      violations.push(`${currentRelative} integration depends on another integration (${targetRelative}).`);
    }
    if (currentDomain && targetLayer === 'integrations') {
      violations.push(`${currentRelative} domain depends on an optional integration (${targetRelative}).`);
    }
  }
}

if (violations.length) {
  console.error('Architecture boundary violations:\n- ' + violations.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(
    `Architecture boundaries passed (${domainNames.length} domains, ${componentCount} component directories, ${files.length} source files).`,
  );
}
