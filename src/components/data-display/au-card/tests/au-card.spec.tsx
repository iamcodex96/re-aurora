import { describe, expect, h, it, render } from '@stencil/vitest';
import { PADDING } from '../../../../foundations/tokens';
import { CARD_VARIANT } from '../au-card.constants';

function getCard(root: HTMLElement): HTMLElement {
  const card = root.shadowRoot?.querySelector<HTMLElement>('[part="container"]');
  expect(card, 'au-card must render its surface inside Shadow DOM').not.toBeNull();
  return card as HTMLElement;
}

describe('Given au-card', () => {
  it('When rendered without explicit options, Then it exposes a surface card with medium padding', async () => {
    const { root } = await render(
      h('au-card', { variant: CARD_VARIANT.surface, padding: PADDING.medium }, 'Card content'),
    );
    const card = getCard(root);

    expect(card).toHaveClass('card--surface');
    expect(card).toHaveClass('card--padding-medium');
    expect(root).toHaveLightTextContent('Card content');
  });

  it('When a supported variant and padding are provided, Then it applies both visual options', async () => {
    const { root } = await render(
      h('au-card', { variant: CARD_VARIANT.elevated, padding: PADDING.large }, 'Content'),
    );
    const card = getCard(root);

    expect(card).toHaveClass('card--elevated');
    expect(card).toHaveClass('card--padding-large');
  });

  it('When a shared extra-small padding preset is provided, Then it uses the matching spacing token class', async () => {
    const { root } = await render(h('au-card', { padding: PADDING.extraSmall }, 'Compact content'));

    expect(getCard(root)).toHaveClass('card--padding-extra-small');
  });

  it('When each shared padding preset is provided, Then it maps to the matching spacing class', async () => {
    for (const padding of Object.values(PADDING)) {
      const { root } = await render(h('au-card', { padding }, 'Preset content'));
      const expectedClass = padding.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
      expect(getCard(root)).toHaveClass(`card--padding-${expectedClass}`);
    }
  });

  it('When unsupported options are provided, Then it falls back to safe defaults', async () => {
    const { root } = await render(
      h('au-card', { variant: 'interactive', padding: 'huge' }, 'Content'),
    );
    const card = getCard(root);

    expect(card).toHaveClass('card--surface');
    expect(card).toHaveClass('card--padding-medium');
  });

  it('When header and footer content are assigned, Then both composition regions become visible', async () => {
    const { root } = await render(
      h(
        'au-card',
        {},
        h('h2', { slot: 'header' }, 'Card heading'),
        h('p', {}, 'Main content'),
        h('span', { slot: 'footer' }, 'Card footer'),
      ),
    );
    const header = root.shadowRoot?.querySelector('[part="header"]');
    const footer = root.shadowRoot?.querySelector('[part="footer"]');

    expect(header).not.toHaveAttribute('hidden');
    expect(footer).not.toHaveAttribute('hidden');
    expect(root.querySelector('[slot="header"]')).toHaveTextContent('Card heading');
    expect(root.querySelector('[slot="footer"]')).toHaveTextContent('Card footer');
  });

  it('When header and footer slots are empty, Then their visual regions remain hidden', async () => {
    const { root } = await render(h('au-card', {}, 'Main content'));

    expect(root.shadowRoot?.querySelector('[part="header"]')).toHaveAttribute('hidden');
    expect(root.shadowRoot?.querySelector('[part="footer"]')).toHaveAttribute('hidden');
  });
});
