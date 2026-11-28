// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Play } from '@lucide/icons';
import {
  getRegisteredIcon,
  registerIcons,
  unregisterIcons,
} from '../../src/foundations/icons/icon-registry';
import { registerLucideIcons } from '../../src/foundations/icons/register-lucide-icons';

/**
 * Spec: docs/specs/phase5-step8-foundations.md, section 8 (IC-D3, IC-D5). Task 19 covers AC-8.IC7,
 * AC-8.IC9 and the autoload half of AC-8.IC4.
 */
const HOOK_KEY = Symbol.for('@re-code/aurora/icon-autoload@1');
const scope = globalThis as typeof globalThis & { [key: symbol]: unknown };

afterEach(() => {
  delete scope[HOOK_KEY];
  unregisterIcons('play', 'x');
  vi.resetModules();
});

describe('Given registerLucideIcons (AC-8.IC7)', () => {
  it('AC-8.IC7 Given Play from @lucide/icons, When registerLucideIcons(Play) is called, Then getRegisteredIcon("play") returns a definition with the same node', () => {
    expect(getRegisteredIcon('play')).toBeUndefined();

    registerLucideIcons(Play);

    const definition = getRegisteredIcon('play');
    expect(definition).toBeDefined();
    expect(definition?.node).toBe(Play.node);
    expect(definition?.name).toBe('play');
  });

  it('AC-8.IC7 Given data without a node, When it is passed, Then TypeError is thrown and nothing is registered', () => {
    expect(() => registerLucideIcons({ name: 'x' } as never)).toThrow(TypeError);
    expect(getRegisteredIcon('x')).toBeUndefined();
  });

  it('AC-8.IC7 Given data without a string name, When it is passed, Then TypeError is thrown and nothing is registered', () => {
    expect(() => registerLucideIcons({ node: Play.node } as never)).toThrow(TypeError);
    expect(() => registerLucideIcons({ name: 7, node: Play.node } as never)).toThrow(TypeError);
    expect(getRegisteredIcon('play')).toBeUndefined();
  });

  it('AC-8.IC7 Given one valid and one invalid icon, When both are passed, Then TypeError is thrown and the valid one is not registered either', () => {
    expect(() => registerLucideIcons(Play, { name: 'x' } as never)).toThrow(TypeError);
    expect(getRegisteredIcon('play')).toBeUndefined();
  });

  it('AC-8.IC7 Given an explicit registration under the same name, When registerLucideIcons runs, Then the later call replaces it like registerIcons does', () => {
    const explicit = { size: 24, node: [['path', { d: 'M1 1' }]] } as const;
    registerIcons({ name: 'play', data: explicit as never });
    registerLucideIcons(Play);
    expect(getRegisteredIcon('play')?.node).toBe(Play.node);
  });
});

describe('Given enableIconAutoload (AC-8.IC9, AC-8.IC4)', () => {
  it('AC-8.IC9 Given the module is only imported, When the global is read, Then no hook is installed (no side effect at import)', async () => {
    await import('../../src/foundations/icons/autoload');
    expect(scope[HOOK_KEY]).toBeUndefined();
  });

  it('AC-8.IC9 Given enableIconAutoload() was called through one module instance, When a second instance is imported after vi.resetModules(), Then it sees the same hook under Symbol.for("@re-code/aurora/icon-autoload@1")', async () => {
    const first = await import('../../src/foundations/icons/autoload');
    first.enableIconAutoload();
    const hook = scope[HOOK_KEY];
    expect(hook).toBeDefined();

    vi.resetModules();
    const second = await import('../../src/foundations/icons/autoload');
    expect(second).not.toBe(first);
    expect(second.isIconAutoloadEnabled()).toBe(true);
    second.enableIconAutoload();
    expect(scope[HOOK_KEY]).toBe(hook);
  });

  it('AC-8.IC4 Given enableIconAutoload() is called twice, When the hook is read, Then one hook is installed and it resolves a Lucide importer by slug', async () => {
    const { enableIconAutoload } = await import('../../src/foundations/icons/autoload');
    enableIconAutoload();
    const hook = scope[HOOK_KEY] as { resolve(slug: string): unknown };
    enableIconAutoload();
    expect(scope[HOOK_KEY]).toBe(hook);
    expect(typeof hook.resolve('play')).toBe('function');
    expect(hook.resolve('not-a-lucide-icon')).toBeUndefined();
  });
});
