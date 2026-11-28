import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Spec: docs/specs/phase5-step9-progress-spinner.md, section 6. Warnings are cached per document and
 * the document is shared by the whole file, so the warning-count criteria are in
 * `au-progress.warnings.spec.tsx` and `au-progress.missing-label.spec.tsx`; `console.warn` is
 * silenced here. Every readout fixture sits in a `lang="en"` wrapper (PG-D8).
 */

type ProgressHost = HTMLElement & {
  label?: string;
  hideLabel: boolean;
  value?: number | undefined;
  max?: number;
  valueText?: string;
  showValue: boolean;
  size: string;
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const progress of Array.from(document.querySelectorAll('au-progress'))) progress.remove();
});

async function renderProgress(attributes = '', wrapper = '<div lang="en">%</div>') {
  expect(
    customElements.get('au-progress'),
    'au-progress must be a registered custom element',
  ).toBeDefined();
  const result = await render(wrapper.replace('%', `<au-progress ${attributes}></au-progress>`));
  await result.waitForChanges();
  const root = (result.root as HTMLElement).matches('au-progress')
    ? (result.root as ProgressHost)
    : ((result.root as HTMLElement).querySelector('au-progress') as ProgressHost);
  return { ...result, root };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-progress must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const progressOf = (root: HTMLElement): HTMLProgressElement => {
  const bars = shadow(root).querySelectorAll('progress[part="progress"]');
  expect(bars, 'exactly one progress[part=progress]').toHaveLength(1);
  return bars[0] as HTMLProgressElement;
};

const baseOf = (root: HTMLElement): HTMLElement => {
  const bases = shadow(root).querySelectorAll('[part="base"]');
  expect(bases, 'exactly one [part=base]').toHaveLength(1);
  return bases[0] as HTMLElement;
};

const labelOf = (root: HTMLElement): HTMLLabelElement | null =>
  shadow(root).querySelector('label[part="label"]');

const readoutOf = (root: HTMLElement): HTMLElement | null =>
  shadow(root).querySelector('[part="value"]');

const text = (element: Element | null): string => (element?.textContent ?? '').trim();

describe('Given au-progress', () => {
  it('AC-9.PG1 When rendered with a label and a value, Then the host has no role, tabindex or aria-*, the size is reflected, and the shadow root holds one labelled native progress', async () => {
    const { root } = await renderProgress('label="Upload" value="40"');

    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);
    expect(root).toHaveAttribute('size', 'medium');

    const bar = progressOf(root);
    expect(bar.id).toBe('progress');
    expect(bar).toHaveAttribute('max', '100');
    expect(bar).toHaveAttribute('value', '40');
    for (const name of ['role', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax']) {
      expect(bar.hasAttribute(name), name).toBe(false);
    }
    const label = labelOf(root);
    expect(shadow(root).querySelectorAll('label')).toHaveLength(1);
    expect(label).toHaveAttribute('for', 'progress');
    expect(text(label)).toBe('Upload');
    expect(readoutOf(root)).toBeNull();
  });

  it('AC-9.PG2 When there is no value, Then the progress has no value attribute and the base is indeterminate; When value is set to 0, Then value="0" and the class is gone; When it is set to undefined, Then the attribute is removed', async () => {
    const { root, waitForChanges } = await renderProgress('label="Loading"');

    expect(progressOf(root).hasAttribute('value')).toBe(false);
    expect(baseOf(root)).toHaveClass('progress--indeterminate');

    root.value = 0;
    await waitForChanges();
    expect(progressOf(root)).toHaveAttribute('value', '0');
    expect(baseOf(root)).not.toHaveClass('progress--indeterminate');

    root.value = undefined;
    await waitForChanges();
    expect(progressOf(root).hasAttribute('value')).toBe(false);
    expect(baseOf(root)).toHaveClass('progress--indeterminate');
  });

  it('AC-9.PG3 When hide-label is set, Then there is no label element and no header and the progress is named by aria-label (trimmed); When it is removed, Then the label reads Upload and aria-label is gone', async () => {
    const { root, waitForChanges } = await renderProgress(
      'label="  Upload  " hide-label value="10"',
    );

    expect(labelOf(root)).toBeNull();
    expect(shadow(root).querySelector('[part="header"]')).toBeNull();
    expect(progressOf(root)).toHaveAttribute('aria-label', 'Upload');

    root.hideLabel = false;
    await waitForChanges();
    expect(text(labelOf(root))).toBe('Upload');
    expect(labelOf(root)).toHaveAttribute('for', 'progress');
    expect(progressOf(root).hasAttribute('aria-label')).toBe(false);
  });

  it('AC-9.PG3 When the host has aria-label="Other", Then it is not forwarded to the progress, with or without a visible label', async () => {
    const visible = await renderProgress('label="Upload" value="10" aria-label="Other"');
    expect(progressOf(visible.root).hasAttribute('aria-label')).toBe(false);
    expect(text(labelOf(visible.root))).toBe('Upload');

    const hidden = await renderProgress('label="Upload" hide-label value="10" aria-label="Other"');
    expect(progressOf(hidden.root)).toHaveAttribute('aria-label', 'Upload');
  });

  it('AC-9.PG4 When value is 150 of 100 with show-value, Then the progress is clamped to 100 and the aria-hidden readout reads 100%', async () => {
    const { root } = await renderProgress('label="Upload" value="150" max="100" show-value');

    expect(progressOf(root)).toHaveAttribute('value', '100');
    const readout = readoutOf(root);
    expect(readout).toHaveAttribute('aria-hidden', 'true');
    expect(text(readout)).toBe('100%');
  });

  it('AC-9.PG4 When value is 3 of 4 with show-value, Then the readout reads 75%', async () => {
    const { root } = await renderProgress('label="Upload" value="3" max="4" show-value');

    expect(progressOf(root)).toHaveAttribute('max', '4');
    expect(text(readoutOf(root))).toBe('75%');
  });

  it('AC-9.PG5 When value-text is given with surrounding spaces, Then aria-valuetext is trimmed and the readout shows it', async () => {
    const { root } = await renderProgress(
      'label="Steps" value="2" max="5" value-text="  2 of 5 steps  " show-value',
    );

    expect(progressOf(root)).toHaveAttribute('aria-valuetext', '2 of 5 steps');
    expect(text(readoutOf(root))).toBe('2 of 5 steps');
  });

  it('AC-9.PG5 When value-text is blank, Then there is no aria-valuetext and the readout shows the percent', async () => {
    const { root } = await renderProgress(
      'label="Steps" value="2" max="5" value-text="   " show-value',
    );

    expect(progressOf(root).hasAttribute('aria-valuetext')).toBe(false);
    expect(text(readoutOf(root))).toBe('40%');
  });

  it('AC-9.PG5 When an indeterminate bar has a value-text and show-value, Then aria-valuetext and the readout show it; without value-text there is no readout', async () => {
    const withText = await renderProgress('label="Run" value-text="Preparing…" show-value');
    expect(progressOf(withText.root).hasAttribute('value')).toBe(false);
    expect(progressOf(withText.root)).toHaveAttribute('aria-valuetext', 'Preparing…');
    expect(text(readoutOf(withText.root))).toBe('Preparing…');

    const without = await renderProgress('label="Run" show-value');
    expect(readoutOf(without.root)).toBeNull();
  });

  it('AC-9.PG6 When value, max, label, value-text, show-value, hide-label and size change from code, Then the component dispatches no event', async () => {
    const { root, waitForChanges } = await renderProgress('label="Upload" value="10"');
    const dispatch = vi.spyOn(root, 'dispatchEvent');

    root.value = 20;
    root.max = 50;
    root.label = 'Other';
    root.valueText = 'Twenty';
    root.showValue = true;
    root.hideLabel = true;
    root.size = 'small';
    await waitForChanges();

    expect(root).toHaveAttribute('size', 'small');
    expect(dispatch).not.toHaveBeenCalled();
  });
});
