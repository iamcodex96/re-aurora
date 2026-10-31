import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ICONS, ICON_SIZES, registerIcons } from '../../../../foundations/icons/index';
import type { BuiltInIconName, IconSize } from '../../../../foundations/icons/icon.constants';
import { arrowLeft } from '../../../../foundations/icons/lucide/arrow-left';
import { arrowRight } from '../../../../foundations/icons/lucide/arrow-right';
import { check } from '../../../../foundations/icons/lucide/check';
import { close } from '../../../../foundations/icons/lucide/close';
import { edit } from '../../../../foundations/icons/lucide/edit';
import { info } from '../../../../foundations/icons/lucide/info';
import { menu } from '../../../../foundations/icons/lucide/menu';
import { plus } from '../../../../foundations/icons/lucide/plus';
import { search } from '../../../../foundations/icons/lucide/search';
import { settings } from '../../../../foundations/icons/lucide/settings';
import { trash } from '../../../../foundations/icons/lucide/trash';
import { warning } from '../../../../foundations/icons/lucide/warning';

registerIcons(search, plus, close, check, menu, settings, trash, edit, arrowLeft, arrowRight, info, warning);

interface IconStoryArgs {
  name: BuiltInIconName;
  size: IconSize;
  strokeWidth: number;
  decorative: boolean;
}

const meta = {
  title: 'Primitives/Icon',
  argTypes: {
    name: { control: 'select', options: Object.values(ICONS.outline) },
    size: { control: 'inline-radio', options: Object.values(ICON_SIZES) },
    strokeWidth: { control: { type: 'number', min: 0.5, max: 3, step: 0.25 } },
    decorative: { control: 'boolean' },
  },
  args: {
    name: ICONS.outline.search,
    size: ICON_SIZES.medium,
    strokeWidth: 2,
    decorative: true,
  },
  render: (args: IconStoryArgs) => html`
    <div style="display: flex; align-items: center; gap: 1rem; padding: 2rem;">
      <au-icon
        name=${args.name}
        size=${args.size}
        stroke-width=${args.strokeWidth}
        ?decorative=${args.decorative}
      ></au-icon>
      <code>${args.name}</code>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable inline SVG primitive. Import and register only the Lucide icon data an application uses. Decorative icons are hidden from assistive technology by default; meaningful standalone icons require an accessible name.',
      },
    },
  },
} satisfies Meta<IconStoryArgs>;

export default meta;
type Story = StoryObj<IconStoryArgs>;

export const Playground: Story = {};

export const Catalogue: Story = {
  render: () => html`
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; padding: 2rem;">
      ${Object.entries(ICONS.outline).map(([label, name]) => html`
        <div style="display: flex; align-items: center; gap: 0.75rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md); padding: 0.875rem;">
          <au-icon name=${name} size=${ICON_SIZES.large} decorative></au-icon>
          <code>${label}</code>
        </div>
      `)}
    </div>
  `,
};

export const AccessibleIcon: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; padding: 2rem;">
      <au-icon name=${ICONS.outline.info} aria-label="Information"></au-icon>
      <span>The icon has an accessible name because it conveys meaning on its own.</span>
    </div>
  `,
};

export const ComposedWithButton: Story = {
  render: () => html`
    <div style="padding: 2rem;">
      <au-button variant="primary">
        <au-icon name=${ICONS.outline.plus} size=${ICON_SIZES.small} decorative></au-icon>
        Create project
      </au-button>
    </div>
  `,
};
