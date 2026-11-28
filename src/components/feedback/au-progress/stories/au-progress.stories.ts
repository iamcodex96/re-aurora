import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { announce } from '../../../../shared/live-announcer';
import { PROGRESS_SIZE, type ProgressSize } from '../au-progress.constants';
import './au-progress.stories.scss';

interface ProgressStoryArgs {
  label: string;
  hideLabel: boolean;
  value: number;
  max: number;
  valueText: string;
  showValue: boolean;
  size: ProgressSize;
  indeterminate: boolean;
}

const meta = {
  title: 'Feedback/Progress',
  argTypes: {
    label: { control: 'text', description: 'Required accessible name.' },
    hideLabel: { control: 'boolean' },
    value: { control: { type: 'number', min: 0, step: 1 } },
    max: { control: { type: 'number', min: 1, step: 1 } },
    valueText: {
      control: 'text',
      description: '`aria-valuetext` and the readout text, for example "2 of 5 steps".',
    },
    showValue: { control: 'boolean' },
    size: { control: 'inline-radio', options: Object.values(PROGRESS_SIZE) },
    indeterminate: { control: 'boolean', description: 'Unsets `value`.' },
  },
  args: {
    label: 'Upload',
    hideLabel: false,
    value: 40,
    max: 100,
    valueText: '',
    showValue: true,
    size: PROGRESS_SIZE.medium,
    indeterminate: false,
  },
  render: (args: ProgressStoryArgs) => html`
    <div class="progress-story-stage">
      <au-progress
        .label=${args.label}
        .hideLabel=${args.hideLabel}
        .value=${args.indeterminate ? undefined : args.value}
        .max=${args.max}
        .valueText=${args.valueText}
        .showValue=${args.showValue}
        .size=${args.size}
      ></au-progress>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A linear progress bar that wraps a native progress element, with a required name, determinate and indeterminate modes, an optional readout and two sizes. It never announces: report milestones through announce().',
      },
    },
  },
} satisfies Meta<ProgressStoryArgs>;

export default meta;
type Story = StoryObj<ProgressStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="progress-story-grid">
      <section class="progress-story-cell" data-variant="determinate">
        <p class="progress-story__caption">Determinate, labelled</p>
        <au-progress label="Upload" value="40"></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="readout">
        <p class="progress-story__caption">With a readout</p>
        <au-progress label="Upload" value="40" show-value></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="hide-label">
        <p class="progress-story__caption">Hidden label</p>
        <au-progress label="Timeline progress" value="41" hide-label></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="indeterminate">
        <p class="progress-story__caption">Indeterminate</p>
        <au-progress label="Loading results" hide-label></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="small">
        <p class="progress-story__caption">Small</p>
        <au-progress label="Small bar" value="60" size="small" hide-label></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="medium">
        <p class="progress-story__caption">Medium</p>
        <au-progress label="Medium bar" value="60" size="medium" hide-label></au-progress>
      </section>
      <section class="progress-story-cell" data-variant="hairline">
        <p class="progress-story__caption">Hairline, 2px</p>
        <au-progress
          label="Loading scene"
          hide-label
          size="small"
          style="--aurora-progress-block-size: 2px"
        ></au-progress>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="progress-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (markup: unknown, code: string, wide = false) => html`
  <div class="progress-usage__sample${wide ? ' progress-usage__sample--wide' : ''}">
    ${markup}
    <code>${code}</code>
  </div>
`;

const RUN_STEPS = 5;
const RUN_STEP_MS = 250;

/** The "Run" button of the `announcing` section: announce the start, step the bar, announce the end. */
function runTask(event: Event): void {
  const section = (event.currentTarget as HTMLElement).closest<HTMLElement>(
    '[data-section="announcing"]',
  );
  const bar = section?.querySelector<HTMLElement & { value?: number; max?: number }>('au-progress');
  const status = section?.querySelector<HTMLElement>('[data-status]');
  const button = event.currentTarget as HTMLButtonElement;
  if (!bar || !status || button.disabled) return;
  button.disabled = true;
  bar.value = 0;
  status.textContent = 'Exporting…';
  announce('Export started', { key: 'progress-usage-start' });
  const max = bar.max ?? 100;
  let step = 0;
  const timer = window.setInterval(() => {
    step += 1;
    bar.value = (max / RUN_STEPS) * step;
    if (step < RUN_STEPS) return;
    window.clearInterval(timer);
    status.textContent = 'Export finished';
    announce('Export finished', { key: 'progress-usage-done' });
    button.disabled = false;
  }, RUN_STEP_MS);
}

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="progress-usage">
      <header class="progress-usage__intro">
        <p class="progress-usage__eyebrow">FEEDBACK / PROGRESS</p>
        <h1>Using progress bars</h1>
        <p>
          <code>au-progress</code> wraps a native <code>&lt;progress&gt;</code>, so the role, the
          value and the indeterminate mode come from the platform. It adds a required name, a
          readout tied to the value, one owner of <code>aria-valuetext</code> and themed styling. It
          never announces: report milestones with <code>announce()</code>.
        </p>
      </header>

      <section class="progress-usage__section" data-section="determinate">
        ${usageHeading(
          '01 / DETERMINATE',
          'A known amount',
          html`<code>value</code> from 0 to <code>max</code> (default 100). A value outside the
            range is clamped; <code>0</code> is determinate.`,
        )}
        <div class="progress-usage__row">
          ${sample(html`<au-progress label="Upload" value="40"></au-progress>`, 'value="40"')}
          ${sample(
            html`<au-progress label="Steps" value="3" max="4"></au-progress>`,
            'value="3" max="4"',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="indeterminate">
        ${usageHeading(
          '02 / INDETERMINATE',
          'An unknown amount',
          html`Leave <code>value</code> unset (or not a finite number). The bar slides a segment;
            under reduced motion it is static stripes.`,
        )}
        <div class="progress-usage__row">
          ${sample(html`<au-progress label="Loading results"></au-progress>`, 'no value')}
        </div>
      </section>

      <section class="progress-usage__section" data-section="label">
        ${usageHeading(
          '03 / LABEL',
          'A required accessible name',
          html`<code>label</code> is visible by default; <code>hide-label</code> keeps the name as
            an <code>aria-label</code> on the bar. A host <code>aria-label</code> is not forwarded,
            because it would leave a nameless generic node around the bar. A missing label warns
            once.`,
        )}
        <div class="progress-usage__row">
          ${sample(html`<au-progress label="Upload" value="40"></au-progress>`, 'label="Upload"')}
          ${sample(
            html`<au-progress label="Timeline progress" value="40" hide-label></au-progress>`,
            'label="Timeline progress" hide-label',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="value-text">
        ${usageHeading(
          '04 / VALUE TEXT',
          'What a screen reader says',
          html`<code>value-text</code> becomes <code>aria-valuetext</code> and the readout text. It
            also works while indeterminate.`,
        )}
        <div class="progress-usage__row">
          ${sample(
            html`<au-progress
              label="Steps"
              value="2"
              max="5"
              value-text="2 of 5 steps"
              show-value
            ></au-progress>`,
            'value-text="2 of 5 steps"',
          )}
          ${sample(
            html`<au-progress label="Run" value-text="Preparing…" show-value></au-progress>`,
            'indeterminate, value-text="Preparing…"',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="show-value">
        ${usageHeading(
          '05 / SHOW VALUE',
          'A visible readout, hidden from the tree',
          html`<code>show-value</code> shows the localized percent beside the label, in the language
            of the nearest ancestor with a <code>lang</code>. The readout is always
            <code>aria-hidden</code>: the bar already exposes its value.`,
        )}
        <div class="progress-usage__row">
          ${sample(
            html`<div lang="en">
              <au-progress label="Upload" value="41" show-value></au-progress>
            </div>`,
            'lang="en"',
          )}
          ${sample(
            html`<div lang="fr">
              <au-progress label="Envoi" value="41" show-value></au-progress>
            </div>`,
            'lang="fr"',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="sizes">
        ${usageHeading(
          '06 / SIZES',
          'Two presets and a custom property',
          html`<code>size</code> is <code>small</code> (0.25rem) or <code>medium</code> (0.5rem,
            default). Any other thickness is <code>--aurora-progress-block-size</code>.`,
        )}
        <div class="progress-usage__row">
          ${sample(
            html`<au-progress label="Small" value="60" size="small"></au-progress>`,
            'size="small"',
          )}
          ${sample(
            html`<au-progress label="Medium" value="60" size="medium"></au-progress>`,
            'size="medium"',
          )}
          ${sample(
            html`<au-progress
              label="Hairline"
              value="60"
              size="small"
              style="--aurora-progress-block-size: 2px"
            ></au-progress>`,
            '--aurora-progress-block-size: 2px',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="announcing">
        ${usageHeading(
          '07 / ANNOUNCING',
          'Milestones, not every step',
          html`The component is not a live region. Announce the start and the end once each with
            <code>announce()</code> from <code>@re-code/aurora/announcer</code>; never wrap a bar or
            its readout in <code>aria-live</code>, which announces every step. "Run" announces
            twice: started and finished.`,
        )}
        <div class="progress-usage__sample progress-usage__sample--wide">
          <au-progress label="Export" value="0" show-value></au-progress>
          <div class="progress-usage__run">
            <button type="button" class="progress-usage__button" data-run @click=${runTask}>
              Run
            </button>
            <span class="progress-usage__status" data-status>Ready</span>
          </div>
        </div>
      </section>

      <section class="progress-usage__section" data-section="loading-region">
        ${usageHeading(
          '08 / LOADING REGION',
          'aria-busy on the region',
          html`For a region that is loading, set <code>aria-busy="true"</code> on the region (not on
            the bar) and clear it when the content arrives. Use an indeterminate bar for the visual,
            or <code>au-skeleton</code> for the shape of the content.`,
        )}
        <div class="progress-usage__sample progress-usage__sample--wide">
          <section
            class="progress-usage__region"
            aria-busy="true"
            aria-labelledby="progress-runs-title"
          >
            <h3 id="progress-runs-title">Latest runs</h3>
            <au-progress label="Loading latest runs" hide-label size="small"></au-progress>
          </section>
        </div>
      </section>

      <section class="progress-usage__section" data-section="rtl">
        ${usageHeading(
          '09 / RIGHT TO LEFT',
          'The fill follows the text direction',
          html`The fill grows from the inline start and the readout sits at the inline end of the
          header.`,
        )}
        <div class="progress-usage__row">
          ${sample(
            html`<div dir="rtl" lang="ar">
              <au-progress label="Upload" value="40" show-value></au-progress>
            </div>`,
            'dir="rtl"',
          )}
        </div>
      </section>

      <section class="progress-usage__section" data-section="theming">
        ${usageHeading(
          '10 / THEMING',
          'Custom properties',
          html`<code>--aurora-progress-fill</code>, <code>--aurora-progress-track</code>,
            <code>--aurora-progress-radius</code>, <code>--aurora-progress-block-size</code> and the
            label, value, gap and timing properties restyle the bar. Under forced colors the fill is
            <code>Highlight</code> on a <code>Canvas</code> track with a border.`,
        )}
        <div class="progress-usage__row">
          ${sample(
            html`<div class="progress-usage__themed">
              <au-progress label="Upload" value="60" show-value></au-progress>
            </div>`,
            'restyled with custom properties',
          )}
        </div>
      </section>
    </main>
  `,
};
