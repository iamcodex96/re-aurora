import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

type DialogHost = HTMLElement & { open: boolean; placement: string };

const PLACEMENTS = ['center', 'start', 'end', 'top', 'bottom'] as const;

async function renderDialog(attributes = '') {
  expect(
    customElements.get('au-dialog'),
    'au-dialog must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-dialog label="A" ${attributes}></au-dialog>`);
  await result.waitForChanges();
  return { ...result, root: result.root as DialogHost };
}

const surface = (root: HTMLElement): HTMLDialogElement => {
  const dialog = root.shadowRoot?.querySelector<HTMLDialogElement>('[part="dialog"]');
  expect(dialog, 'au-dialog must render [part="dialog"] inside Shadow DOM').toBeTruthy();
  return dialog as HTMLDialogElement;
};

const placementClasses = (root: HTMLElement): string[] =>
  Array.from(surface(root).classList).filter((name) => name.startsWith('dialog--placement-'));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Given au-dialog placement', () => {
  it('AC-7.DR1 When rendered with no placement, Then the host reflects placement="center" and the dialog has dialog--placement-center', async () => {
    const { root } = await renderDialog();

    expect(root).toHaveAttribute('placement', 'center');
    expect(placementClasses(root)).toEqual(['dialog--placement-center']);
  });

  for (const placement of PLACEMENTS) {
    it(`AC-7.DR1 When rendered with placement="${placement}", Then the host reflects it and the dialog has dialog--placement-${placement}`, async () => {
      const { root } = await renderDialog(`placement="${placement}"`);

      expect(root).toHaveAttribute('placement', placement);
      expect(placementClasses(root)).toEqual([`dialog--placement-${placement}`]);
    });
  }

  it('AC-7.DR1 When rendered with placement="left", Then the host keeps left and the dialog renders as center', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root } = await renderDialog('placement="left"');

    expect(root).toHaveAttribute('placement', 'left');
    expect(placementClasses(root)).toEqual(['dialog--placement-center']);
  });

  it('AC-7.DR1 When placement changes at runtime, Then the class follows the live value', async () => {
    const { root, waitForChanges } = await renderDialog('placement="start"');

    root.placement = 'bottom';
    await waitForChanges();

    expect(root).toHaveAttribute('placement', 'bottom');
    expect(placementClasses(root)).toEqual(['dialog--placement-bottom']);
  });

  it('AC-7.DR2 When placement changes from center to end on an open dialog, Then no native method is called and no event is dispatched', async () => {
    const { root, waitForChanges } = await renderDialog('open');
    const inner = surface(root);
    const showModal = vi.spyOn(inner, 'showModal');
    const show = vi.spyOn(inner, 'show');
    const close = vi.spyOn(inner, 'close');
    const events: string[] = [];
    for (const type of ['au-open', 'au-close', 'au-before-close']) {
      root.addEventListener(type, () => events.push(type));
    }

    root.placement = 'end';
    await waitForChanges();

    expect(root).toHaveAttribute('placement', 'end');
    expect(placementClasses(root)).toEqual(['dialog--placement-end']);
    expect(showModal).not.toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(events).toEqual([]);
    expect(root.open).toBe(true);
  });
});
