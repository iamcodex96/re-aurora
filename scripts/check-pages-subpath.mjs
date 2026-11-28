// Serves storybook-static under /<repo>/ (as GitHub Pages does for a project site) and checks that
// the pages, the story index and every asset they reference resolve with that prefix.
import { cp, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const repo = process.env.PAGES_REPO ?? 're-aurora';
const prefix = `/${repo}/`;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const staticDir = resolve(root, 'storybook-static');
try {
  await stat(join(staticDir, 'index.html'));
} catch {
  console.error('storybook-static/index.html is missing. Run npm run build-storybook first.');
  process.exit(1);
}

const site = await mkdtemp(join(tmpdir(), 'aurora-pages-'));
await cp(staticDir, join(site, repo), { recursive: true });

const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
  const target = normalize(join(site, path.endsWith('/') ? `${path}index.html` : path));
  if (!target.startsWith(site)) return response.writeHead(403).end();
  try {
    const body = await readFile(target);
    response.writeHead(200, {
      'content-type': types[extname(target)] ?? 'application/octet-stream',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end('not found');
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const errors = [];
const seen = new Set();

async function fetchOk(path, from) {
  if (seen.has(path)) return undefined;
  seen.add(path);
  const response = await fetch(origin + path);
  if (!response.ok) {
    errors.push(`${path} -> ${response.status}${from ? ` (referenced by ${from})` : ''}`);
    return undefined;
  }
  return response;
}

/** Resolves a reference found in a document at `base` and fails on root-absolute ones. */
function resolveRef(ref, base) {
  // Template literals inside inline scripts (`${doc}`) are not references.
  if (/^(data:|https?:|mailto:|#)/.test(ref) || /[${}]/.test(ref)) return undefined;
  if (ref.startsWith('/') && !ref.startsWith(prefix)) {
    errors.push(`root-absolute reference ${ref} in ${base} breaks under ${prefix}`);
    return undefined;
  }
  return new URL(ref, origin + base).pathname;
}

async function checkDocument(path) {
  const response = await fetchOk(path);
  if (!response) return;
  const html = await response.text();
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    const target = resolveRef(match[1], path);
    if (target) await fetchOk(target, path);
  }
}

await checkDocument(prefix);
await checkDocument(`${prefix}iframe.html`);

const indexResponse = await fetchOk(`${prefix}index.json`);
if (indexResponse) {
  const index = await indexResponse.json();
  const entries = Object.values(index.entries ?? {});
  if (entries.length === 0) errors.push('index.json has no entries');
  if (!entries.some((entry) => /introduction/i.test(entry.title ?? entry.id))) {
    errors.push('index.json has no Introduction (landing) entry');
  }
}

// Scripts and stylesheets import further chunks relatively: follow what the entry modules reference.
for (const path of [...seen].filter((p) => p.endsWith('.js'))) {
  const source = await (await fetch(origin + path)).text();
  for (const match of source.matchAll(
    /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+\.(?:js|css))["']/g,
  )) {
    const target = new URL(match[1], origin + path).pathname;
    await fetchOk(target, path);
  }
}

server.close();
await rm(site, { recursive: true, force: true });

if (errors.length > 0) {
  console.error(
    `Pages subpath check failed (${prefix}):\n${errors.map((e) => `- ${e}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`Pages subpath check passed under ${prefix} (${seen.size} resources).`);
