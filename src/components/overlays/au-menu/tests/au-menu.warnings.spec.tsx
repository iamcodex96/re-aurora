import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';

/**
 * The menu warnings are once per instance, and the item `type` warning is once per document. Each
 * case below renders its own instance. The case that expects silence comes first: after a warning
 * fired, the same assertion would pass for the wrong reason.
 */

let warn: ReturnType<typeof vi.spyOn>;
let stub: PopoverStub;

beforeEach(() => {
  stub = installPopoverStub();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
});

async function renderMarkup(markup: string) {
  for (const tag of ['au-menu', 'au-menu-item']) {
    expect(customElements.get(tag), `${tag} must be a registered custom element`).toBeDefined();
  }
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const TRIGGER = '<button id="t" popovertarget="m" aria-haspopup="menu">Actions</button>';

describe('Given au-menu warnings (one per instance)', () => {
  it('AC-7.MN12 When the menu is named, wired to a trigger with aria-haspopup, Then nothing is logged', async () => {
    await renderMarkup(
      `${TRIGGER}<au-menu id="m" aria-labelledby="t"><au-menu-item>One</au-menu-item></au-menu>`,
    );

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.MN12 When the menu has an aria-label instead of aria-labelledby, Then no missing-label warning is logged', async () => {
    await renderMarkup(
      `${TRIGGER}<au-menu id="m" aria-label="Row actions"><au-menu-item>One</au-menu-item></au-menu>`,
    );

    expect(warningsNaming('au-menu', 'missing-label')).toEqual([]);
  });

  it('AC-7.MN12 When the menu has neither aria-labelledby nor aria-label, Then one missing-label warning names au-menu', async () => {
    await renderMarkup(`${TRIGGER}<au-menu id="m"><au-menu-item>One</au-menu-item></au-menu>`);

    expect(warningsNaming('au-menu', 'missing-label')).toHaveLength(1);
  });

  it('AC-7.MN12 When two unnamed menus are rendered, Then each instance warns once', async () => {
    await renderMarkup(
      `${TRIGGER}<au-menu id="m"><au-menu-item>One</au-menu-item></au-menu>` +
        '<button id="t2" popovertarget="m2" aria-haspopup="menu">B</button>' +
        '<au-menu id="m2"><au-menu-item>One</au-menu-item></au-menu>',
    );

    expect(warningsNaming('au-menu', 'missing-label')).toHaveLength(2);
  });

  it('AC-7.MN9 When the trigger lacks aria-haspopup="menu", Then one haspopup warning names au-menu', async () => {
    await renderMarkup(
      '<button id="t" popovertarget="m">Actions</button>' +
        '<au-menu id="m" aria-labelledby="t"><au-menu-item>One</au-menu-item></au-menu>',
    );

    expect(warningsNaming('au-menu', 'haspopup')).toHaveLength(1);
  });

  it('AC-7.MN9 When no trigger points at the menu, Then one trigger warning names au-menu, and opening does not add another', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-menu id="orphan" aria-label="Orphan"><au-menu-item>One</au-menu-item></au-menu>',
    );
    expect(warningsNaming('au-menu', 'trigger')).toHaveLength(1);

    (root as HTMLElement).querySelector<HTMLElement & { open: boolean }>('au-menu')!.open = true;
    await waitForChanges();

    expect(warningsNaming('au-menu', 'trigger')).toHaveLength(1);
  });
});

describe('Given au-menu-item warnings (one per document)', () => {
  it('AC-7.MN3 When two items have an unsupported type, Then one warning names au-menu-item and type', async () => {
    await renderMarkup(
      `${TRIGGER}<au-menu id="m" aria-labelledby="t">` +
        '<au-menu-item type="bogus">One</au-menu-item>' +
        '<au-menu-item type="other">Two</au-menu-item></au-menu>',
    );

    expect(warningsNaming('au-menu-item', 'type')).toHaveLength(1);
  });
});
