import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Phase 5 rollout, Step 0 (Housekeeping): repository hygiene criteria.
 * Each test is named after its acceptance criterion in docs/ROADMAP.md.
 */
const root = resolve(import.meta.dirname, '..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');
const tracked = (): string[] =>
  execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
const manifest = JSON.parse(read('package.json')) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  exports: Record<string, unknown>;
};

describe('Step 0 — Housekeeping', () => {
  it('AC-1 Given the repository, When tracked files are listed, Then no *.patch file or test-results/ artefact is tracked', () => {
    const offenders = tracked().filter(
      (file) => file.endsWith('.patch') || file.startsWith('test-results/'),
    );
    expect(offenders).toEqual([]);
  });

  it('AC-2 Given .gitignore, When read, Then it ignores test-results/ and *.patch', () => {
    const lines = read('.gitignore').split('\n');
    expect(lines).toContain('test-results/');
    expect(lines).toContain('*.patch');
  });

  it('AC-3 Given src/integrations/basics, When tracked files are listed, Then no compiled .js or .d.ts sits beside the .ts sources', () => {
    const offenders = tracked().filter((file) =>
      /^src\/integrations\/basics\/.+\.(js|d\.ts)$/.test(file),
    );
    expect(offenders).toEqual([]);
    expect(read('.gitignore')).toContain('src/integrations/basics/*.js');
    expect(read('.gitignore')).toContain('src/integrations/basics/*.d.ts');
  });

  it('AC-4 Given the Flux peer dependency, When rxjs is declared, Then it stays only because Flux requires it, with the reason documented', () => {
    expect(manifest.dependencies['@re-code/flux']).toBeDefined();
    const flux = JSON.parse(read('node_modules/@re-code/flux/package.json')) as {
      peerDependencies?: Record<string, string>;
    };
    expect(Boolean(flux.peerDependencies?.rxjs)).toBe(Boolean(manifest.dependencies.rxjs));
  });

  it('AC-5 Given ci.yml, When read, Then it uses npm ci with npm caching and never npm install', () => {
    const ci = read('.github/workflows/ci.yml');
    expect(ci).toContain('npm ci');
    expect(ci).not.toMatch(/npm install/);
    expect(ci).toMatch(/cache:\s*npm/);
  });

  it('AC-6 Given ci.yml, When read, Then Playwright runs in its own job separate from validation', () => {
    const ci = read('.github/workflows/ci.yml');
    const jobs =
      ci
        .split(/^jobs:\n/m)[1]
        ?.split(/^ {2}(?=[\w-]+:\n)/m)
        .filter(Boolean) ?? [];
    expect(jobs.length).toBeGreaterThanOrEqual(2);
    const e2e = jobs.filter((job) => /playwright/i.test(job));
    expect(e2e).toHaveLength(1);
    expect(e2e[0]).not.toContain('npm run check');
  });

  it('AC-7 Given the manifest, When audit-relevant dev tools are read, Then eslint and typescript-eslint are at the audit-clean versions', () => {
    const atLeast = (version: string, min: string): boolean => {
      const a = version.split('.').map(Number);
      const b = min.split('.').map(Number);
      for (let i = 0; i < 3; i += 1)
        if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
      return true;
    };
    expect(atLeast(manifest.devDependencies['eslint'] ?? '0.0.0', '10.15.0')).toBe(true);
    expect(atLeast(manifest.devDependencies['typescript-eslint'] ?? '0.0.0', '8.73.0')).toBe(true);
    expect(manifest.devDependencies['eslint']).toMatch(/^\d/);
  });

  it('AC-8 Given package exports, When component entries are listed, Then each au-* component has exactly one export path', () => {
    const entries = Object.keys(manifest.exports).filter((key) => /\/?au-[a-z]+$/.test(key));
    const byComponent = new Map<string, string[]>();
    for (const key of entries) {
      const name = key.split('/').pop() as string;
      byComponent.set(name, [...(byComponent.get(name) ?? []), key]);
    }
    expect(byComponent.size).toBeGreaterThan(0);
    for (const [name, keys] of byComponent)
      expect({ name, keys: keys.length }).toEqual({ name, keys: 1 });
  });

  it('AC-9 Given the root directory, When listed, Then no stray *.patch file exists', () => {
    expect(readdirSync(root).filter((file) => file.endsWith('.patch'))).toEqual([]);
  });
});
