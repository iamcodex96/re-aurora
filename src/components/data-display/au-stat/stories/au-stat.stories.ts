import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import {
  STAT_INTENT,
  STAT_LIVE,
  STAT_SIZE,
  STAT_TREND,
  type StatIntent,
  type StatLive,
  type StatSize,
  type StatTrend,
} from '../au-stat.constants';
import './au-stat.stories.scss';

interface StatStoryArgs {
  label: string;
  value: string;
  unit: string;
  delta: string;
  trend: StatTrend | '';
  intent: StatIntent;
  live: StatLive;
  size: StatSize;
  description: string;
  upLabel: string;
  downLabel: string;
  flatLabel: string;
  emptyLabel: string;
}

const meta = {
  title: 'Data Display/Stat',
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    unit: { control: 'text' },
    delta: { control: 'text' },
    trend: { control: 'inline-radio', options: ['', ...Object.values(STAT_TREND)] },
    intent: { control: 'inline-radio', options: Object.values(STAT_INTENT) },
    live: { control: 'inline-radio', options: Object.values(STAT_LIVE) },
    size: { control: 'inline-radio', options: Object.values(STAT_SIZE) },
    description: { control: 'text' },
    upLabel: { control: 'text' },
    downLabel: { control: 'text' },
    flatLabel: { control: 'text' },
    emptyLabel: { control: 'text' },
  },
  args: {
    label: 'Median frame',
    value: '16.7',
    unit: 'ms',
    delta: '+0.4 ms',
    trend: STAT_TREND.up,
    intent: STAT_INTENT.danger,
    live: STAT_LIVE.off,
    size: STAT_SIZE.medium,
    description: 'vs previous run',
    upLabel: 'Up',
    downLabel: 'Down',
    flatLabel: 'Unchanged',
    emptyLabel: 'No data',
  },
  render: (args: StatStoryArgs) => html`
    <div class="stat-story-stage">
      <au-stat
        .label=${args.label}
        .value=${args.value}
        .unit=${args.unit}
        .delta=${args.delta}
        .trend=${args.trend === '' ? undefined : args.trend}
        .intent=${args.intent}
        .live=${args.live}
        .size=${args.size}
        .upLabel=${args.upLabel}
        .downLabel=${args.downLabel}
        .flatLabel=${args.flatLabel}
        .emptyLabel=${args.emptyLabel}
      >
        ${args.description ? html`<span slot="description">${args.description}</span>` : null}
      </au-stat>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A metric tile: a label, a value with an optional unit, and an optional change with a direction. One native description list per stat. The direction (trend) and the good-or-bad color (intent) are independent. live="polite" announces value changes through the shared announcer, never on first render.',
      },
    },
  },
} satisfies Meta<StatStoryArgs>;

export default meta;
type Story = StoryObj<StatStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="stat-story-grid">
      <section class="stat-story-cell" data-variant="value-unit">
        <p class="stat-story__caption">Label, value and unit</p>
        <au-stat label="Frame time" value="16.7" unit="ms"></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="neutral">
        <p class="stat-story__caption">Neutral delta, up</p>
        <au-stat
          label="Canvas draw time"
          value="4.2"
          unit="ms"
          delta="+0.1 ms"
          trend="up"
        ></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="success">
        <p class="stat-story__caption">Success delta (throughput up is good)</p>
        <au-stat
          label="Throughput"
          value="1,204"
          unit="ops/s"
          delta="+8 %"
          trend="up"
          intent="success"
        ></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="danger">
        <p class="stat-story__caption">Danger delta (frame time up is bad)</p>
        <au-stat
          label="Median frame"
          value="16.7"
          unit="ms"
          delta="+0.4 ms"
          trend="up"
          intent="danger"
        ></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="trend-down">
        <p class="stat-story__caption">Down is good here</p>
        <au-stat
          label="Memory"
          value="212"
          unit="MB"
          delta="−12 MB"
          trend="down"
          intent="success"
        ></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="trend-flat">
        <p class="stat-story__caption">Flat</p>
        <au-stat label="Dropped frames" value="0" delta="0" trend="flat"></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="arrow-only">
        <p class="stat-story__caption">Trend without a delta</p>
        <au-stat label="Errors" value="3" trend="up" intent="danger"></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="empty">
        <p class="stat-story__caption">Empty value</p>
        <au-stat label="Last run" value="" unit="ms"></au-stat>
      </section>
      <section class="stat-story-cell" data-variant="description">
        <p class="stat-story__caption">With a description</p>
        <au-stat label="Median frame" value="16.7" unit="ms" delta="+0.4 ms" trend="up">
          <span slot="description">vs previous run</span>
        </au-stat>
      </section>
      <section class="stat-story-cell" data-variant="sizes">
        <p class="stat-story__caption">Sizes</p>
        <div class="stat-story-row">
          <au-stat label="Small" value="16.7" unit="ms" size="small"></au-stat>
          <au-stat label="Medium" value="16.7" unit="ms" size="medium"></au-stat>
          <au-stat label="Large" value="16.7" unit="ms" size="large"></au-stat>
        </div>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="stat-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="stat-usage">
      <header class="stat-usage__intro">
        <p class="stat-usage__eyebrow">DATA DISPLAY / STAT</p>
        <h1>Using stats</h1>
        <p>
          <code>au-stat</code> shows one metric: a label, a value, an optional unit and an optional
          change. It is a native description list with no ARIA, it paints no surface, and it does no
          number formatting.
        </p>
      </header>

      <section class="stat-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Label and value',
          html`<code>label</code> is the term and <code>value</code> is the definition. Both are
            plain text, rendered as written.`,
        )}
        <div class="stat-usage__sample">
          <au-stat label="Frame time" value="16.7"></au-stat>
          <code>label="Frame time" value="16.7"</code>
        </div>
      </section>

      <section class="stat-usage__section" data-section="unit">
        ${usageHeading(
          '02 / UNIT',
          'Unit',
          html`<code>unit</code> follows the value after one space, so the pair reads as one phrase:
            <code>16.7 ms</code>. Do not put the unit inside <code>value</code>.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms"></au-stat>
            <code>unit="ms"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Share" value="42" unit="%"></au-stat>
            <code>unit="%"</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="trend">
        ${usageHeading(
          '03 / TREND',
          'Direction',
          html`<code>trend</code> adds a decorative icon and a visually hidden word
            (<code>Up</code>, <code>Down</code>, <code>Unchanged</code>) before the
            <code>delta</code>. Put the sign in the delta text. Without <code>trend</code> there is
            no icon and no word.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" delta="+3 %" trend="up"></au-stat>
            <code>trend="up"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" delta="−3 %" trend="down"></au-stat>
            <code>trend="down"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" delta="0 %" trend="flat"></au-stat>
            <code>trend="flat"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" delta="+3 %"></au-stat>
            <code>delta only, no trend</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="intent">
        ${usageHeading(
          '04 / INTENT',
          'Direction is not good or bad',
          html`<code>intent</code> colors the delta row only: <code>neutral</code> (default),
            <code>success</code> or <code>danger</code>. The component never infers it from the
            trend: a frame time going up is bad, a throughput going up is good. Say "better" or
            "worse" in words when it matters.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat
              label="Frame time"
              value="16.7"
              unit="ms"
              delta="+3 % (slower)"
              trend="up"
              intent="danger"
            ></au-stat>
            <code>trend="up" intent="danger"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat
              label="Throughput"
              value="1,204"
              unit="ops/s"
              delta="+8 %"
              trend="up"
              intent="success"
            ></au-stat>
            <code>trend="up" intent="success"</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="empty">
        ${usageHeading(
          '05 / EMPTY',
          'No value yet',
          html`A blank <code>value</code> renders a dash that is hidden from assistive technology
            and a visually hidden <code>empty-label</code> (<code>No data</code>). It is a state,
            not an error: nothing is logged.`,
        )}
        <div class="stat-usage__sample">
          <au-stat label="Last run" value="" unit="ms"></au-stat>
          <code>value=""</code>
        </div>
      </section>

      <section class="stat-usage__section" data-section="sizes">
        ${usageHeading(
          '06 / SIZES',
          'Sizes',
          html`<code>size</code> sets the font size of the value: <code>small</code>,
            <code>medium</code> (default) or <code>large</code>.
            <code>--aurora-stat-value-font-size</code> overrides any of them.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" size="small"></au-stat>
            <code>size="small"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms"></au-stat>
            <code>size="medium"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms" size="large"></au-stat>
            <code>size="large"</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="description">
        ${usageHeading(
          '07 / DESCRIPTION',
          'Description and start slots',
          html`<code>slot="description"</code> adds a secondary line ("vs previous run", a sparkline
            with its own text summary). <code>slot="start"</code> puts a decorative icon before the
            label. Slotted content is never announced and must not be interactive.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat label="Median frame" value="16.7" unit="ms" delta="+0.4 ms" trend="up">
              <span slot="description">vs previous run</span>
            </au-stat>
            <code>slot="description"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Frame time" value="16.7" unit="ms">
              <au-icon slot="start" icon="minus" decorative></au-icon>
            </au-stat>
            <code>slot="start"</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="in-card">
        ${usageHeading(
          '08 / IN A CARD',
          'A tile is a stat in a card',
          html`<code>au-stat</code> has no surface. Put it in an <code>au-card</code> for a tile.`,
        )}
        <div class="stat-usage__sample">
          <au-card class="stat-usage__card">
            <au-stat label="Median frame" value="16.7" unit="ms" delta="+0.4 ms" trend="up">
              <span slot="description">vs previous run</span>
            </au-stat>
          </au-card>
          <code>&lt;au-card&gt;&lt;au-stat&gt;&lt;/au-stat&gt;&lt;/au-card&gt;</code>
        </div>
      </section>

      <section class="stat-usage__section" data-section="row">
        ${usageHeading(
          '09 / A ROW OF STATS',
          'List, not description list',
          html`Each stat is its own one-item description list, so lay several out as a
            <code>ul role="list"</code> (or a grid). Never place an <code>au-stat</code> inside your
            own <code>dl</code>.`,
        )}
        <ul role="list" class="stat-usage__kpis" aria-label="Benchmark summary">
          <li>
            <au-stat
              label="Median frame"
              value="16.7"
              unit="ms"
              delta="+0.4 ms"
              trend="up"
              intent="danger"
            ></au-stat>
          </li>
          <li>
            <au-stat
              label="Throughput"
              value="1,204"
              unit="ops/s"
              delta="+8 %"
              trend="up"
              intent="success"
            ></au-stat>
          </li>
          <li>
            <au-stat label="Dropped frames" value="0" delta="0" trend="flat"></au-stat>
          </li>
        </ul>
      </section>

      <section class="stat-usage__section" data-section="live">
        ${usageHeading(
          '10 / LIVE',
          'Announcing changes',
          html`<code>live="polite"</code> announces a change through the shared announcer: for
            example <code>Benchmark status, Finished</code>. It never announces on first render or
            while the stat is hidden. Keep frame-rate telemetry <code>off</code>: it would chatter.`,
        )}
        <div class="stat-usage__sample">
          <au-stat label="Benchmark status" value="Finished" live="polite"></au-stat>
          <code>live="polite"</code>
        </div>
      </section>

      <section class="stat-usage__section" data-section="localization">
        ${usageHeading(
          '11 / LOCALIZATION',
          'Direction words and empty state',
          html`The text is yours: format numbers with <code>Intl.NumberFormat</code>. The hidden
            words are <code>up-label</code>, <code>down-label</code>, <code>flat-label</code> and
            <code>empty-label</code>.`,
        )}
        <div class="stat-usage__row">
          <div class="stat-usage__sample">
            <au-stat
              label="Temps d'image"
              value="16,7"
              unit="ms"
              delta="−3 %"
              trend="down"
              intent="success"
              down-label="Baisse"
            ></au-stat>
            <code>down-label="Baisse"</code>
          </div>
          <div class="stat-usage__sample">
            <au-stat label="Dernier essai" value="" empty-label="Aucune donnée"></au-stat>
            <code>empty-label="Aucune donnée"</code>
          </div>
        </div>
      </section>

      <section class="stat-usage__section" data-section="rtl">
        ${usageHeading(
          '12 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`The layout is logical: the trend icon sits at the inline start of the delta row. The
          icons are not mirrored, because up and down do not depend on direction.`,
        )}
        <div class="stat-usage__sample">
          <div dir="rtl" class="stat-usage__rtl">
            <au-stat
              label="زمن الإطار"
              value="16.7"
              unit="ms"
              delta="+3 %"
              trend="up"
              intent="danger"
              up-label="ارتفاع"
            ></au-stat>
          </div>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="stat-usage__section" data-section="theming">
        ${usageHeading(
          '13 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-stat-*</code> property with a fallback to a semantic
            token. In forced colors every text and the icon are <code>CanvasText</code>; the icon
            and the hidden word keep the direction.`,
        )}
        <div class="stat-usage__sample">
          <au-stat
            class="stat-usage__themed"
            label="Median frame"
            value="16.7"
            unit="ms"
            delta="+0.4 ms"
            trend="up"
            intent="danger"
          ></au-stat>
          <code
            >--aurora-stat-label-color, --aurora-stat-value-color,
            --aurora-stat-value-font-weight</code
          >
        </div>
      </section>
    </main>
  `,
};
