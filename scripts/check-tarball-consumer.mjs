// Phase 6: installs the real `npm pack` tarball into a clean temporary consumer and uses it the three
// ways a consumer does: Node ESM/CJS (the plain modules), a bundler (Vite, from the tarball's own
// contents and not from a link to the repository) and a plain `<script type="module">` page served
// statically (the CDN/script path, driven in Chromium). It also type-checks the shipped declarations
// (including the Vue types) and reads the Custom Elements Manifest. Run after `build:lib`.
//
// The install is network-free: the tarball is unpacked as `npm install` would place it, and its
// runtime `dependencies` are linked from this repository's `node_modules`. Optional peers (`@re-code/flux`,
// `rxjs`) are linked only in the control that needs them; the bundler build rejects them.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const failures = [];
const fail = (message) => failures.push(message);
const requireFromRoot = createRequire(join(root, 'package.json'));

const work = await mkdtemp(join(tmpdir(), 'aurora-tarball-'));
try {
  // 1. Pack and unpack.
  const packOutput = execFileSync('npm', ['pack', '--json', '--pack-destination', work], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [pack] = JSON.parse(packOutput);
  const consumer = join(work, 'consumer');
  const modules = join(consumer, 'node_modules');
  const installed = join(modules, '@re-code', 'aurora');
  await mkdir(installed, { recursive: true });
  execFileSync('tar', ['-xzf', join(work, pack.filename), '-C', installed, '--strip-components=1']);
  await writeFile(
    join(consumer, 'package.json'),
    JSON.stringify({ name: 'aurora-consumer', private: true, type: 'module' }),
  );
  const link = async (name, target = name) => {
    const source = join(root, 'node_modules', ...name.split('/'));
    if (!existsSync(source)) return;
    await mkdir(join(modules, ...target.split('/').slice(0, -1)), { recursive: true });
    await symlink(source, join(modules, ...target.split('/')), 'dir');
  };
  for (const dependency of Object.keys(manifest.dependencies ?? {})) await link(dependency);

  const consumerRequire = createRequire(join(consumer, 'package.json'));
  const consumerResolve = (specifier) =>
    import.meta.resolve?.(specifier, pathToFileURL(join(consumer, 'x.mjs')));

  // 2. Every export resolves to a file inside the tarball, for each condition it declares.
  const targets = (value) =>
    typeof value === 'string'
      ? [['default', value]]
      : Object.entries(value).flatMap(([condition, nested]) =>
          targets(nested).map(([, path]) => [condition, path]),
        );
  for (const [subpath, value] of Object.entries(manifest.exports)) {
    for (const [condition, path] of targets(value)) {
      if (!existsSync(join(installed, path)))
        fail(`export ${subpath} (${condition}): ${path} is not in the tarball.`);
    }
  }

  // 3. Node resolution and import of the plain modules, ESM and CJS.
  const plainImport = [
    '@re-code/aurora/tokens',
    '@re-code/aurora/theme',
    '@re-code/aurora/clipboard',
    '@re-code/aurora/observers',
    '@re-code/aurora/announcer',
    '@re-code/aurora/feedback/au-toast/service',
    ...Object.keys(manifest.exports)
      .filter((subpath) => /^\.\/.+\/constants$/.test(subpath))
      .map((subpath) => `@re-code/aurora/${subpath.slice(2)}`),
  ];
  const probe = [
    `const failed = [];`,
    `for (const specifier of ${JSON.stringify(plainImport)}) {`,
    `  try { const module = await import(specifier); if (Object.keys(module).length === 0) failed.push(specifier + ': no exports'); }`,
    `  catch (error) { failed.push(specifier + ': ' + String(error?.message ?? error).split('\\n')[0]); }`,
    `}`,
    `console.log(JSON.stringify(failed));`,
  ].join('\n');
  await writeFile(join(consumer, 'probe-esm.mjs'), probe);
  try {
    const out = execFileSync('node', ['probe-esm.mjs'], { cwd: consumer, encoding: 'utf8' });
    for (const item of JSON.parse(out.trim().split('\n').pop()))
      fail(`Node ESM import failed: ${item}`);
  } catch (error) {
    fail(`Node ESM probe crashed: ${String(error.message).split('\n')[0]}`);
  }
  try {
    const tokens = consumerRequire('@re-code/aurora/tokens');
    if (!tokens || Object.keys(tokens).length === 0)
      fail('require("@re-code/aurora/tokens") has no exports.');
    consumerRequire('@re-code/aurora');
  } catch (error) {
    fail(`CommonJS require failed: ${String(error.message).split('\n')[0]}`);
  }
  void consumerResolve;

  // 4. Custom Elements Manifest and shipped files.
  try {
    const cem = JSON.parse(await readFile(join(installed, 'dist/custom-elements.json'), 'utf8'));
    const declared = cem.modules
      .flatMap((module) => module.declarations ?? [])
      .filter((d) => d.tagName);
    if (declared.length === 0) fail('custom-elements.json declares no tags.');
    if (!declared.some((d) => d.tagName === 'au-button'))
      fail('custom-elements.json lacks au-button.');
  } catch (error) {
    fail(`custom-elements.json is unreadable: ${error.message}`);
  }
  for (const css of ['styles.css', 'utilities.css', 'themes/glass.css', 'themes/minimal.css']) {
    const size = (await stat(join(installed, 'dist', css)).catch(() => ({ size: 0 }))).size;
    if (size === 0) fail(`dist/${css} is missing or empty in the tarball.`);
  }

  // 5. Declarations: a TypeScript consumer, including the Vue types and the sidecars.
  await writeFile(
    join(consumer, 'types.ts'),
    [
      `import { AuButton } from '@re-code/aurora/actions/au-button';`,
      `import type {} from '@re-code/aurora/vue';`,
      `import * as tokens from '@re-code/aurora/tokens';`,
      `import * as theme from '@re-code/aurora/theme';`,
      `import * as clipboard from '@re-code/aurora/clipboard';`,
      `import * as dialogConstants from '@re-code/aurora/overlays/au-dialog/constants';`,
      `import * as toast from '@re-code/aurora/feedback/au-toast/service';`,
      `import { defineCustomElements } from '@re-code/aurora/loader';`,
      `export const used = [AuButton, tokens, theme, clipboard, dialogConstants, toast, defineCustomElements];`,
    ].join('\n'),
  );
  await writeFile(
    join(consumer, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        types: [],
      },
      files: ['types.ts'],
    }),
  );
  try {
    execFileSync(
      'node',
      [requireFromRoot.resolve('typescript/bin/tsc'), '-p', join(consumer, 'tsconfig.json')],
      { cwd: consumer, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    fail(
      `The declarations do not type-check for a consumer:\n${String(error.stdout ?? error.message)
        .split('\n')
        .slice(0, 8)
        .join('\n')}`,
    );
  }

  // 6. Bundler: Vite builds every component subpath, the root, the loader and the stylesheets from the
  // installed tarball, with Flux and rxjs rejected.
  const { build } = await import(pathToFileURL(requireFromRoot.resolve('vite')).href);
  const specifiers = [
    ...Object.entries(manifest.exports)
      .filter(([, value]) => typeof value?.import === 'string')
      .map(([subpath]) => subpath)
      .filter((subpath) => subpath !== './flux' && !/^\.\/icons\/(mdi|autoload)$/.test(subpath)),
  ].map((subpath) => (subpath === '.' ? '@re-code/aurora' : `@re-code/aurora/${subpath.slice(2)}`));
  await writeFile(
    join(consumer, 'main.js'),
    [
      `import '@re-code/aurora/styles.css';`,
      `import '@re-code/aurora/themes/glass.css';`,
      ...specifiers.map((specifier, index) => `import * as m${index} from '${specifier}';`),
      `globalThis.__consumer = [${specifiers.map((_, index) => `m${index}`).join(', ')}];`,
    ].join('\n'),
  );
  await writeFile(join(consumer, 'index.html'), '<script type="module" src="/main.js"></script>\n');
  try {
    const output = await build({
      root: consumer,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        {
          name: 'reject-flux',
          enforce: 'pre',
          resolveId(source) {
            if (/^(@re-code\/flux|rxjs)(\/|$)/.test(source))
              throw new Error(`${source} was rejected.`);
            return null;
          },
        },
      ],
      build: { write: false, minify: true, reportCompressedSize: false },
    });
    const bundles = Array.isArray(output) ? output : [output];
    if (!bundles.some((bundle) => bundle.output.some((item) => item.type === 'chunk')))
      fail('The Vite consumer build produced no chunk.');
  } catch (error) {
    fail(
      `The Vite consumer build from the tarball failed: ${String(error?.message ?? error).split('\n')[0]}`,
    );
  }

  // 7. CDN/script: serve the installed package statically and register the components with a plain
  // module script, then check that an element upgrades in Chromium.
  const types = {
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.html': 'text/html',
  };
  await writeFile(
    join(consumer, 'cdn.html'),
    [
      '<!doctype html><meta charset="utf-8">',
      '<link rel="stylesheet" href="/node_modules/@re-code/aurora/dist/styles.css">',
      '<script type="module" src="/node_modules/@re-code/aurora/dist/aurora/aurora.esm.js"></script>',
      '<au-button id="b" variant="primary">Save</au-button>',
    ].join('\n'),
  );
  const server = createServer((request, response) => {
    const path = join(consumer, decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (!path.startsWith(consumer) || !existsSync(path)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(response);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    const { chromium } = requireFromRoot('@playwright/test');
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/cdn.html`);
      const hydrated = await page
        .waitForFunction(
          () => {
            const element = document.getElementById('b');
            return element?.classList.contains('hydrated') && Boolean(element.shadowRoot);
          },
          null,
          { timeout: 10_000 },
        )
        .then(() => true)
        .catch(() => false);
      if (!hydrated)
        fail('CDN/script: <au-button> did not hydrate from dist/aurora/aurora.esm.js.');
      if (errors.length > 0) fail(`CDN/script: page errors: ${errors.join('; ')}`);
    } finally {
      await browser.close();
    }
  } catch (error) {
    fail(`CDN/script check could not run: ${String(error?.message ?? error).split('\n')[0]}`);
  } finally {
    server.close();
  }
  void cp;
  void readdir;
} finally {
  await rm(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`Tarball consumer check failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    'Tarball consumer verified (exports, Node ESM/CJS, types, Vue types, CEM, Vite, CDN script).',
  );
}
