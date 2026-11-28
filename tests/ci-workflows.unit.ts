import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Spec: docs/specs/ci-pages-deploy.md. Text checks: no YAML parser is a dependency. */
const root = resolve(import.meta.dirname, '..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');
const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };

const load = (name: string): string => {
  const path = `.github/workflows/${name}`;
  return existsSync(resolve(root, path)) ? read(path) : '';
};
const ci = load('ci.yml');
const pages = load('pages.yml');

/** The text of the top-level block `key:` (lines indented under it). */
const block = (yaml: string, key: string): string => {
  const match = new RegExp(`^${key}:[^\\n]*\\n((?:[ \\t]+[^\\n]*\\n|\\n)*)`, 'm').exec(yaml);
  return match?.[0] ?? '';
};
const compact = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
const npmScripts = (yaml: string): string[] =>
  [...yaml.matchAll(/npm run ([\w:-]+)/g)].map((m) => m[1] as string);
const usesList = (yaml: string): string[] =>
  [...yaml.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1] as string);

describe('ci.yml', () => {
  it('AC-CI1 runs on pull_request and on push to main only', () => {
    const on = block(ci, 'on');
    expect(on).toContain('pull_request:');
    expect(on).toMatch(/push:\s*\n\s+branches:\s*\[main\]/);
    expect(on).not.toMatch(/push:\s*\n\s*\S+:\s*\n(?!\s+branches)/);
  });

  it('AC-CI2 has contents: read as its only permission, and no job widens it', () => {
    expect(compact(block(ci, 'permissions'))).toEqual(['permissions:', 'contents: read']);
    expect(block(ci, 'jobs')).not.toMatch(/^\s+permissions:/m);
  });

  it('AC-CI3 cancels obsolete runs per workflow and ref', () => {
    const concurrency = block(ci, 'concurrency');
    expect(concurrency).toContain('${{ github.workflow }}');
    expect(concurrency).toContain('${{ github.ref }}');
    expect(concurrency).toContain('cancel-in-progress: true');
  });

  it('AC-CI4 uses a supported Node, the npm cache and npm ci', () => {
    expect(ci).toMatch(/node-version: '?22\.12'?/);
    expect(ci).toContain('cache: npm');
    expect(ci).toContain('npm ci');
    expect(ci).not.toMatch(/npm install\b/);
  });

  it('AC-CI5 runs check, installs Chromium, then runs e2e without duplicating either', () => {
    const scripts = npmScripts(ci);
    expect(scripts.filter((s) => s === 'check')).toHaveLength(1);
    expect(scripts.filter((s) => s === 'test:e2e')).toHaveLength(1);
    expect(ci).toContain('npx playwright install --with-deps chromium');
    expect(ci.indexOf('npx playwright install')).toBeLessThan(ci.indexOf('npm run test:e2e'));
    expect(pkg.scripts.check).not.toContain('test:e2e');
  });

  it('AC-CI6 uploads playwright-report and test-results when the run fails', () => {
    expect(ci).toContain('actions/upload-artifact@');
    expect(ci).toMatch(/if: \$\{\{ failure\(\) \}\}/);
    expect(ci).toContain('playwright-report/');
    expect(ci).toContain('test-results/');
  });

  it('AC-CI7 only runs npm scripts that exist in package.json', () => {
    expect(npmScripts(ci).length).toBeGreaterThan(0);
    for (const script of npmScripts(ci)) expect(pkg.scripts, script).toHaveProperty(script);
  });
});

describe('pages.yml', () => {
  it('AC-PG1 runs on push to main and workflow_dispatch', () => {
    const on = block(pages, 'on');
    expect(on).toMatch(/push:\s*\n\s+branches:\s*\[main\]/);
    expect(on).toContain('workflow_dispatch:');
    expect(on).not.toContain('pull_request');
  });

  it('AC-PG2 has the Pages permissions and nothing else', () => {
    expect(compact(block(pages, 'permissions')).sort()).toEqual(
      ['contents: read', 'id-token: write', 'pages: write', 'permissions:'].sort(),
    );
  });

  it('AC-PG3 deploys to the github-pages environment with the pages concurrency, not cancelling', () => {
    expect(pages).toContain('environment:');
    expect(pages).toContain('name: github-pages');
    expect(pages).toContain('${{ steps.deployment.outputs.page_url }}');
    const concurrency = block(pages, 'concurrency');
    expect(concurrency).toContain('group: pages');
    expect(concurrency).toContain('cancel-in-progress: false');
  });

  it('AC-PG4 builds Storybook and publishes storybook-static with the official Pages actions', () => {
    expect(npmScripts(pages)).toContain('build-storybook');
    for (const script of npmScripts(pages)) expect(pkg.scripts, script).toHaveProperty(script);
    expect(pages).toMatch(/uses: actions\/configure-pages@/);
    expect(pages).toMatch(/uses: actions\/upload-pages-artifact@/);
    expect(pages).toMatch(/uses: actions\/deploy-pages@/);
    expect(pages).toMatch(/path: storybook-static\/?\s*$/m);
    expect(pages).toContain('id: deployment');
  });

  it('AC-PG5 pins official actions by major version and holds no secret', () => {
    for (const workflow of [ci, pages]) {
      const uses = usesList(workflow);
      expect(uses.length).toBeGreaterThan(0);
      for (const action of uses) expect(action).toMatch(/^actions\/[\w-]+@v\d+$/);
      expect(workflow).not.toMatch(/secrets\.|ghp_|NPM_TOKEN|NODE_AUTH_TOKEN/);
    }
  });

  it('AC-PG6 has a subpath check script that package.json can run', () => {
    expect(existsSync(resolve(root, 'scripts/check-pages-subpath.mjs'))).toBe(true);
    expect(pkg.scripts['check:pages']).toContain('check-pages-subpath.mjs');
  });
});
