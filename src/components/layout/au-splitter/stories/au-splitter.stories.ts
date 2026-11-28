import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { SPLITTER_ORIENTATION } from '../au-splitter.constants';
import './au-splitter.stories.scss';

interface SplitterStoryArgs {
  orientation: (typeof SPLITTER_ORIENTATION)[keyof typeof SPLITTER_ORIENTATION];
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  disabled: boolean;
}

const panes = (start = 'Editor', end = 'Preview') => html`
  <div slot="start" class="splitter-pane">${start}</div>
  <div slot="end" class="splitter-pane splitter-pane--end">${end}</div>
`;

const meta = {
  title: 'Layout/Splitter',
  argTypes: {
    orientation: { control: 'inline-radio', options: Object.values(SPLITTER_ORIENTATION) },
    value: { control: { type: 'number', min: 0, max: 100 } },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
  },
  args: {
    orientation: SPLITTER_ORIENTATION.horizontal,
    value: 50,
    min: 0,
    max: 100,
    step: 5,
    label: 'Resize the editor and the preview',
    disabled: false,
  },
  render: (args: SplitterStoryArgs) => html`
    <div class="splitter-story-stage">
      <au-splitter
        orientation=${args.orientation}
        .value=${args.value}
        .min=${args.min}
        .max=${args.max}
        .step=${args.step}
        label=${args.label}
        ?disabled=${args.disabled}
      >
        ${panes()}
      </au-splitter>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A resizable two-pane layout with the window splitter semantics: a focusable separator with a percentage value, arrow, Home, End and Enter keys, pointer drag, RTL support and one au-splitter-change event per interaction.',
      },
    },
  },
} satisfies Meta<SplitterStoryArgs>;

export default meta;
type Story = StoryObj<SplitterStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="splitter-story-grid">
      <au-splitter data-variant="default" label="Default split" value="40">
        ${panes()}
      </au-splitter>
      <au-splitter data-variant="vertical" orientation="vertical" label="Vertical split" value="40">
        ${panes('Top', 'Bottom')}
      </au-splitter>
      <au-splitter data-variant="limits" label="Limited split" min="20" max="80" step="10">
        ${panes('Between 20% and 80%', 'The rest')}
      </au-splitter>
      <au-splitter data-variant="disabled" label="Locked split" value="30" disabled>
        ${panes('Fixed', 'Fixed')}
      </au-splitter>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="splitter-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const showStored = (event: Event): void => {
  const detail = (event as CustomEvent<{ value: number }>).detail;
  const output = (event.currentTarget as HTMLElement).parentElement?.querySelector('output');
  // A real page would call localStorage.setItem here. The story keeps the value on screen only.
  if (output) output.textContent = `stored value: ${detail.value}`;
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="splitter-usage">
      <header class="splitter-usage__intro">
        <p class="splitter-usage__eyebrow">LAYOUT / SPLITTER</p>
        <h1>Using splitters</h1>
        <p>
          <code>au-splitter</code> divides a container between two panes and lets the user move the
          boundary. The separator is a focusable <code>role="separator"</code> with a value, so it
          works with the keyboard, a pointer and assistive technology. Put the panes in the
          <code>start</code> and <code>end</code> slots, and give the splitter a name with
          <code>label</code> when the page has more than one. <code>value</code> is the start pane's
          share in percent, and <code>au-splitter-change</code> fires once per interaction.
        </p>
      </header>

      <section class="splitter-usage__section" data-section="horizontal">
        ${usageHeading(
          '01 / HORIZONTAL',
          'Panes side by side',
          html`<code>orientation="horizontal"</code> (the default) puts the panes side by side. The
            separator is a vertical bar: ArrowLeft and ArrowRight move it by <code>step</code>.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample">
            <au-splitter label="Resize code and preview" value="35">
              ${panes('Code', 'Preview')}
            </au-splitter>
            <code>value="35"</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="vertical">
        ${usageHeading(
          '02 / VERTICAL',
          'Panes stacked',
          html`<code>orientation="vertical"</code> stacks the panes, so the separator is a
            horizontal bar and ArrowUp and ArrowDown move it. Give the host a definite height: a
            percentage cannot divide an auto height.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample splitter-usage__sample--tall">
            <au-splitter orientation="vertical" label="Resize list and detail" value="40">
              ${panes('List', 'Detail')}
            </au-splitter>
            <code>orientation="vertical"</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="limits">
        ${usageHeading(
          '03 / LIMITS AND STEP',
          'min, max and step',
          html`<code>min</code> and <code>max</code> bound <code>value</code> (a percentage), and
            <code>step</code> sets the arrow key increment. Home and End jump to the bounds.
            Dragging is not snapped to <code>step</code>. A <code>min</code> above
            <code>max</code> is swapped, with one warning.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample">
            <au-splitter label="Resize between 20 and 80" min="20" max="80" step="10">
              ${panes('Start', 'End')}
            </au-splitter>
            <code>min="20" max="80" step="10"</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="collapse">
        ${usageHeading(
          '04 / COLLAPSE',
          'Enter collapses the start pane',
          html`Enter collapses the start pane to <code>min</code>. Pressed again, it restores the
            value from before the collapse. Set <code>min</code> to a larger number to collapse to a
            narrow strip instead of nothing.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample">
            <au-splitter label="Resize the sidebar" value="30">
              ${panes('Sidebar', 'Content')}
            </au-splitter>
            <code>Enter</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="persistence">
        ${usageHeading(
          '05 / PERSISTENCE',
          'Store the value from the event',
          html`The component stores nothing. <code>au-splitter-change</code> fires once per key and
            once at the end of a drag, never per pointer move, so it is the place to persist the
            value. Set <code>value</code> back on load.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample">
            <au-splitter
              label="Resize the editor and the preview"
              @au-splitter-change=${showStored}
            >
              ${panes('Editor', 'Preview')}
            </au-splitter>
            <output aria-live="polite">stored value: none yet</output>
            <code>localStorage.setItem('split', String(event.detail.value))</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="rtl">
        ${usageHeading(
          '06 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context the start pane is at the right. ArrowLeft grows
            it and a drag to the left grows it. <code>value</code> is still the start pane's share.`,
        )}
        <div class="splitter-usage__grid" dir="rtl">
          <article class="splitter-usage__sample">
            <au-splitter label="Resize right to left" value="60">
              ${panes('Start', 'End')}
            </au-splitter>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="splitter-usage__section" data-section="theming">
        ${usageHeading(
          '07 / THEMING',
          'Custom properties',
          html`Every part of the look is a <code>--aurora-splitter-*</code> custom property that
            falls back to the semantic tokens, so all four themes work without extra work. The
            handle stays at least 3:1 against the canvas, so keep that when you change its color.`,
        )}
        <div class="splitter-usage__grid">
          <article class="splitter-usage__sample">
            <au-splitter class="splitter-usage__themed" label="Resize themed panes">
              ${panes('Start', 'End')}
            </au-splitter>
            <code>--aurora-splitter-handle-size: 4px</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
