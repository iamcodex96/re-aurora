import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TABS_ACTIVATIONS, TABS_ORIENTATIONS } from '../au-tabs.constants';

interface TabsStoryArgs {
  orientation: (typeof TABS_ORIENTATIONS)[keyof typeof TABS_ORIENTATIONS];
  activation: (typeof TABS_ACTIVATIONS)[keyof typeof TABS_ACTIVATIONS];
}

const STAGE = 'display: grid; gap: 2rem; max-width: 40rem; padding: 2rem;';
const MANAGERS = ['npm', 'pnpm', 'yarn'] as const;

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

export const States: Story = {
  render: () => html`
    <div style=${STAGE}>
      ${f3('Default')}
      <au-tabs aria-label="Disabled middle tab">
        <au-tab slot="tab" value="npm">npm</au-tab>
        <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
        <au-tab slot="tab" value="yarn">yarn</au-tab>
        <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
        <au-tab-panel value="pnpm"><p>pnpm panel content.</p></au-tab-panel>
        <au-tab-panel value="yarn"><p>yarn panel content.</p></au-tab-panel>
      </au-tabs>
      <au-tabs aria-label="Disabled selected tab" selected="pnpm">
        <au-tab slot="tab" value="npm">npm</au-tab>
        <au-tab slot="tab" value="pnpm" disabled>pnpm</au-tab>
        <au-tab slot="tab" value="yarn">yarn</au-tab>
        <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
        <au-tab-panel value="pnpm"><p>pnpm panel content.</p></au-tab-panel>
        <au-tab-panel value="yarn"><p>yarn panel content.</p></au-tab-panel>
      </au-tabs>
    </div>
  `,
};

export const VerticalAndRtl: Story = {
  name: 'Vertical and RTL',
  render: () => html`
    <div style=${STAGE}>
      <div id="tabs-vertical">${f3('Vertical', { orientation: 'vertical' })}</div>
      <div id="tabs-rtl" dir="rtl">${f3('Right to left')}</div>
    </div>
  `,
};

export const Automatic: Story = {
  render: () => html`<div style=${STAGE}>${f3('Automatic', { activation: 'automatic' })}</div>`,
};

export const InstallSnippets: Story = {
  name: 'Install Snippets',
  render: () => html`
    <div style=${STAGE}>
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
    </div>
  `,
};

export const Nested: Story = {
  render: () => html`
    <div style=${STAGE}>
      <au-tabs aria-label="Package manager" id="outer-tabs">
        <au-tab slot="tab" value="npm">npm</au-tab>
        <au-tab slot="tab" value="pnpm">pnpm</au-tab>
        <au-tab slot="tab" value="yarn">yarn</au-tab>
        <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
        <au-tab-panel value="pnpm">
          <au-tabs aria-label="pnpm options" id="inner-tabs">
            <au-tab slot="tab" value="a">a</au-tab>
            <au-tab slot="tab" value="b">b</au-tab>
            <au-tab-panel value="a"><p>Inner a content.</p></au-tab-panel>
            <au-tab-panel value="b"><p>Inner b content.</p></au-tab-panel>
          </au-tabs>
        </au-tab-panel>
        <au-tab-panel value="yarn"><p>yarn panel content.</p></au-tab-panel>
      </au-tabs>
    </div>
  `,
};

export const Lazy: Story = {
  render: () => html`
    <div style=${STAGE}>
      <au-tabs aria-label="Lazy panels">
        <au-tab slot="tab" value="npm">npm</au-tab>
        <au-tab slot="tab" value="pnpm">pnpm</au-tab>
        <au-tab slot="tab" value="yarn">yarn</au-tab>
        <au-tab-panel value="npm"><p>npm panel content.</p></au-tab-panel>
        <au-tab-panel value="pnpm">
          <template
            ><au-badge class="probe-template">Stamped on first selection</au-badge></template
          >
        </au-tab-panel>
        <au-tab-panel value="yarn">
          <p class="probe-plain">Plain content for the third panel.</p>
        </au-tab-panel>
      </au-tabs>
    </div>
  `,
};

const CUSTOM_INDICATOR_STYLE = html`<style>
  .custom-indicator {
    border: 2px solid var(--aurora-color-primary, #3157a4);
    border-radius: 0.5rem;
    box-sizing: border-box;
    inline-size: var(--aurora-tabs-active-inline-size);
    block-size: var(--aurora-tabs-active-block-size);
    inset-block-start: var(--aurora-tabs-active-block-start);
    inset-inline-start: var(--aurora-tabs-active-inline-start);
    pointer-events: none;
    position: absolute;
  }
</style>`;

export const CustomIndicator: Story = {
  name: 'Custom Indicator',
  render: () => html`
    <div style=${STAGE}>
      ${CUSTOM_INDICATOR_STYLE}
      <au-tabs aria-label="Custom indicator">
        <span slot="indicator" class="custom-indicator" aria-hidden="true"></span>
        ${MANAGERS.map((name) => html`<au-tab slot="tab" value=${name}>${name}</au-tab>`)}
        ${MANAGERS.map(
          (name) => html`<au-tab-panel value=${name}><p>${name} panel content.</p></au-tab-panel>`,
        )}
      </au-tabs>
    </div>
  `,
};

const MANY: TemplateResult[] = Array.from({ length: 12 }, (_, index) => {
  const value = `tab-${index + 1}`;
  return html`<au-tab slot="tab" value=${value}>Section ${index + 1}</au-tab>`;
});
const MANY_PANELS: TemplateResult[] = Array.from({ length: 12 }, (_, index) => {
  const value = `tab-${index + 1}`;
  return html`<au-tab-panel value=${value}><p>Section ${index + 1} content.</p></au-tab-panel>`;
});

export const Overflow: Story = {
  render: () => html`
    <div style="padding: 2rem;">
      <div id="tabs-overflow" style="inline-size: 320px;">
        <au-tabs aria-label="Many sections"> ${MANY} ${MANY_PANELS} </au-tabs>
      </div>
    </div>
  `,
};
