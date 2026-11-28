// A throwaway Vite consumer of the built package (spec phase5-step8-foundations, task 10). It uses
// the Vite of the devDependencies, a temporary directory under the OS temp folder, and the repository
// (its `dist/` through the package `exports`) linked as `node_modules/@re-code/aurora`. A resolver
// plugin can reject specifiers, which proves that a bundle needs none of them.
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const gzipSize = (content) => gzipSync(content, { level: 9 }).length;

export function formatBytes(bytes) {
  return `${bytes.toLocaleString('en-US')} B`;
}

/**
 * Builds a consumer that imports every module in `imports` and keeps them all from tree-shaking, or,
 * when `entry` is given, one whose entry module is exactly that source (it can import the package and
 * `@lucide/icons`, both linked into the temporary `node_modules`). Resolves with `{ files, totalBytes,
 * totalGzip }`, where each file is `{ name, type, bytes, gzip, source, isEntry, imports, moduleIds }`
 * (`source` is the text of chunks and CSS, undefined for binary assets; `imports` are a chunk's static
 * imports and `moduleIds` the source modules bundled into it). Rejects with an error that names the
 * specifier when the build resolves one that `rejectSpecifiers` matches.
 *
 * @param {{ root: string, imports?: string[], entry?: string, rejectSpecifiers?: RegExp[], minify?: boolean }} options
 */
export async function buildConsumer({
  root,
  imports = [],
  entry: entrySource,
  rejectSpecifiers = [],
  minify = true,
}) {
  // Vite comes from the repository's devDependencies, not from the temporary directory.
  const { build } = await import(
    pathToFileURL(createRequire(join(root, 'package.json')).resolve('vite')).href
  );
  const directory = await mkdtemp(join(tmpdir(), 'aurora-consumer-'));
  try {
    await mkdir(join(directory, 'node_modules', '@re-code'), { recursive: true });
    await mkdir(join(directory, 'node_modules', '@lucide'), { recursive: true });
    await symlink(root, join(directory, 'node_modules', '@re-code', 'aurora'), 'dir');
    await symlink(
      join(root, 'node_modules', '@lucide', 'icons'),
      join(directory, 'node_modules', '@lucide', 'icons'),
      'dir',
    ).catch(() => undefined);
    const entry =
      entrySource ??
      [
        ...imports.map((specifier, index) => `import * as m${index} from '${specifier}';`),
        `globalThis.__consumer = [${imports.map((_, index) => `m${index}`).join(', ')}];`,
      ].join('\n');
    await writeFile(
      join(directory, 'index.html'),
      '<script type="module" src="/main.js"></script>\n',
    );
    await writeFile(join(directory, 'main.js'), `${entry}\n`);

    const rejectPlugin = {
      name: 'aurora-consumer-reject',
      enforce: 'pre',
      resolveId(source) {
        if (rejectSpecifiers.some((pattern) => pattern.test(source)))
          throw new Error(`${source} was rejected by the consumer build.`);
        return null;
      },
    };
    const output = await build({
      root: directory,
      configFile: false,
      logLevel: 'silent',
      plugins: [rejectPlugin],
      build: { write: false, minify, reportCompressedSize: false, emptyOutDir: false },
    });
    const bundles = Array.isArray(output) ? output : [output];
    const files = [];
    for (const bundle of bundles) {
      for (const item of bundle.output) {
        const content = item.type === 'chunk' ? item.code : item.source;
        const buffer = typeof content === 'string' ? Buffer.from(content) : Buffer.from(content);
        files.push({
          name: item.fileName,
          type: item.type,
          bytes: buffer.length,
          gzip: gzipSize(buffer),
          source: typeof content === 'string' ? content : undefined,
          isEntry: item.type === 'chunk' && item.isEntry,
          imports: item.type === 'chunk' ? item.imports : [],
          moduleIds: item.type === 'chunk' ? item.moduleIds : [],
        });
      }
    }
    return {
      files,
      totalBytes: files.reduce((sum, file) => sum + file.bytes, 0),
      totalGzip: files.reduce((sum, file) => sum + file.gzip, 0),
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
