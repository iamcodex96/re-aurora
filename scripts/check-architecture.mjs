import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = join(root, 'src');
const componentRoot = join(sourceRoot, 'components');
const domainRoot = join(sourceRoot, 'domains');
const domainNames = [
  'actions',
  'forms',
  'layout',
  'navigation',
  'data-display',
  'feedback',
  'overlays',
];
const componentLayers = [...domainNames, 'primitives'];
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.scss', '.mjs']);
const componentRequiredEntries = ['tests', 'stories', 'README.md', 'index.ts'];
const violations = [];
let componentCount = 0;

const generatedSourcePaths = new Set([
  'foundations/icons/icon.constants.generated.ts',
  'foundations/constants/constants.generated.mjs',
  'foundations/constants/constants.generated.d.mts',
]);

function isGeneratedSource(path) {
  const normalized = relative(sourceRoot, path).replaceAll('\\', '/');
  return generatedSourcePaths.has(normalized);
}

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (isGeneratedSource(path)) continue;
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

function componentDomain(relativePath) {
  return relativePath.match(/^components\/([^/]+)\//)?.[1];
}

function componentName(relativePath) {
  return relativePath.match(/^components\/[^/]+\/(au-[^/]+)(?:\/|$)/)?.[1];
}

function componentLayer(relativePath) {
  return relativePath.match(/^components\/([^/]+)\//)?.[1];
}

function isPublicComponentEntry(targetRelative) {
  const normalized = targetRelative.replace(/\.(?:tsx?|mts|mjs)$/, '');
  const segments = normalized.split('/');
  return segments.length === 3 || (segments.length === 4 && segments[3] === 'index');
}

const domainDependencies = JSON.parse(
  await readFile(join(domainRoot, 'dependencies.json'), 'utf8'),
);

for (const domain of domainNames) {
  if (!Array.isArray(domainDependencies[domain])) {
    violations.push(`Missing dependency declaration for domain '${domain}'.`);
    continue;
  }

  if (!(await hasExpectedKind(join(domainRoot, domain), 'directory'))) {
    violations.push(`Missing domain metadata directory: src/domains/${domain}`);
  }

  for (const dependency of domainDependencies[domain]) {
    if (!domainNames.includes(dependency)) {
      violations.push(`Unknown domain dependency '${domain}' -> '${dependency}'.`);
    }
    if (dependency === domain) {
      violations.push(`Domain '${domain}' cannot depend on itself.`);
    }
  }
}

const visitingDomains = new Set();
const visitedDomains = new Set();
function visitDomain(domain, trail = []) {
  if (visitingDomains.has(domain)) {
    violations.push(`Circular domain dependency: ${[...trail, domain].join(' -> ')}.`);
    return;
  }
  if (visitedDomains.has(domain)) return;

  visitingDomains.add(domain);
  for (const dependency of domainDependencies[domain] ?? []) {
    if (domainNames.includes(dependency)) visitDomain(dependency, [...trail, domain]);
  }
  visitingDomains.delete(domain);
  visitedDomains.add(domain);
}
for (const domain of domainNames) visitDomain(domain);

// Stencil discovers component source files from src/components. Keep the DDD
// domain as the first directory below that compiler-owned component root.
for (const domain of componentLayers) {
  const domainPath = join(componentRoot, domain);
  if (!(await hasExpectedKind(domainPath, 'directory'))) {
    violations.push(`Missing Stencil component layer directory: src/components/${domain}`);
    continue;
  }

  const entries = await readdir(domainPath, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('au-')) continue;

    componentCount += 1;
    const componentPath = join(domainPath, entry.name);
    if (!/^au-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) {
      violations.push(
        `Invalid public component directory name: ${relative(sourceRoot, componentPath)}.`,
      );
    }

    for (const requiredEntry of componentRequiredEntries) {
      const expectedKind = ['tests', 'stories'].includes(requiredEntry) ? 'directory' : 'file';
      if (!(await hasExpectedKind(join(componentPath, requiredEntry), expectedKind))) {
        violations.push(
          `Component ${relative(sourceRoot, componentPath)} requires ${expectedKind} '${requiredEntry}'.`,
        );
      }
    }

    const implementationPath = join(componentPath, `${entry.name}.tsx`);
    if (!(await hasExpectedKind(implementationPath, 'file'))) {
      violations.push(
        `Stencil component ${entry.name} must have its decorated implementation at ${relative(root, implementationPath)}.`,
      );
    } else {
      const implementation = await readFile(implementationPath, 'utf8');
      if (!implementation.includes('@Component(')) {
        violations.push(
          `${relative(root, implementationPath)} must declare a Stencil @Component().`,
        );
      }
      if (!implementation.includes(`tag: '${entry.name}'`)) {
        violations.push(`${relative(root, implementationPath)} must declare tag '${entry.name}'.`);
      }
    }
  }
}

const files = await collect(sourceRoot);
for (const file of files.filter((candidate) => candidate.endsWith('.tsx'))) {
  const content = await readFile(file, 'utf8');
  if (
    content.includes('@Component(') &&
    !relative(sourceRoot, file).replaceAll('\\', '/').startsWith('components/')
  ) {
    violations.push(
      `Decorated Stencil components must live under src/components/: ${relative(root, file)}.`,
    );
  }
}
const tsconfig = JSON.parse(await readFile(join(root, 'tsconfig.json'), 'utf8'));
if (!Array.isArray(tsconfig.include) || !tsconfig.include.includes('src')) {
  violations.push("tsconfig.json must include the 'src' directory.");
}
if (tsconfig.compilerOptions?.noEmit === true) {
  violations.push(
    "tsconfig.json must not set compilerOptions.noEmit=true; Stencil needs to transpile component sources. Keep 'tsc --noEmit' in the typecheck scripts instead.",
  );
}
if (Array.isArray(tsconfig.include) && tsconfig.include.includes('stencil.config.ts')) {
  violations.push(
    'stencil.config.ts must be typechecked separately through tsconfig.stencil.json.',
  );
}
const stencilConfig = await readFile(join(root, 'stencil.config.ts'), 'utf8');
if (!/srcDir\s*:\s*['\"]src['\"]/.test(stencilConfig)) {
  violations.push("stencil.config.ts must explicitly set srcDir: 'src'.");
}

// The package root is Stencil's utilities entrypoint, not a barrel for
// decorated components. Stencil's dist-custom-elements target creates
// independent, tree-shakeable component entrypoints from src/components.
const rootEntrypoint = await readFile(join(sourceRoot, 'index.ts'), 'utf8');
if (
  /from\s+['"][^'"]*components\//.test(rootEntrypoint) ||
  /export\s+\*\s+from\s+['"][^'"]*domains\//.test(rootEntrypoint)
) {
  violations.push(
    'src/index.ts must not export Stencil components; use generated dist-custom-elements component entrypoints.',
  );
}

const obsoleteRuntimeSources = [
  join(sourceRoot, 'foundations', 'tokens', 'tokens.generated.ts'),
  join(sourceRoot, 'components', 'actions', 'au-button', 'au-button.constants.mjs'),
  join(sourceRoot, 'components', 'forms', 'au-label', 'au-label.constants.mjs'),
];
for (const obsoleteSource of obsoleteRuntimeSources) {
  if (await hasExpectedKind(obsoleteSource, 'file')) {
    violations.push(
      `Unexpected legacy/generated runtime module remains: ${relative(root, obsoleteSource)}.`,
    );
  }
}

const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const runtimeDependencies = Object.keys(packageJson.dependencies ?? {});
if (!runtimeDependencies.includes('@re-code/basics')) {
  violations.push('@re-code/basics must be declared as an Aurora production dependency.');
}
// Flux and rxjs are optional peers (AC-8.FX2): an application that uses Flux installs it once, and
// an application without Flux installs nothing.
for (const packageName of ['@re-code/flux', 'rxjs']) {
  if (runtimeDependencies.includes(packageName)) {
    violations.push(
      `${packageName} must not be an Aurora production dependency; declare it as an optional peer.`,
    );
  }
  if (!packageJson.peerDependencies?.[packageName]) {
    violations.push(`${packageName} must be declared in peerDependencies.`);
  } else if (packageJson.peerDependenciesMeta?.[packageName]?.optional !== true) {
    violations.push(`${packageName} must be an optional peer (peerDependenciesMeta.optional).`);
  }
}
if (runtimeDependencies.includes('jquery')) {
  violations.push('jquery must not be an Aurora runtime dependency; use native browser APIs.');
}

const importPattern = /(?:from\s*|@use\s+|@forward\s+|import\s*\()\s*["']([^"']+)["']/g;
for (const file of files) {
  const content = await readFile(file, 'utf8');
  const currentRelative = relative(sourceRoot, file).replaceAll('\\', '/');
  const currentDomain = componentDomain(currentRelative);
  const currentLayerName = componentLayer(currentRelative);
  const currentComponent = componentName(currentRelative);
  const currentLayer = currentRelative.split('/')[0];

  for (const match of content.matchAll(importPattern)) {
    const specifier = match[1];
    if (
      specifier.startsWith('@re-code/basics/') &&
      !currentRelative.startsWith('integrations/basics/')
    ) {
      violations.push(
        `${currentRelative} must access @re-code/basics through src/integrations/basics/.`,
      );
    }
    if (
      specifier.startsWith('@re-code/flux/') &&
      !currentRelative.startsWith('integrations/flux/')
    ) {
      violations.push(
        `${currentRelative} must access @re-code/flux through src/integrations/flux/.`,
      );
    }
    if (!specifier.startsWith('.')) continue;

    const resolved = resolve(dirname(file), specifier).replaceAll('\\', '/');
    const targetRelative = relative(sourceRoot, resolved).replaceAll('\\', '/');
    const targetDomain = componentDomain(targetRelative);
    const targetComponentLayer = componentLayer(targetRelative);
    const targetComponent = componentName(targetRelative);
    const targetLayer = targetRelative.split('/')[0];

    if (currentDomain && targetDomain && currentDomain !== targetDomain) {
      if (
        targetDomain !== 'primitives' &&
        !(domainDependencies[currentDomain] ?? []).includes(targetDomain)
      ) {
        violations.push(
          `${currentRelative} imports undeclared domain '${targetDomain}'. Declare ${currentDomain} -> ${targetDomain} in src/domains/dependencies.json.`,
        );
      }
      if (!targetComponent || !isPublicComponentEntry(targetRelative)) {
        violations.push(
          `${currentRelative} must import a specific public component entrypoint, not another domain's internals (${targetRelative}).`,
        );
      }
    }

    if (
      currentDomain &&
      targetDomain &&
      targetComponent &&
      (currentDomain !== targetDomain || currentComponent !== targetComponent) &&
      !isPublicComponentEntry(targetRelative)
    ) {
      violations.push(
        `${currentRelative} must consume ${targetComponent}'s public index, not its private implementation (${targetRelative}).`,
      );
    }

    const isBasicsBridge =
      targetRelative === 'integrations/basics' || targetRelative.startsWith('integrations/basics/');
    const isFluxBridge =
      targetRelative === 'integrations/flux' || targetRelative.startsWith('integrations/flux/');
    const isSameIntegration =
      currentLayer === 'integrations' &&
      targetLayer === 'integrations' &&
      currentRelative.split('/')[1] === targetRelative.split('/')[1];

    if (['foundations', 'shared'].includes(currentLayer) && targetLayer === 'components') {
      violations.push(`${currentRelative} crosses inward into components (${targetRelative}).`);
    }
    // Foundations may consume only the narrow Basics bridge for generic value
    // validation. They must never depend on Flux or component-level behavior.
    if (['foundations', 'shared'].includes(currentLayer) && targetLayer === 'integrations') {
      if (!(currentLayer === 'foundations' && isBasicsBridge)) {
        violations.push(
          `${currentRelative} may only consume the Basics bridge from foundations (${targetRelative}).`,
        );
      }
    }
    if (currentLayer === 'integrations' && targetDomain) {
      violations.push(
        `${currentRelative} integration imports a component implementation (${targetRelative}).`,
      );
    }
    if (currentLayer === 'integrations' && targetLayer === 'integrations' && !isSameIntegration) {
      violations.push(
        `${currentRelative} integration depends on another integration (${targetRelative}).`,
      );
    }
    if (currentDomain && targetLayer === 'integrations' && !isBasicsBridge && !isFluxBridge) {
      violations.push(
        `${currentRelative} component domain depends on an undeclared integration boundary (${targetRelative}).`,
      );
    }
    if (currentLayerName === 'primitives' && targetDomain && targetDomain !== 'primitives') {
      violations.push(
        `${currentRelative} primitive cannot depend on product domain '${targetDomain}' (${targetRelative}).`,
      );
    }
    if (
      currentDomain &&
      currentDomain !== 'primitives' &&
      targetComponentLayer === 'primitives' &&
      targetComponent &&
      !isPublicComponentEntry(targetRelative)
    ) {
      violations.push(
        `${currentRelative} must consume primitive ${targetComponent} through its public entrypoint (${targetRelative}).`,
      );
    }
  }
}

if (componentCount === 0)
  violations.push('At least one Stencil component must be declared under src/components/<domain>.');

if (violations.length) {
  console.error('Architecture boundary violations:\n- ' + violations.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(
    `Architecture boundaries passed (${domainNames.length} product domains + primitives layer, ${componentCount} components, ${files.length} source files).`,
  );
}
