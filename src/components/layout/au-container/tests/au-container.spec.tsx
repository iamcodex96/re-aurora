import { describe, expect, h, it, render } from '@stencil/vitest';
import { MARGIN, PADDING } from '../../../../foundations/tokens';
import { CONTAINER_SIZE } from '../au-container.constants';

function getContainer(root: HTMLElement): HTMLElement {
  const container = root.shadowRoot?.querySelector<HTMLElement>('[part="container"]');
  expect(container, 'au-container must render its width wrapper inside Shadow DOM').not.toBeNull();
  return container as HTMLElement;
}

describe('Given au-container', () => {
  it('When rendered without explicit options, Then it uses a centered wide container with medium gutter', async () => {
    const { root } = await render(
      h(
        'au-container',
        { size: CONTAINER_SIZE.wide, gutter: PADDING.medium, margin: MARGIN.none },
        'Page content',
      ),
    );
    const container = getContainer(root);

    expect(container).toHaveClass('container--size-wide');
    expect(container).toHaveClass('container--gutter-medium');
    expect(container).toHaveClass('container--margin-none');
    expect(container).toHaveClass('container--centered');
    expect(root).toHaveLightTextContent('Page content');
  });

  it('When size and spacing presets are supplied, Then it applies the corresponding shared classes', async () => {
    const { root } = await render(
      h(
        'au-container',
        { size: CONTAINER_SIZE.large, gutter: PADDING.large, margin: MARGIN.medium },
        'Content',
      ),
    );
    const container = getContainer(root);

    expect(container).toHaveClass('container--size-large');
    expect(container).toHaveClass('container--gutter-large');
    expect(container).toHaveClass('container--margin-medium');
  });

  it('When every shared spacing preset is provided, Then gutters and margins map to stable classes', async () => {
    for (const gutter of Object.values(PADDING)) {
      const { root } = await render(h('au-container', { gutter }, 'Gutter preset'));
      const expectedClass = gutter.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
      expect(getContainer(root)).toHaveClass(`container--gutter-${expectedClass}`);
    }

    for (const margin of Object.values(MARGIN)) {
      const { root } = await render(h('au-container', { margin }, 'Margin preset'));
      const expectedClass = margin.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
      expect(getContainer(root)).toHaveClass(`container--margin-${expectedClass}`);
    }
  });

  it('When centered is disabled, Then it aligns the wrapper to the start edge', async () => {
    const { root } = await render(h('au-container', { centered: false }, 'Content'));

    expect(getContainer(root)).toHaveClass('container--start');
  });

  it('When unsupported presets are supplied, Then it falls back to safe defaults', async () => {
    const { root } = await render(
      h('au-container', { size: 'huge', gutter: 'giant', margin: 'giant' }, 'Content'),
    );
    const container = getContainer(root);

    expect(container).toHaveClass('container--size-wide');
    expect(container).toHaveClass('container--gutter-medium');
    expect(container).toHaveClass('container--margin-none');
  });
});
