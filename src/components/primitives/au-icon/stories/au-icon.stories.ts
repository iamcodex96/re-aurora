import { html, render } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { COLORS } from '../../../../foundations/constants';
import { ICONS, ICON_SIZES } from '../../../../foundations/icons/index';
import type { BuiltInIconName, IconSize } from '../../../../foundations/icons/icon.constants';

interface IconStoryArgs {
  icon: BuiltInIconName | string;
  size: IconSize;
  color: string;
  strokeWidth: number;
  decorative: boolean;
}

function createIconCatalogue(): HTMLElement {
  const container = document.createElement('section');
  const entries = [...new Set(Object.values(ICONS.outline))].map(
    (name) => [name, name] as [string, string],
  );
  let search = '';
  let visibleCount = 48;

  const update = (): void => {
    const filtered = entries.filter(([label, name]) =>
      `${label} ${name}`.toLowerCase().includes(search.toLowerCase()),
    );
    const visible = filtered.slice(0, visibleCount);

    render(
      html`
        <div style="display: grid; gap: 1rem; padding: 1.5rem; color: var(--aurora-color-text);">
          <label
            style="display: grid; gap: 0.35rem; max-width: 28rem; font-family: var(--aurora-font-family-body, sans-serif);"
          >
            <span style="font-size: 0.875rem; font-weight: 600;">Search Lucide icons</span>
            <input
              type="search"
              aria-label="Search Lucide icons"
              placeholder="Search by icon name..."
              .value=${search}
              @input=${(event: Event) => {
                search = (event.currentTarget as HTMLInputElement).value;
                visibleCount = 48;
                update();
              }}
              style="width: 100%; padding: 0.65rem 0.8rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md); background: var(--aurora-color-surface); color: inherit;"
            />
          </label>
          <p style="margin: 0; color: var(--aurora-color-text-muted); font-size: 0.875rem;">
            Showing ${visible.length} of ${filtered.length} matching icons (${entries.length}
            total). Each SVG definition is loaded only when its preview is rendered.
          </p>
          <div
            style="display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 0.65rem;"
          >
            ${visible.map(
              ([label, name]) => html`
                <article
                  style="display: flex; align-items: center; gap: 0.75rem; min-width: 0; min-height: 3.5rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md); padding: 0.75rem; background: var(--aurora-color-surface);"
                >
                  <au-icon icon=${name} size=${ICON_SIZES.large} decorative></au-icon>
                  <code
                    style="overflow: hidden; font-size: 0.75rem; text-overflow: ellipsis; white-space: nowrap;"
                    >${label}</code
                  >
                </article>
              `,
            )}
          </div>
          ${
            visible.length < filtered.length
              ? html`
                  <button
                    type="button"
                    @click=${() => {
                      visibleCount += 48;
                      update();
                    }}
                    style="justify-self: center; padding: 0.6rem 1rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md); background: var(--aurora-color-surface); color: inherit; cursor: pointer;"
                  >
                    Show 48 more
                  </button>
                `
              : ''
          }
        </div>
      `,
      container,
    );
  };

  update();
  return container;
}

const meta = {
  title: 'Primitives/Icon',
  argTypes: {
    icon: { control: 'text' },
    size: { control: 'inline-radio', options: Object.values(ICON_SIZES) },
    color: { control: 'text' },
    strokeWidth: { control: { type: 'number', min: 0.5, max: 3, step: 0.25 } },
    decorative: { control: 'boolean' },
  },
  args: {
    icon: ICONS.outline.search,
    size: ICON_SIZES.medium,
    color: COLORS.accent,
    strokeWidth: 2,
    decorative: true,
  },
  render: (args: IconStoryArgs) => html`
    <div
      style="display: flex; align-items: center; gap: 1rem; padding: 2rem; font-family: var(--aurora-font-family-body, sans-serif);"
    >
      <au-icon
        icon=${args.icon}
        size=${args.size}
        color=${args.color}
        stroke-width=${args.strokeWidth}
        ?decorative=${args.decorative}
      ></au-icon>
      <code>${args.icon}</code>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable inline SVG primitive backed by Lucide. Pass official kebab-case icon names with the icon property; definitions are loaded on demand. The deprecated name property and previous outline: identifiers remain supported during migration. Custom icon data can still be registered explicitly.',
      },
    },
  },
} satisfies Meta<IconStoryArgs>;

export default meta;
type Story = StoryObj<IconStoryArgs>;

export const Playground: Story = {};

export const Catalogue: Story = {
  render: () => createIconCatalogue(),
  parameters: {
    docs: {
      description: {
        story:
          'Search the official Lucide icon catalogue. Results are paginated so only visible previews trigger their individual dynamic imports.',
      },
    },
  },
};

export const AccessibleIcon: Story = {
  render: () => html`
    <div
      style="display: flex; align-items: center; gap: 0.75rem; padding: 2rem; font-family: var(--aurora-font-family-body, sans-serif);"
    >
      <au-icon icon=${ICONS.outline.info} aria-label="Information"></au-icon>
      <span>The icon has an accessible name because it conveys meaning on its own.</span>
    </div>
  `,
};

export const ComposedWithButton: Story = {
  render: () => html`
    <div style="padding: 2rem;">
      <au-button variant="primary">
        <au-icon icon=${ICONS.outline.plus} size=${ICON_SIZES.small} decorative></au-icon>
        Create project
      </au-button>
    </div>
  `,
};
