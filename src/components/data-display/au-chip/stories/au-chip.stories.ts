import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { CHIP_DEFAULT_REMOVE_LABEL, CHIP_SIZE, CHIP_VARIANT } from '../au-chip.constants';
import './au-chip.stories.scss';

interface ChipStoryArgs {
  label: string;
  selectable: boolean;
  selected: boolean;
  removable: boolean;
  disabled: boolean;
  removeLabel: string;
  size: (typeof CHIP_SIZE)[keyof typeof CHIP_SIZE];
  variant: (typeof CHIP_VARIANT)[keyof typeof CHIP_VARIANT];
}

/** Brings a removed chip back. A removal only hides the chip; the stories restore it. */
const restore = (event: Event): void => {
  const stage = (event.currentTarget as HTMLElement).closest('[data-stage]');
  for (const chip of Array.from(stage?.querySelectorAll('au-chip') ?? [])) {
    (chip as HTMLElement & { removed: boolean }).removed = false;
  }
  for (const item of Array.from(stage?.querySelectorAll('li[hidden]') ?? [])) {
    (item as HTMLElement).hidden = false;
  }
};

/** The framework pattern: the handler hides the whole list item, so the list count stays right. */
const hideListItem = (event: Event): void => {
  const item = (event.target as HTMLElement).closest('li');
  if (item) queueMicrotask(() => (item.hidden = true));
};

const meta = {
  title: 'Data Display/Chip',
  argTypes: {
    label: { control: 'text' },
    selectable: { control: 'boolean' },
    selected: { control: 'boolean' },
    removable: { control: 'boolean' },
    disabled: { control: 'boolean' },
    removeLabel: { control: 'text' },
    size: { control: 'inline-radio', options: Object.values(CHIP_SIZE) },
    variant: { control: 'inline-radio', options: Object.values(CHIP_VARIANT) },
  },
  args: {
    label: 'TypeScript',
    selectable: true,
    selected: false,
    removable: true,
    disabled: false,
    removeLabel: CHIP_DEFAULT_REMOVE_LABEL,
    size: CHIP_SIZE.medium,
    variant: CHIP_VARIANT.soft,
  },
  render: (args: ChipStoryArgs) => html`
    <div class="chip-story-stage" data-stage>
      <au-chip
        .selectable=${args.selectable}
        .selected=${args.selected}
        .removable=${args.removable}
        .disabled=${args.disabled}
        .removeLabel=${args.removeLabel}
        .size=${args.size}
        .variant=${args.variant}
        >${args.label}</au-chip
      >
      <button type="button" class="chip-story__restore" @click=${restore}>Restore chip</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A compact value pill that is static, selectable (aria-pressed) or removable. The toggle and the remove button are sibling native buttons, and the remove button is named "Remove <label>". A status label is au-badge.',
      },
    },
  },
} satisfies Meta<ChipStoryArgs>;

export default meta;
type Story = StoryObj<ChipStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="chip-story-grid" data-stage>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Static</p>
        <div class="chip-story-row">
          <au-chip data-variant="static">Draft</au-chip>
          <au-chip data-variant="soft" variant="soft">Soft</au-chip>
          <au-chip data-variant="outline" variant="outline">Outline</au-chip>
        </div>
      </section>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Selectable</p>
        <div class="chip-story-row">
          <au-chip data-variant="selectable" selectable>Rust</au-chip>
          <au-chip data-variant="selected" selectable selected>Rust</au-chip>
          <au-chip data-variant="selected-outline" selectable selected variant="outline"
            >Go</au-chip
          >
        </div>
      </section>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Removable</p>
        <div class="chip-story-row">
          <au-chip data-variant="removable" removable>TypeScript</au-chip>
          <au-chip data-variant="removable-outline" removable variant="outline">Python</au-chip>
          <au-chip data-variant="selectable-removable" removable selectable selected
            >Elixir</au-chip
          >
        </div>
      </section>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Disabled</p>
        <div class="chip-story-row">
          <au-chip data-variant="disabled" selectable removable disabled>Archived</au-chip>
          <au-chip data-variant="disabled-selected" selectable selected disabled>Pinned</au-chip>
        </div>
      </section>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Sizes</p>
        <div class="chip-story-row">
          <au-chip data-variant="small" size="small" selectable removable>Small</au-chip>
          <au-chip data-variant="medium" selectable removable>Medium</au-chip>
        </div>
      </section>
      <section class="chip-story-cell">
        <p class="chip-story__caption">Start slot</p>
        <div class="chip-story-row">
          <au-chip data-variant="start-avatar" removable>
            <au-avatar slot="start" size="extraSmall" decorative label="Ada Lovelace"></au-avatar>
            Ada Lovelace
          </au-chip>
          <au-chip data-variant="start-icon" selectable>
            <au-icon slot="start" icon="star" decorative></au-icon>
            Starred
          </au-chip>
        </div>
      </section>
      <section class="chip-story-cell">
        <button type="button" class="chip-story__restore" @click=${restore}>Restore chips</button>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="chip-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="chip-usage" data-stage>
      <header class="chip-usage__intro">
        <p class="chip-usage__eyebrow">DATA DISPLAY / CHIP</p>
        <h1>Using chips</h1>
        <p>
          <code>au-chip</code> is a compact pill for a value: a filter, a tag or a selected facet.
          It is static, selectable (<code>aria-pressed</code>) or removable, and a row that mixes
          the three looks like one set. A <em>status</em> label is <code>au-badge</code>.
        </p>
      </header>

      <section class="chip-usage__section" data-section="static">
        ${usageHeading(
          '01 / STATIC',
          'Static',
          html`With neither <code>selectable</code> nor <code>removable</code> the chip is a
            non-interactive label: no button, no tab stop, no role.`,
        )}
        <div class="chip-usage__sample">
          <au-chip>Draft</au-chip><code>&lt;au-chip&gt;Draft&lt;/au-chip&gt;</code>
        </div>
      </section>

      <section class="chip-usage__section" data-section="selectable">
        ${usageHeading(
          '02 / SELECTABLE',
          'Selectable',
          html`<code>selectable</code> renders one toggle button with <code>aria-pressed</code>. A
            click, Enter or Space flips <code>selected</code> and then fires
            <code>au-chip-change</code> with <code>{ selected }</code>. Setting
            <code>selected</code> from code fires nothing. A selected chip shows a check, not color
            alone.`,
        )}
        <div class="chip-usage__row">
          <div class="chip-usage__sample">
            <au-chip selectable>Rust</au-chip><code>selectable</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip selectable selected>Rust</au-chip><code>selectable selected</code>
          </div>
        </div>
      </section>

      <section class="chip-usage__section" data-section="removable">
        ${usageHeading(
          '03 / REMOVABLE',
          'Removable',
          html`<code>removable</code> adds a second, sibling button named
            <code>Remove &lt;label&gt;</code>. Its click, or Delete or Backspace on either button,
            fires the cancelable <code>au-before-remove</code> and then hides the chip
            (<code>removed</code>). Focus moves to the next chip.`,
        )}
        <div class="chip-usage__row" data-stage>
          <div class="chip-usage__sample">
            <au-chip removable>TypeScript</au-chip><code>removable</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip removable selectable selected>Rust</au-chip
            ><code>removable selectable selected</code>
          </div>
          <button type="button" class="chip-story__restore" @click=${restore}>Restore</button>
        </div>
      </section>

      <section class="chip-usage__section" data-section="filter-row">
        ${usageHeading(
          '04 / FILTER ROW',
          'A filter row',
          html`The recommended markup is a named list with one item per chip. The handler removes
            (here: hides) the whole <code>li</code>, so the list count stays right.`,
        )}
        <div data-stage>
          <ul
            role="list"
            aria-label="Active filters"
            class="chip-usage__list"
            @au-before-remove=${hideListItem}
          >
            <li><au-chip removable>TypeScript</au-chip></li>
            <li><au-chip removable selectable selected>Rust</au-chip></li>
            <li><au-chip removable selectable variant="outline">Go</au-chip></li>
            <li><au-chip>Draft</au-chip></li>
          </ul>
          <button type="button" class="chip-story__restore" @click=${restore}>Reset filters</button>
        </div>
      </section>

      <section class="chip-usage__section" data-section="disabled">
        ${usageHeading(
          '05 / DISABLED',
          'Disabled',
          html`<code>disabled</code> disables both buttons natively: no focus, no click, no keyboard
            removal, no events. A static chip only dims.`,
        )}
        <div class="chip-usage__sample">
          <au-chip selectable removable disabled>Archived</au-chip>
          <code>selectable removable disabled</code>
        </div>
      </section>

      <section class="chip-usage__section" data-section="sizes">
        ${usageHeading(
          '06 / SIZES AND VARIANTS',
          'Sizes and variants',
          html`<code>size</code> is <code>small</code> or <code>medium</code> (default);
            <code>variant</code> is <code>soft</code> (default) or <code>outline</code>. The remove
            button's hit area is at least 24 x 24 px at every size.`,
        )}
        <div class="chip-usage__row">
          <div class="chip-usage__sample">
            <au-chip size="small" removable>Small</au-chip><code>size="small"</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip removable>Medium</au-chip><code>size="medium"</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip variant="outline" removable>Outline</au-chip><code>variant="outline"</code>
          </div>
        </div>
      </section>

      <section class="chip-usage__section" data-section="start-slot">
        ${usageHeading(
          '07 / START SLOT',
          'Start slot',
          html`The <code>start</code> slot takes a decorative icon or a <code>decorative</code>
            <code>au-avatar</code>. Never slot interactive content.`,
        )}
        <div class="chip-usage__row">
          <div class="chip-usage__sample">
            <au-chip removable>
              <au-avatar slot="start" size="extraSmall" decorative label="Ada Lovelace"></au-avatar>
              Ada Lovelace
            </au-chip>
            <code>slot="start"</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip selectable>
              <au-icon slot="start" icon="star" decorative></au-icon>
              Starred
            </au-chip>
            <code>slot="start"</code>
          </div>
        </div>
      </section>

      <section class="chip-usage__section" data-section="localization">
        ${usageHeading(
          '08 / LOCALIZATION',
          'Remove label',
          html`<code>remove-label</code> (default <code>Remove</code>) is the verb of the button's
            name, which reads "&lt;verb&gt; &lt;label&gt;". The word order is verb first.`,
        )}
        <div class="chip-usage__row">
          <div class="chip-usage__sample">
            <au-chip removable remove-label="Supprimer">TypeScript</au-chip>
            <code>remove-label="Supprimer"</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip removable remove-label="Eliminar">Rust</au-chip>
            <code>remove-label="Eliminar"</code>
          </div>
        </div>
      </section>

      <section class="chip-usage__section" data-section="badge-or-chip">
        ${usageHeading(
          '09 / BADGE OR CHIP',
          'Badge or chip',
          html`A status label that nobody activates is <code>au-badge</code>. A value that is
            selected or removed is <code>au-chip</code>.`,
        )}
        <div class="chip-usage__row">
          <div class="chip-usage__sample">
            <au-badge color="success">Active</au-badge><code>au-badge: a status</code>
          </div>
          <div class="chip-usage__sample">
            <au-chip removable>TypeScript</au-chip><code>au-chip: a removable value</code>
          </div>
        </div>
      </section>

      <section class="chip-usage__section" data-section="rtl">
        ${usageHeading(
          '10 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`The layout is logical: the check and the start slot sit at the inline start and the
          remove button at the inline end.`,
        )}
        <div dir="rtl" class="chip-usage__sample">
          <au-chip selectable selected removable>TypeScript</au-chip><code>dir="rtl"</code>
        </div>
      </section>

      <section class="chip-usage__section" data-section="theming">
        ${usageHeading(
          '11 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-chip-*</code> property with a fallback to a semantic
            token. The default background is the opaque canvas, so labels keep their contrast.`,
        )}
        <div class="chip-usage__sample">
          <au-chip class="chip-usage__themed" selectable removable>Custom</au-chip>
          <code>--aurora-chip-background, --aurora-chip-radius, --aurora-chip-border-color</code>
        </div>
      </section>
    </main>
  `,
};
