import { html, render } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { COLORS } from '../../../../foundations/constants';
import { ICONS, ICON_SIZES } from '../../../../foundations/icons/index';
import type { BuiltInIconName, IconSize } from '../../../../foundations/icons/icon.constants';
import './au-icon.stories.scss';

interface IconStoryArgs {
  icon: BuiltInIconName | string;
  size: IconSize;
  color: string;
  strokeWidth: number;
  decorative: boolean;
}

const STROKE_WIDTHS = [1, 1.5, 2, 2.5] as const;

const SAMPLE_COLORS = [
  ['primary', COLORS.primary],
  ['success', COLORS.success],
  ['warning', COLORS.warning],
  ['danger', COLORS.danger],
  ['muted', COLORS.muted],
] as const;

function createIconCatalogue(): HTMLElement {
  const container = document.createElement('div');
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
        <div class="icon-usage__catalogue">
          <label class="icon-usage__search">
            <span>Search Lucide icons</span>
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
            />
          </label>
          <p class="icon-usage__count">
            Showing ${visible.length} of ${filtered.length} matching icons (${entries.length}
            total). Each SVG definition is loaded only when its preview is rendered.
          </p>
          <div class="icon-usage__icons">
            ${visible.map(
              ([label, name]) => html`
                <article class="icon-usage__icon">
                  <au-icon icon=${name} size=${ICON_SIZES.large} decorative></au-icon>
                  <code>${label}</code>
                </article>
              `,
            )}
          </div>
          ${
            visible.length < filtered.length
              ? html`
                  <button
                    type="button"
                    class="icon-usage__more"
                    @click=${() => {
                      visibleCount += 48;
                      update();
                    }}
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
    <div class="icon-story-stage">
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

export const Variants: Story = {
  render: () => html`
    <div class="icon-story-grid">
      <div class="icon-story-row">
        ${Object.values(ICON_SIZES).map(
          (size) => html`<au-icon icon=${ICONS.outline.search} size=${size} decorative></au-icon>`,
        )}
      </div>
      <div class="icon-story-row">
        ${STROKE_WIDTHS.map(
          (width) =>
            html`<au-icon
              icon=${ICONS.outline.search}
              size=${ICON_SIZES.large}
              stroke-width=${width}
              decorative
            ></au-icon>`,
        )}
      </div>
      <div class="icon-story-row">
        ${SAMPLE_COLORS.map(
          ([, color]) =>
            html`<au-icon
              icon=${ICONS.outline.info}
              size=${ICON_SIZES.large}
              color=${color}
              decorative
            ></au-icon>`,
        )}
      </div>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="icon-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="icon-usage">
      <header class="icon-usage__intro">
        <p class="icon-usage__eyebrow">PRIMITIVES / ICON</p>
        <h1>Using icons</h1>
        <p>
          An icon is an inline SVG backed by Lucide. Pass a kebab-case name with
          <code>icon</code>; each definition loads on demand. An icon is decorative unless it
          conveys meaning on its own and has an <code>aria-label</code>.
        </p>
      </header>

      <section class="icon-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="icon-usage__grid">
          ${Object.values(ICON_SIZES).map(
            (size) => html`
              <article class="icon-usage__sample">
                <au-icon icon=${ICONS.outline.search} size=${size} decorative></au-icon>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="icon-usage__section" data-section="color">
        ${usageHeading(
          '02 / COLOR',
          'Color',
          html`Icons use <code>currentColor</code> by default. Set <code>color</code> to any CSS
            color, ideally a token from the <code>COLORS</code> constants.`,
        )}
        <div class="icon-usage__grid">
          ${SAMPLE_COLORS.map(
            ([name, color]) => html`
              <article class="icon-usage__sample">
                <au-icon
                  icon=${ICONS.outline.info}
                  size=${ICON_SIZES.large}
                  color=${color}
                  decorative
                ></au-icon>
                <code>${`color="${color}"`}</code>
                <span>${name}</span>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="icon-usage__section" data-section="stroke">
        ${usageHeading(
          '03 / STROKE WIDTH',
          'Stroke width',
          html`Set <code>stroke-width</code> to a number. It defaults to 2; invalid values fall back
            to 2.`,
        )}
        <div class="icon-usage__grid">
          ${STROKE_WIDTHS.map(
            (width) => html`
              <article class="icon-usage__sample">
                <au-icon
                  icon=${ICONS.outline.search}
                  size=${ICON_SIZES.large}
                  stroke-width=${width}
                  decorative
                ></au-icon>
                <code>${`stroke-width="${width}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="icon-usage__section" data-section="accessible">
        ${usageHeading(
          '04 / ACCESSIBLE NAME',
          'Decorative and meaningful icons',
          html`With <code>decorative</code>, the icon is hidden from assistive technology. An icon
            with an <code>aria-label</code> is exposed as an image, so use that only when the icon
            conveys meaning on its own.`,
        )}
        <div class="icon-usage__grid icon-usage__grid--two">
          <article class="icon-usage__sample">
            <au-icon icon=${ICONS.outline.info} aria-label="Information"></au-icon>
            <code>${`aria-label="Information"`}</code>
          </article>
          <article class="icon-usage__sample">
            <au-icon icon=${ICONS.outline.info} decorative></au-icon>
            <code>decorative</code>
          </article>
        </div>
      </section>

      <section class="icon-usage__section" data-section="button">
        ${usageHeading(
          '05 / WITH BUTTON',
          'Composed with a button',
          html`Place a decorative <code>au-icon</code> inside an <code>au-button</code>. The button
            text provides the accessible name.`,
        )}
        <div class="icon-usage__grid icon-usage__grid--two">
          <article class="icon-usage__sample">
            <au-button variant="primary">
              <au-icon icon=${ICONS.outline.plus} size=${ICON_SIZES.small} decorative></au-icon>
              Create project
            </au-button>
            <code>&lt;au-icon decorative&gt;</code>
          </article>
        </div>
      </section>

      <section class="icon-usage__section" data-section="catalogue">
        ${usageHeading(
          '06 / CATALOGUE',
          'Icon catalogue',
          html`Search the official Lucide catalogue. Results are paginated, so only the visible
          previews trigger their individual dynamic imports.`,
        )}
        ${createIconCatalogue()}
      </section>
    </main>
  `,
};
