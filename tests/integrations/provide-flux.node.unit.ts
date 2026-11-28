// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** AC-8.FX6 (spec phase5-step8-foundations, section 3.4). */
const root = resolve(import.meta.dirname, '../..');
const providePath = 'src/integrations/flux/provide.ts';

describe('Given src/integrations/flux/provide.ts', () => {
  it('AC-8.FX6 When it is scanned, Then it names no @re-code/flux or rxjs module specifier', () => {
    const source = readFileSync(resolve(root, providePath), 'utf8');
    const specifiers = [
      ...source.matchAll(
        /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(['"`])([^'"`]+)\1/g,
      ),
    ].map((match) => match[2] ?? '');
    expect(specifiers.length).toBeGreaterThan(0);
    expect(
      specifiers.filter((specifier) => /^(@re-code\/flux|rxjs)(\/|$)/.test(specifier)),
    ).toEqual([]);
  });

  it('AC-8.FX6 When it is imported in node, Then no global is touched', async () => {
    const before = Reflect.ownKeys(globalThis);
    const module = await import('../../src/integrations/flux/provide');
    expect(Reflect.ownKeys(globalThis)).toEqual(before);
    expect(Object.keys(module).sort()).toEqual(['FLUX_RUNTIME_KEY', 'provideFlux']);
    expect(module.FLUX_RUNTIME_KEY).toBe(Symbol.for('@re-code/aurora/flux-runtime@1'));
  });

  it('AC-8.FX6 When provideFlux is called with an invalid argument, Then it throws TypeError and touches no global', async () => {
    const { provideFlux } = await import('../../src/integrations/flux/provide');
    const before = Reflect.ownKeys(globalThis);
    expect(() => provideFlux({} as never)).toThrow(TypeError);
    expect(() => provideFlux({ core: {}, dom: {} } as never)).toThrow(TypeError);
    expect(() => provideFlux({ core: { MotionPreferences: class {} }, dom: {} } as never)).toThrow(
      TypeError,
    );
    expect(() => provideFlux({ core: {}, dom: { animate: () => undefined } } as never)).toThrow(
      TypeError,
    );
    expect(Reflect.ownKeys(globalThis)).toEqual(before);
  });
});
