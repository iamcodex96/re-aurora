import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TABS_ACTIVATIONS, TABS_ORIENTATIONS } from '../au-tabs.constants';
import './au-tabs.stories.scss';

interface TabsStoryArgs {
  orientation: (typeof TABS_ORIENTATIONS)[keyof typeof TABS_ORIENTATIONS];
  activation: (typeof TABS_ACTIVATIONS)[keyof typeof TABS_ACTIVATIONS];
}

const STAGE = 'display: grid; gap: 2rem; max-width: 40rem; padding: 2rem;';
const MANAGERS = ['npm', 'pnpm', 'yarn'] as const;
const PM = 'Package manager';

/** F3: tabs and panels npm, pnpm, yarn in the default and tab slots. */
const f3 = (label: string, attrs: { activation?: string; orientation?: string } = {}) => html`
  <au-tabs
    aria-label=${label}
    activation=${attrs.activation ?? 'manual'}
    orientation=${attrs.orientation ?? 'horizontal'}
  >
    ${MANAGERS.map((name) => html`<au-tab slot="tab" value=${name}>${name}</au-tab>`)}
    ${MANAGERS.map(
      (name) => html`<au-tab-panel value=${name}><p>${name} panel content.</p></au-tab-panel>`,
    )}
  </au-tabs>
`;

/** Appends one line per `au-tab-change` to the output that follows the tab set. */
const logChange = (event: Event): void => {
  const detail = (event as CustomEvent<{ value: string; previousValue: string | null }>).detail;
  const output = (event.currentTarget as HTMLElement).parentElement?.querySelector('output');
  if (output)
    output.textContent += `${detail.previousValue ?? 'none'} -> ${detail.value} (target ${(
      event.target as HTMLElement
    ).tagName.toLowerCase()})\n`;
};

const meta = {
  title: 'Navigation/Tabs',
  argTypes: {
    orientation: { control: 'inline-radio', options: Object.values(TABS_ORIENTATIONS) },
    activation: { control: 'inline-radio', options: Object.values(TABS_ACTIVATIONS) },
  },
  args: { orientation: TABS_ORIENTATIONS.horizontal, activation: TABS_ACTIVATIONS.manual },
  render: (args: TabsStoryArgs) => html`
    <div id="tabs-playground" style=${STAGE}>
      <div>
        <au-tabs
          aria-label="Package manager"
          orientation=${args.orientation}
          activation=${args.activation}
          @au-tab-change=${logChange}
        >
          ${MANAGERS.map((name) => html`<au-tab slot="tab" value=${name}>${name}</au-tab>`)}
          ${MANAGERS.map(
            (name) =>
              html`<au-tab-panel value=${name}><p>${name} panel content.</p></au-tab-panel>`,
          )}
        </au-tabs>
        <p style="margin-block: 1rem 0.25rem;">au-tab-change events:</p>
        <output
          id="tabs-events"
          style="display: block; white-space: pre; min-height: 3rem;"
        ></output>
      </div>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable tab set. au-tabs owns the selection, keyboard behavior, roving tabindex and ARIA relations; its items are au-tab (slot="tab") and au-tab-panel (default slot). Import all three. Panels are lazy: their content is not rendered until first selected.',
      },
    },
  },
} satisfies Meta<TabsStoryArgs>;

export default meta;
type Story = StoryObj<TabsStoryArgs>;

export const Playground: Story = {};

/** Tab and panel pairs for one set. */
const panels = (names: readonly string[]) =>
  names.map(
    (name) => html`<au-tab-panel value=${name}><p>${name} panel content.</p></au-tab-panel>`,
  );

/** Orientation, activation and disabled states, one set each. */
export const Variants: Story = {
  render: () => html`
    <div class="tabs-variants">
      <article class="tabs-variants__item" data-variant="horizontal">
        ${f3('Horizontal')}
        <code>orientation="horizontal"</code>
      </article>
      <article class="tabs-variants__item" data-variant="vertical">
        ${f3('Vertical', { orientation: 'vertical' })}
        <code>orientation="vertical"</code>
      </article>
      <article class="tabs-variants__item" data-variant="automatic">
        ${f3('Automatic', { activation: 'automatic' })}
        <code>activation="automatic"</code>
      </article>
      <article class="tabs-variants__item" data-variant="disabled">
        <au-tabs aria-label="Disabled middle tab">
          <au-tab slot="tab" value="npm">npm</au-tab>
          <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
          <au-tab slot="tab" value="yarn">yarn</au-tab>
          ${panels(MANAGERS)}
        </au-tabs>
        <code>&lt;au-tab disabled&gt;</code>
      </article>
      <article class="tabs-variants__item" data-variant="disabled-selected">
        <au-tabs aria-label="Disabled selected tab" selected="pnpm">
          <au-tab slot="tab" value="npm">npm</au-tab>
          <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
          <au-tab slot="tab" value="yarn">yarn</au-tab>
          ${panels(MANAGERS)}
        </au-tabs>
        <code>selected="pnpm" on a disabled tab</code>
      </article>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="tabs-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="tabs-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

const MANY: TemplateResult[] = Array.from({ length: 12 }, (_, index) => {
  const value = `tab-${index + 1}`;
  return html`<au-tab slot="tab" value=${value}>Section ${index + 1}</au-tab>`;
});
const MANY_PANELS: TemplateResult[] = Array.from({ length: 12 }, (_, index) => {
  const value = `tab-${index + 1}`;
  return html`<au-tab-panel value=${value}><p>Section ${index + 1} content.</p></au-tab-panel>`;
});

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="tabs-usage">
      <header class="tabs-usage__intro">
        <p class="tabs-usage__eyebrow">NAVIGATION / TABS</p>
        <h1>Using tabs</h1>
        <p>
          <code>au-tabs</code> owns the selection, the keyboard behavior, the roving tabindex and
          the ARIA relations. Its items are <code>au-tab</code> in <code>slot="tab"</code> and
          <code>au-tab-panel</code> in the default slot, matched by <code>value</code>. Name every
          set with <code>aria-label</code>.
        </p>
      </header>

      <section class="tabs-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Tabs and panels',
          html`Give each <code>au-tab</code> and its <code>au-tab-panel</code> the same
            <code>value</code>. The first enabled tab is selected unless <code>selected</code> names
            another. Listen to <code>au-tab-change</code> for user changes.`,
        )}
        <div class="tabs-usage__grid">${sample('aria-label="Package manager"', f3(PM))}</div>
      </section>

      <section class="tabs-usage__section" data-section="disabled">
        ${usageHeading(
          '02 / DISABLED',
          'A tab that cannot be chosen',
          html`<code>disabled</code> on an <code>au-tab</code> skips it in arrow-key navigation and
            ignores clicks. A disabled tab can still be named by <code>selected</code>.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            '<au-tab disabled>',
            html`
              <au-tabs aria-label="Disabled middle tab">
                <au-tab slot="tab" value="npm">npm</au-tab>
                <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
                <au-tab slot="tab" value="yarn">yarn</au-tab>
                ${panels(MANAGERS)}
              </au-tabs>
            `,
          )}
          ${sample(
            'selected="pnpm"',
            html`
              <au-tabs aria-label="Disabled selected tab" selected="pnpm">
                <au-tab slot="tab" value="npm">npm</au-tab>
                <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
                <au-tab slot="tab" value="yarn">yarn</au-tab>
                ${panels(MANAGERS)}
              </au-tabs>
            `,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="vertical">
        ${usageHeading(
          '03 / VERTICAL',
          'Tabs stacked at the side',
          html`<code>orientation="vertical"</code> stacks the tabs and moves focus with ArrowDown
            and ArrowUp. The indicator follows the block axis.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            'orientation="vertical"',
            html`<div id="vertical-tabs">${f3('Vertical', { orientation: 'vertical' })}</div>`,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="rtl">
        ${usageHeading(
          '04 / RIGHT TO LEFT',
          'Mirrored for right-to-left text',
          html`Set <code>dir="rtl"</code> on an ancestor. ArrowLeft then moves to the next tab and
            the indicator follows the inline edges.`,
        )}
        <div class="tabs-usage__grid">
          ${sample('dir="rtl"', html`<div id="rtl-tabs" dir="rtl">${f3('Right to left')}</div>`)}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="automatic">
        ${usageHeading(
          '05 / AUTOMATIC',
          'Select as focus moves',
          html`<code>activation="automatic"</code> selects a tab when arrow keys, Home or End focus
            it. The default <code>manual</code> waits for Enter or Space.`,
        )}
        <div class="tabs-usage__grid">
          ${sample('activation="automatic"', f3('Automatic', { activation: 'automatic' }))}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="install-snippets">
        ${usageHeading(
          '06 / INSTALL SNIPPETS',
          'A command per package manager',
          html`The classic docs use: one snippet per tab. A panel wrapping a
            <code>template</code> renders its content only when first selected.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            'aria-label="Install"',
            html`
              <au-tabs aria-label="Install">
                <au-tab slot="tab" value="pnpm">pnpm</au-tab>
                <au-tab slot="tab" value="npm">npm</au-tab>
                <au-tab slot="tab" value="yarn">yarn</au-tab>
                <au-tab slot="tab" value="bun">bun</au-tab>
                <au-tab-panel value="pnpm"><pre>pnpm add @re-code/aurora</pre></au-tab-panel>
                <au-tab-panel value="npm"><pre>npm i @re-code/aurora</pre></au-tab-panel>
                <au-tab-panel value="yarn"><pre>yarn add @re-code/aurora</pre></au-tab-panel>
                <au-tab-panel value="bun"
                  ><template><pre>bun add @re-code/aurora</pre></template></au-tab-panel
                >
              </au-tabs>
            `,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="nested">
        ${usageHeading(
          '07 / NESTED',
          'A tab set inside a panel',
          html`A panel can hold another <code>au-tabs</code>. Each set reacts only to its own keys
            and events, and the inner event comes from the inner set.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            'au-tabs > au-tab-panel > au-tabs',
            html`
              <au-tabs aria-label="Nested package manager" id="nested-outer-tabs">
                <au-tab slot="tab" value="npm">npm</au-tab>
                <au-tab slot="tab" value="pnpm">pnpm</au-tab>
                <au-tab slot="tab" value="yarn">yarn</au-tab>
                <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
                <au-tab-panel value="pnpm">
                  <au-tabs aria-label="pnpm options" id="nested-inner-tabs">
                    <au-tab slot="tab" value="a">a</au-tab>
                    <au-tab slot="tab" value="b">b</au-tab>
                    <au-tab-panel value="a"><p>Inner a content.</p></au-tab-panel>
                    <au-tab-panel value="b"><p>Inner b content.</p></au-tab-panel>
                  </au-tabs>
                </au-tab-panel>
                <au-tab-panel value="yarn"><p>yarn panel content.</p></au-tab-panel>
              </au-tabs>
            `,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="lazy">
        ${usageHeading(
          '08 / LAZY PANELS',
          'Render a panel on first selection',
          html`A panel's content is not rendered, reachable or announced until the panel is first
            selected. Put heavy content in a <code>template</code> to stamp it then, once.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            '<template> inside au-tab-panel',
            html`
              <au-tabs aria-label="Lazy panels">
                <au-tab slot="tab" value="npm">npm</au-tab>
                <au-tab slot="tab" value="pnpm">pnpm</au-tab>
                <au-tab slot="tab" value="yarn">yarn</au-tab>
                <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
                <au-tab-panel value="pnpm">
                  <template
                    ><au-badge class="probe-template"
                      >Stamped on first selection</au-badge
                    ></template
                  >
                </au-tab-panel>
                <au-tab-panel value="yarn">
                  <p class="probe-plain">Plain content for the third panel.</p>
                </au-tab-panel>
              </au-tabs>
            `,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="custom-indicator">
        ${usageHeading(
          '09 / CUSTOM INDICATOR',
          'Draw your own indicator',
          html`Slot an element into <code>slot="indicator"</code> to replace the default bar. It
            reads the active tab's box from <code>--aurora-tabs-active-inline-size</code>,
            <code>-block-size</code>, <code>-inline-start</code> and <code>-block-start</code>.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            'slot="indicator"',
            html`
              <au-tabs aria-label="Custom indicator">
                <span slot="indicator" class="custom-indicator" aria-hidden="true"></span>
                ${MANAGERS.map((name) => html`<au-tab slot="tab" value=${name}>${name}</au-tab>`)}
                ${panels(MANAGERS)}
              </au-tabs>
            `,
          )}
        </div>
      </section>

      <section class="tabs-usage__section" data-section="overflow">
        ${usageHeading(
          '10 / OVERFLOW',
          'Many tabs in a narrow box',
          html`When the tabs do not fit, the tab list scrolls sideways and the indicator scrolls
          with the selected tab.`,
        )}
        <div class="tabs-usage__grid">
          ${sample(
            'overflow-x: auto',
            html`
              <div id="overflow-tabs" style="inline-size: 320px; max-inline-size: 100%;">
                <au-tabs aria-label="Many sections"> ${MANY} ${MANY_PANELS} </au-tabs>
              </div>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
