import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Spec: docs/specs/phase5-step9-skeleton.md, section 5. Warnings are cached per document and the
 * document is shared by the whole file, so the warning-count criteria are in
 * `au-skeleton.warnings.spec.tsx` and `console.warn` is silenced here.
 */

type SkeletonHost = HTMLElement & { shape: string; lines: number; animation: string };

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const skeleton of Array.from(document.querySelectorAll('au-skeleton'))) skeleton.remove();
});

async function renderSkeleton(attributes = '') {
  expect(
    customElements.get('au-skeleton'),
    'au-skeleton must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-skeleton ${attributes}></au-skeleton>`);
  await result.waitForChanges();
  return { ...result, root: result.root as SkeletonHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-skeleton must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const baseOf = (root: HTMLElement): HTMLElement => {
  const bases = shadow(root).querySelectorAll('[part="base"]');
  expect(bases, 'exactly one [part=base]').toHaveLength(1);
  return bases[0] as HTMLElement;
};

const linesOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(baseOf(root).querySelectorAll<HTMLElement>('[part~="line"]'));

describe('Given au-skeleton', () => {
  it('AC-9.SK1 When rendered with no attributes, Then the host is aria-hidden with no role and no tabindex, shape and animation are reflected, and one line renders with no slot', async () => {
    const { root } = await renderSkeleton();

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root).toHaveAttribute('shape', 'text');
    expect(root).toHaveAttribute('animation', 'shimmer');
    const lines = linesOf(root);
    expect(lines).toHaveLength(1);
    expect(shadow(root).querySelector('slot')).toBeNull();
    expect(shadow(root).querySelector('[part~="line-last"]')).toBeNull();
  });

  it('AC-9.SK2 When lines is 3, Then three lines render and only the third is the last; When lines is set to 5 from code, Then five render and only the fifth is the last', async () => {
    const { root, waitForChanges } = await renderSkeleton('shape="text" lines="3"');

    let lines = linesOf(root);
    expect(lines).toHaveLength(3);
    expect(lines.map((line) => line.getAttribute('part'))).toEqual([
      'line',
      'line',
      'line line-last',
    ]);

    root.lines = 5;
    await waitForChanges();
    lines = linesOf(root);
    expect(lines).toHaveLength(5);
    expect(lines.map((line) => (line.getAttribute('part') ?? '').includes('line-last'))).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  for (const shape of ['circle', 'rect'] as const) {
    it(`AC-9.SK3 When shape is ${shape} and lines is 4, Then the base has skeleton--${shape} and no line child`, async () => {
      const { root } = await renderSkeleton(`shape="${shape}" lines="4"`);

      expect(baseOf(root)).toHaveClass(`skeleton--${shape}`);
      expect(linesOf(root)).toHaveLength(0);
    });
  }

  it('AC-9.SK4 When the host is written with aria-hidden="false" and role="status" before load, Then aria-hidden is "true" after render, and a consumer write is undone by the next render', async () => {
    const { root, waitForChanges } = await renderSkeleton('aria-hidden="false" role="status"');

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveAttribute('role', 'status');

    root.setAttribute('aria-hidden', 'false');
    root.lines = 2;
    await waitForChanges();
    expect(root).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-9.SK5 When animation is none, Then the base is skeleton--static and not skeleton--shimmer; When shimmer, the reverse', async () => {
    const none = await renderSkeleton('animation="none"');
    expect(baseOf(none.root)).toHaveClass('skeleton--static');
    expect(baseOf(none.root)).not.toHaveClass('skeleton--shimmer');

    const shimmer = await renderSkeleton('animation="shimmer"');
    expect(baseOf(shimmer.root)).toHaveClass('skeleton--shimmer');
    expect(baseOf(shimmer.root)).not.toHaveClass('skeleton--static');
  });
});
