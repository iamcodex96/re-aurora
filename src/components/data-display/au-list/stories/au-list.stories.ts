import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { LIST_SIZE, type ListSize } from '../au-list.constants';
import './au-list.stories.scss';

interface ListStoryArgs {
  size: ListSize;
  dividers: boolean;
  label: string;
}

const meta = {
  title: 'Data Display/List',
  argTypes: {
    size: { control: 'inline-radio', options: Object.values(LIST_SIZE) },
    dividers: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    size: LIST_SIZE.medium,
    dividers: false,
    label: 'Motion modules',
  },
  render: (args: ListStoryArgs) => html`
    <div class="list-story-stage">
      <au-list aria-label=${args.label} size=${args.size} ?dividers=${args.dividers}>
        <au-list-item href="#list-story-tween" current="page">
          <au-icon slot="leading" icon="info" decorative></au-icon>
          Tween
          <span slot="description">Interpolates values over time</span>
          <span slot="trailing">3 min</span>
        </au-list-item>
        <au-list-item href="#list-story-spring">
          <au-icon slot="leading" icon="circle-check" decorative></au-icon>
          Spring
          <span slot="description">Damped harmonic motion</span>
          <au-badge slot="trailing" color="success">New</au-badge>
        </au-list-item>
        <au-list-item>
          <au-icon slot="leading" icon="user-round" decorative></au-icon>
          Easings
          <span slot="description">A static row has no link</span>
        </au-list-item>
        <au-list-item href="#list-story-frames" disabled>
          <au-icon slot="leading" icon="minus" decorative></au-icon>
          Frames
          <span slot="description">Unavailable</span>
        </au-list-item>
      </au-list>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A list of rows. The host is the list and is named by the consumer. A row with an href is one native link stretched over the whole row: one tab stop, one focus ring, the title as its name and the subtitle as its description. au-list-item has no stories of its own.',
      },
    },
  },
} satisfies Meta<ListStoryArgs>;

export default meta;
type Story = StoryObj<ListStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="list-story-grid">
      <section class="list-story-cell" data-variant="static">
        <p class="list-story__caption">Static rows</p>
        <au-list aria-label="Static rows">
          <au-list-item>
            <au-icon slot="leading" icon="info" decorative></au-icon>
            Frame budget
            <span slot="description">16.7 ms per frame</span>
            <span slot="trailing">60 fps</span>
          </au-list-item>
          <au-list-item>
            <au-icon slot="leading" icon="circle-check" decorative></au-icon>
            Layout
            <span slot="description">No forced reflow</span>
          </au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="links">
        <p class="list-story__caption">Link rows</p>
        <au-list aria-label="Link rows">
          <au-list-item href="#list-variants-tween">
            <au-icon slot="leading" icon="info" decorative></au-icon>
            Tween
            <span slot="description">Interpolates values over time</span>
            <span slot="trailing">3 min</span>
          </au-list-item>
          <au-list-item href="#list-variants-spring">Spring</au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="current">
        <p class="list-story__caption">Current</p>
        <au-list aria-label="Current row">
          <au-list-item href="#list-variants-now" current="page">
            Springs
            <span slot="description">The page you are on</span>
          </au-list-item>
          <au-list-item href="#list-variants-other">Easings</au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="disabled">
        <p class="list-story__caption">Disabled</p>
        <au-list aria-label="Disabled row">
          <au-list-item href="#list-variants-off" disabled>Frames</au-list-item>
          <au-list-item href="#list-variants-on">Timelines</au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="dividers">
        <p class="list-story__caption">Dividers</p>
        <au-list aria-label="Dividers" dividers>
          <au-list-item href="#list-variants-a">First</au-list-item>
          <au-list-item href="#list-variants-b">Second</au-list-item>
          <au-list-item href="#list-variants-c">Third</au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="small">
        <p class="list-story__caption">Small</p>
        <au-list aria-label="Small rows" size="small">
          <au-list-item href="#list-variants-s1">Compact one</au-list-item>
          <au-list-item href="#list-variants-s2">Compact two</au-list-item>
        </au-list>
      </section>

      <section class="list-story-cell" data-variant="new-tab">
        <p class="list-story__caption">New tab</p>
        <au-list aria-label="New tab">
          <au-list-item href="https://example.com/docs" target="_blank">Documentation</au-list-item>
        </au-list>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="list-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="list-usage">
      <header class="list-usage__intro">
        <p class="list-usage__eyebrow">DATA DISPLAY / LIST</p>
        <h1>Using lists</h1>
        <p>
          <code>au-list</code> and <code>au-list-item</code> lay out rows: a leading mark, a title,
          a description and trailing metadata. Their reason to exist is the link row: one native
          link per row with a whole-row hit area, one tab stop and one focus ring. For a plain list
          of text, write <code>&lt;ul role="list"&gt;</code>. Import both tags.
        </p>
      </header>

      <section class="list-usage__section" data-section="static">
        ${usageHeading(
          '01 / STATIC',
          'Rows without a link',
          html`An <code>au-list-item</code> with no <code>href</code> is a
            <code>listitem</code> with a title. Nothing in it takes focus.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Static rows">
            <au-list-item>Frame budget</au-list-item>
            <au-list-item>Layout</au-list-item>
          </au-list>
          <code>&lt;au-list-item&gt;Frame budget&lt;/au-list-item&gt;</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="leading-trailing">
        ${usageHeading(
          '02 / LEADING AND TRAILING',
          'Slots at both ends',
          html`<code>slot="leading"</code> takes a decorative icon or avatar.
            <code>slot="trailing"</code> takes short metadata or a badge. Mark icons
            <code>decorative</code>: neither slot is part of a link's name.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Leading and trailing">
            <au-list-item>
              <au-icon slot="leading" icon="user-round" decorative></au-icon>
              Ada Lovelace
              <au-badge slot="trailing" color="success">Owner</au-badge>
            </au-list-item>
          </au-list>
          <code>slot="leading" slot="trailing"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="description">
        ${usageHeading(
          '03 / DESCRIPTION',
          'A subtitle',
          html`<code>slot="description"</code> holds a second line. In a link row it is the link's
            accessible description, not part of its name.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="With descriptions">
            <au-list-item href="#list-usage-tween">
              Tween
              <span slot="description">Interpolates values over time</span>
            </au-list-item>
          </au-list>
          <code>slot="description"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="links">
        ${usageHeading(
          '04 / LINK ROWS',
          'The whole row is the link',
          html`A non-blank <code>href</code> renders one native link around the title, stretched
            over the row. A click anywhere on the row follows it, and Tab stops once per row. Text
            in a link row cannot be selected by dragging.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Link rows">
            <au-list-item href="#list-usage-springs">
              <au-icon slot="leading" icon="info" decorative></au-icon>
              Springs
              <span slot="description">Damped harmonic motion</span>
              <span slot="trailing" aria-hidden="true">&rsaquo;</span>
            </au-list-item>
            <au-list-item href="#list-usage-easings">Easings</au-list-item>
          </au-list>
          <code>href="#list-usage-springs"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="current">
        ${usageHeading(
          '05 / CURRENT',
          'The row you are on',
          html`<code>current="page"</code> sets <code>aria-current</code> on the link and draws a
            bar at the inline start with a heavier title. A static row with
            <code>current="step"</code> puts the state on the row itself. A router writes
            <code>current</code>; the component never infers it.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Current row">
            <au-list-item href="#list-usage-now" current="page">Springs</au-list-item>
            <au-list-item href="#list-usage-other">Easings</au-list-item>
          </au-list>
          <au-list aria-label="Steps">
            <au-list-item current="step">Choose a plan</au-list-item>
            <au-list-item>Pay</au-list-item>
          </au-list>
          <code>current="page" / current="step"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="disabled">
        ${usageHeading(
          '06 / DISABLED',
          'An unavailable link',
          html`<code>disabled</code> on a link row removes the <code>href</code>, takes it out of
            the Tab order and cancels its click. A static row ignores <code>disabled</code>.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Disabled row">
            <au-list-item href="#list-usage-off" disabled>Frames</au-list-item>
            <au-list-item href="#list-usage-on">Timelines</au-list-item>
          </au-list>
          <code>disabled</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="new-tab">
        ${usageHeading(
          '07 / NEW TAB',
          'target="_blank"',
          html`A new-tab link adds <code>noopener noreferrer</code>, an icon and a visually hidden
            text. <code>new-tab-label</code> localizes the text.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="New tab">
            <au-list-item href="https://example.com/docs" target="_blank"
              >Documentation</au-list-item
            >
            <au-list-item
              href="https://example.com/fr"
              target="_blank"
              new-tab-label="(nouvel onglet)"
              >Documentation</au-list-item
            >
          </au-list>
          <code>target="_blank" new-tab-label="(nouvel onglet)"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="navigation">
        ${usageHeading(
          '08 / NAVIGATION',
          'A named nav around a list',
          html`For a short list of destinations, put the list in a <code>nav</code> named by its
            heading and name the list too. The list is not a composite widget: there are no arrow
            keys, every row is its own tab stop.`,
        )}
        <div class="list-usage__sample">
          <nav aria-labelledby="list-usage-nav-heading">
            <h3 id="list-usage-nav-heading" class="list-usage__nav-heading">Visual Lab</h3>
            <au-list aria-labelledby="list-usage-nav-heading">
              <au-list-item href="#list-usage-lab-springs" current="page">
                <au-icon slot="leading" icon="info" decorative></au-icon>
                Springs
                <span slot="description">Damped harmonic motion</span>
              </au-list-item>
              <au-list-item href="#list-usage-lab-easings">
                <au-icon slot="leading" icon="circle-check" decorative></au-icon>
                Easings
              </au-list-item>
            </au-list>
          </nav>
          <code>&lt;nav aria-labelledby&gt;&lt;au-list aria-labelledby&gt;</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="settings-control">
        ${usageHeading(
          '09 / A CONTROL IN A STATIC ROW',
          'One control, no link',
          html`A static row may hold one control, such as a switch in the trailing slot. That
          control is the row's only tab stop. A link row must not hold a control: it would sit under
          the link and the component warns once.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Settings" dividers>
            <au-list-item>
              Notifications
              <span slot="description">Email me about new modules</span>
              <au-switch slot="trailing" aria-label="Notifications"></au-switch>
            </au-list-item>
            <au-list-item>
              Analytics
              <au-switch slot="trailing" aria-label="Analytics"></au-switch>
            </au-list-item>
          </au-list>
          <code>&lt;au-switch slot="trailing"&gt;</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="log">
        ${usageHeading(
          '10 / A LOG',
          'Another role: wrap the list',
          html`The list owns <code>role="list"</code>, and a consumer role is overwritten. For a
            live log, wrap the list: <code>&lt;div role="log" aria-live="polite"&gt;</code>.`,
        )}
        <div class="list-usage__sample">
          <div role="log" aria-live="polite" aria-label="Event log">
            <au-list size="small" aria-label="Events">
              <au-list-item>
                <au-icon slot="leading" icon="info" decorative></au-icon>
                tween started
              </au-list-item>
              <au-list-item>
                <au-icon slot="leading" icon="circle-check" decorative></au-icon>
                tween finished
              </au-list-item>
            </au-list>
          </div>
          <code>&lt;div role="log"&gt;&lt;au-list size="small"&gt;</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="dividers">
        ${usageHeading(
          '11 / DIVIDERS',
          'A border between rows',
          html`<code>dividers</code> draws a border above every row but the first. They are borders,
            so forced colors keep them.`,
        )}
        <div class="list-usage__sample">
          <au-list aria-label="Dividers" dividers>
            <au-list-item href="#list-usage-d1">First</au-list-item>
            <au-list-item href="#list-usage-d2">Second</au-list-item>
            <au-list-item href="#list-usage-d3">Third</au-list-item>
          </au-list>
          <code>dividers</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="sizes">
        ${usageHeading(
          '12 / SIZES',
          'Small and medium',
          html`<code>size</code> is <code>small</code> or <code>medium</code> (the default). It maps
            the Flux <code>density</code> values: <code>compact</code> is <code>small</code>,
            <code>comfortable</code> is <code>medium</code>.`,
        )}
        <div class="list-usage__row">
          <div class="list-usage__sample">
            <au-list aria-label="Small" size="small">
              <au-list-item href="#list-usage-sm1">Small row</au-list-item>
              <au-list-item href="#list-usage-sm2">Small row</au-list-item>
            </au-list>
            <code>size="small"</code>
          </div>
          <div class="list-usage__sample">
            <au-list aria-label="Medium" size="medium">
              <au-list-item href="#list-usage-md1">Medium row</au-list-item>
              <au-list-item href="#list-usage-md2">Medium row</au-list-item>
            </au-list>
            <code>size="medium"</code>
          </div>
        </div>
      </section>

      <section class="list-usage__section" data-section="naming">
        ${usageHeading(
          '13 / NAMING',
          'Name the list on the host',
          html`The component writes no name. Use <code>aria-label</code>, or
            <code>aria-labelledby</code> pointing to a heading in your own tree.`,
        )}
        <div class="list-usage__sample">
          <h3 id="list-usage-naming-heading" class="list-usage__nav-heading">Modules</h3>
          <au-list aria-labelledby="list-usage-naming-heading">
            <au-list-item href="#list-usage-n1">Tween</au-list-item>
          </au-list>
          <code>aria-labelledby="list-usage-naming-heading"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="router">
        ${usageHeading(
          '14 / ROUTER',
          'Cancel the native click',
          html`There is no router property and no navigate event. A router cancels the composed
            <code>click</code> at the document and navigates itself; the event target there is the
            <code>au-list-item</code>.`,
        )}
        <div class="list-usage__sample">
          <pre class="list-usage__code"><code>document.addEventListener('click', (event) => {
  const item = event.target.closest?.('au-list-item[href]');
  if (!item) return;
  event.preventDefault();
  router.push(item.getAttribute('href'));
});</code></pre>
        </div>
      </section>

      <section class="list-usage__section" data-section="rtl">
        ${usageHeading(
          '15 / RIGHT TO LEFT',
          'Logical layout',
          html`Leading sits at the inline start, trailing at the inline end, and the current bar on
          the inline-start edge.`,
        )}
        <div class="list-usage__sample" dir="rtl">
          <au-list aria-label="RTL">
            <au-list-item href="#list-usage-rtl" current="page">
              <au-icon slot="leading" icon="info" decorative></au-icon>
              عنوان
              <span slot="description">وصف</span>
              <span slot="trailing">3</span>
            </au-list-item>
          </au-list>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="list-usage__section" data-section="theming">
        ${usageHeading(
          '16 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-list-*</code> property with a fallback to a semantic
            token. Forced colors use system colors, and reduced motion removes the hover transition.`,
        )}
        <div class="list-usage__sample">
          <au-list class="list-usage__themed" aria-label="Themed" dividers>
            <au-list-item href="#list-usage-t1" current="page">Themed</au-list-item>
            <au-list-item href="#list-usage-t2">Themed</au-list-item>
          </au-list>
          <code>--aurora-list-item-hover-background, --aurora-list-item-radius</code>
        </div>
      </section>
    </main>
  `,
};
