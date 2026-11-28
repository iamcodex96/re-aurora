import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  lazyEntryCacheKey,
  lazyEntryCachePlugin,
} from '../../scripts/lib/vitest-lazy-entry-cache.mjs';

/**
 * Roadmap Phase 2: component specs must survive a new component. Vitest caches the transform of the
 * Stencil lazy loader by file content, but that transform expands `import('./${name}.entry.js')`
 * into a map of the entry files that existed at the time. A rebuild that only adds entries leaves
 * the loader byte-identical, so the stale map is reused and the new entry is "an unknown variable
 * dynamic import" (the spec then times out). The guard adds the entry listing to the cache key.
 */
const root = resolve(import.meta.dirname, '../..');
const loaderSource = 'export const load = (n) => import(`./${n}.entry.js`);\n';
const loaderId = '/pkg/dist/aurora/p-loader.js';
const listing =
  (...names: string[]) =>
  (): string[] =>
    names;

describe('Given the lazy-entry cache key', () => {
  it('AC-4.1 When a rebuild adds an entry beside an unchanged loader, Then the key changes', () => {
    const before = lazyEntryCacheKey(
      { id: loaderId, sourceCode: loaderSource },
      listing('p-a.entry.js'),
    );
    const after = lazyEntryCacheKey(
      { id: loaderId, sourceCode: loaderSource },
      listing('p-a.entry.js', 'p-b.entry.js'),
    );
    expect(before).toEqual(expect.any(String));
    expect(after).toEqual(expect.any(String));
    expect(after).not.toBe(before);
  });

  it('AC-4.2 When the same entries are listed in another order, Then the key is the same', () => {
    const one = lazyEntryCacheKey(
      { id: loaderId, sourceCode: loaderSource },
      listing('p-a.entry.js', 'p-b.entry.js'),
    );
    const two = lazyEntryCacheKey(
      { id: loaderId, sourceCode: loaderSource },
      listing('p-b.entry.js', 'p-a.entry.js'),
    );
    expect(two).toBe(one);
  });

  it('AC-4.3 When a module does not load entry files, Then it adds nothing to its key', () => {
    expect(
      lazyEntryCacheKey(
        { id: '/pkg/src/anything.ts', sourceCode: 'export const x = 1;\n' },
        listing('p-a.entry.js'),
      ),
    ).toBeUndefined();
  });

  it('AC-4.4 When the plugin is configured, Then it registers the key generator with Vitest', () => {
    const plugin = lazyEntryCachePlugin();
    const generators: unknown[] = [];
    plugin.configureVitest({ defineCacheKeyGenerator: (callback) => generators.push(callback) });
    expect(generators).toHaveLength(1);
    expect(typeof generators[0]).toBe('function');
  });
});

describe('Given the Vitest configuration', () => {
  it('AC-4.5 When read, Then the component project registers the lazy-entry cache guard', () => {
    const source = readFileSync(resolve(root, 'vitest.config.mts'), 'utf8');
    expect(source).toMatch(/lazyEntryCachePlugin/);
    expect(source).toMatch(
      /plugins\s*:\s*\[\s*lazyEntryCachePlugin\(\)\s*\]\s*,\s*test\s*:\s*\{\s*name\s*:\s*'component'/,
    );
  });
});

describe('Given a Vitest run that reuses the module cache', () => {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0))
      rmSync(directory, { recursive: true, force: true });
  });

  const write = (directory: string, path: string, content: string): void => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const run = (directory: string, entry: string): void => {
    const result = spawnSync(
      'npx',
      ['vitest', 'run', '--root', directory, '--config', join(directory, 'vitest.config.mjs')],
      { cwd: root, env: { ...process.env, LAZY_ENTRY: entry }, encoding: 'utf8' },
    );
    if (result.status !== 0) throw new Error(`${result.stdout}\n${result.stderr}`);
  };

  it('AC-4.6 When a new entry is added beside an unchanged loader, Then the next run loads it', () => {
    const directory = mkdtempSync(join(tmpdir(), 'aurora-lazy-entry-'));
    directories.push(directory);
    const guard = pathToFileURL(resolve(root, 'scripts/lib/vitest-lazy-entry-cache.mjs')).href;
    write(
      directory,
      'vitest.config.mjs',
      `import { lazyEntryCachePlugin } from '${guard}';
export default {
  plugins: [lazyEntryCachePlugin()],
  test: { globals: true, fsModuleCache: true, fsModuleCachePath: ${JSON.stringify(join(directory, 'cache'))}, include: ['spec/*.test.js'] },
};
`,
    );
    write(directory, 'dist/aurora/p-loader.js', loaderSource);
    write(directory, 'dist/aurora/p-a.entry.js', "export default 'p-a';\n");
    write(
      directory,
      'spec/lazy.test.js',
      `import { load } from '../dist/aurora/p-loader.js';
test('loads the requested entry', async () => {
  expect((await load(process.env.LAZY_ENTRY)).default).toBe(process.env.LAZY_ENTRY);
});
`,
    );
    run(directory, 'p-a');

    write(directory, 'dist/aurora/p-b.entry.js', "export default 'p-b';\n");
    expect(() => run(directory, 'p-b')).not.toThrow();
  }, 60_000);
});
