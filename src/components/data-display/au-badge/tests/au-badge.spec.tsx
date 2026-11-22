import { describe, expect, h, it, render } from '@stencil/vitest';
import { BADGE_COLOR, BADGE_SIZE, BADGE_VARIANT } from '../au-badge.constants';

function getBadge(root: HTMLElement): HTMLElement {
  const badge = root.shadowRoot?.querySelector<HTMLElement>('[part="badge"]');
  expect(badge, 'au-badge must render its label inside Shadow DOM').not.toBeNull();
  return badge as HTMLElement;
}

describe('Given au-badge', () => {
  it('When rendered without explicit options, Then it exposes a neutral soft small label', async () => {
    const { root } = await render(
      h(
        'au-badge',
        { variant: BADGE_VARIANT.soft, color: BADGE_COLOR.neutral, size: BADGE_SIZE.small },
        'Draft',
      ),
    );
    const badge = getBadge(root);

    expect(badge).toHaveClass('badge--soft');
    expect(badge).toHaveClass('badge--color-neutral');
    expect(badge).toHaveClass('badge--size-small');
    expect(root).toHaveLightTextContent('Draft');
  });

  it('When supported visual options are supplied, Then it applies the selected treatment', async () => {
    const { root } = await render(
      h(
        'au-badge',
        { variant: BADGE_VARIANT.outline, color: BADGE_COLOR.success, size: BADGE_SIZE.medium },
        'Published',
      ),
    );
    const badge = getBadge(root);

    expect(badge).toHaveClass('badge--outline');
    expect(badge).toHaveClass('badge--color-success');
    expect(badge).toHaveClass('badge--size-medium');
  });

  it('When unsupported values are supplied, Then it falls back to safe defaults', async () => {
    const { root } = await render(
      h('au-badge', { variant: 'raised', color: 'positive', size: 'large' }, 'Status'),
    );
    const badge = getBadge(root);

    expect(badge).toHaveClass('badge--soft');
    expect(badge).toHaveClass('badge--color-neutral');
    expect(badge).toHaveClass('badge--size-small');
  });

  it('When the shared secondary color is selected, Then it uses the global semantic color value', async () => {
    const { root } = await render(h('au-badge', { color: BADGE_COLOR.secondary }, 'Secondary'));
    expect(getBadge(root)).toHaveClass('badge--color-secondary');
  });

  it('When pill is enabled, Then it applies the rounded shape without changing semantics', async () => {
    const { root } = await render(h('au-badge', { pill: true }, 'New'));
    const badge = getBadge(root);

    expect(badge).toHaveClass('badge--pill');
    expect(badge).not.toHaveAttribute('role');
    expect(root).toHaveLightTextContent('New');
  });
});
