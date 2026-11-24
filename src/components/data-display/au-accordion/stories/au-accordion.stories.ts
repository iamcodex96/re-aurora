import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ACCORDION_MODE } from '../au-accordion.constants';
import './au-accordion.stories.scss';

interface AccordionStoryArgs {
  mode: (typeof ACCORDION_MODE)[keyof typeof ACCORDION_MODE];
  firstOpen: boolean;
  secondDisabled: boolean;
  headingLevel: 2 | 3 | 4 | 5 | 6;
}

const meta = {
  title: 'Data Display/Accordion',
  argTypes: {
    mode: { control: 'inline-radio', options: Object.values(ACCORDION_MODE) },
    firstOpen: { control: 'boolean' },
    secondDisabled: { control: 'boolean' },
    headingLevel: { control: 'inline-radio', options: [2, 3, 4, 5, 6] },
  },
  args: {
    mode: ACCORDION_MODE.multiple,
    firstOpen: true,
    secondDisabled: false,
    headingLevel: 3,
  },
  render: (args: AccordionStoryArgs) => html`
    <div class="accordion-story-stage">
      <au-accordion .mode=${args.mode}>
        <au-accordion-item .open=${args.firstOpen} .headingLevel=${args.headingLevel}>
          <span slot="heading">What is Aurora?</span>
          <p>A themeable Web Components library.</p>
        </au-accordion-item>
        <au-accordion-item .disabled=${args.secondDisabled} .headingLevel=${args.headingLevel}>
          <span slot="heading">Does it need a framework?</span>
          <p>No. Every component is a custom element.</p>
        </au-accordion-item>
        <au-accordion-item .headingLevel=${args.headingLevel}>
          <span slot="heading">Can I theme it?</span>
          <p>Yes, with custom properties and parts.</p>
        </au-accordion-item>
      </au-accordion>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A set of native disclosures. In multiple mode any number of items are open; in single mode opening one closes the others, with the rules of the native details name group. Each header holds a real heading, and au-toggle reports every change of open.',
      },
    },
  },
} satisfies Meta<AccordionStoryArgs>;

export default meta;
type Story = StoryObj<AccordionStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="accordion-story-grid">
      <section class="accordion-story-cell">
        <p class="accordion-story__caption">Closed, open and disabled</p>
        <au-accordion>
          <au-accordion-item data-variant="enabled">
            <span slot="heading">Closed item</span>
            <p>The panel of a closed item.</p>
          </au-accordion-item>
          <au-accordion-item data-variant="open" open>
            <span slot="heading">Open item</span>
            <p>The panel of an open item.</p>
          </au-accordion-item>
          <au-accordion-item data-variant="disabled" disabled>
            <span slot="heading">Disabled item</span>
            <p>A disabled header cannot be toggled by the user.</p>
          </au-accordion-item>
          <au-accordion-item data-variant="disabled-open" disabled open>
            <span slot="heading">Disabled and open</span>
            <p>It can still be open from code or a link.</p>
          </au-accordion-item>
        </au-accordion>
      </section>
      <section class="accordion-story-cell">
        <p class="accordion-story__caption">Single mode</p>
        <au-accordion mode="single">
          <au-accordion-item data-variant="single-open" open>
            <span slot="heading">First</span>
            <p>Opening another item closes this one.</p>
          </au-accordion-item>
          <au-accordion-item data-variant="single">
            <span slot="heading">Second</span>
            <p>Closing the open item leaves all of them closed.</p>
          </au-accordion-item>
          <au-accordion-item>
            <span slot="heading">Third</span>
            <p>Any opening counts, whatever caused it.</p>
          </au-accordion-item>
        </au-accordion>
      </section>
      <section class="accordion-story-cell">
        <p class="accordion-story__caption">Rich panel content</p>
        <au-accordion>
          <au-accordion-item data-variant="rich" open>
            <span slot="heading">Parameters</span>
            <ul>
              <li><code>mode</code>: multiple or single</li>
              <li><code>open</code>: on an item</li>
            </ul>
            <button type="button">Copy example</button>
          </au-accordion-item>
        </au-accordion>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="accordion-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const logToggle = (event: Event): void => {
  const target = event.target as HTMLElement;
  const output = target.closest('[data-section]')?.querySelector('output');
  if (!output) return;
  const detail = (event as CustomEvent<{ open: boolean }>).detail;
  const line = `au-toggle  ${target.id || 'item'}  open: ${String(detail.open)}`;
  output.textContent = `${line}\n${output.textContent ?? ''}`
    .trim()
    .split('\n')
    .slice(0, 4)
    .join('\n');
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="accordion-usage">
      <header class="accordion-usage__intro">
        <p class="accordion-usage__eyebrow">DATA DISPLAY / ACCORDION</p>
        <h1>Using accordions</h1>
        <p>
          <code>au-accordion</code> groups <code>au-accordion-item</code> disclosures: FAQs,
          settings sections, API reference parameters. Each item is a native
          <code>&lt;details&gt;</code> with a real heading in its summary. For a single disclosure a
          bare <code>&lt;details&gt;</code> is enough.
        </p>
      </header>

      <section class="accordion-usage__section" data-section="multiple">
        ${usageHeading(
          '01 / MULTIPLE',
          'Multiple mode',
          html`The default (<code>mode="multiple"</code>): any number of items are open, and the
          component never closes something the user opened.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion>
            <au-accordion-item open>
              <span slot="heading">What is Aurora?</span>
              <p>A themeable Web Components library.</p>
            </au-accordion-item>
            <au-accordion-item open>
              <span slot="heading">Who is it for?</span>
              <p>Teams that want accessible components without a framework lock-in.</p>
            </au-accordion-item>
          </au-accordion>
          <code>&lt;au-accordion&gt;</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="single">
        ${usageHeading(
          '02 / SINGLE',
          'Single mode',
          html`<code>mode="single"</code> copies the rules of the native
            <code>&lt;details name&gt;</code> group: any opening closes the others, all may be
            closed, and with several open at load the first (or the item opened last) stays. The
            native <code>name</code> does not cross the items' shadow roots, so the accordion
            enforces it.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion mode="single">
            <au-accordion-item open>
              <span slot="heading">First</span>
              <p>Open one of the others and this closes.</p>
            </au-accordion-item>
            <au-accordion-item>
              <span slot="heading">Second</span>
              <p>The second panel.</p>
            </au-accordion-item>
            <au-accordion-item>
              <span slot="heading">Third</span>
              <p>The third panel.</p>
            </au-accordion-item>
          </au-accordion>
          <code>&lt;au-accordion mode="single"&gt;</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="heading-level">
        ${usageHeading(
          '03 / HEADING LEVEL',
          'Heading level',
          html`The header is a real heading inside the summary, so headings can be navigated.
            <code>heading-level</code> is 1 to 6 (default 3) and never changes the look. Put
            phrasing content only in the <code>heading</code> slot: the summary is the control.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion>
            <au-accordion-item heading-level="3">
              <span slot="heading">An h3 heading</span>
              <p>heading-level="3" (the default)</p>
            </au-accordion-item>
            <au-accordion-item heading-level="4">
              <span slot="heading">An h4 heading</span>
              <p>heading-level="4"</p>
            </au-accordion-item>
          </au-accordion>
          <code>heading-level="4"</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="disabled">
        ${usageHeading(
          '04 / DISABLED',
          'Disabled items',
          html`A disabled header cannot be toggled by the pointer, Enter or Space. It stays
          focusable and reports disabled, so it can still be read and found. Code and links can
          still open it.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion>
            <au-accordion-item disabled>
              <span slot="heading">Not available yet</span>
              <p>Content that appears when the section becomes available.</p>
            </au-accordion-item>
          </au-accordion>
          <code>disabled</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="deep-link">
        ${usageHeading(
          '05 / DEEP LINK',
          'Deep links and find in page',
          html`A link to an <code>id</code> inside a closed panel opens the item (a platform
            behavior of <code>&lt;details&gt;</code>), and in single mode closes the others.
            <a class="accordion-usage__link" href="#accordion-deep-target">Jump to the answer</a>`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion mode="single">
            <au-accordion-item>
              <span slot="heading">Where do I start?</span>
              <p id="accordion-deep-target">Install the package and import a component.</p>
            </au-accordion-item>
            <au-accordion-item open>
              <span slot="heading">What else is there?</span>
              <p>More answers.</p>
            </au-accordion-item>
          </au-accordion>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="nested">
        ${usageHeading(
          '06 / NESTED',
          'Nested accordions',
          html`Items are the slotted children of their own accordion, so a nested accordion is
          independent: its single mode never closes the outer items.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion mode="single">
            <au-accordion-item open>
              <span slot="heading">Components</span>
              <au-accordion mode="single">
                <au-accordion-item heading-level="4" open>
                  <span slot="heading">Data display</span>
                  <p>Badge, card, chip, accordion.</p>
                </au-accordion-item>
                <au-accordion-item heading-level="4">
                  <span slot="heading">Forms</span>
                  <p>Input, select, switch.</p>
                </au-accordion-item>
              </au-accordion>
            </au-accordion-item>
            <au-accordion-item>
              <span slot="heading">Foundations</span>
              <p>Tokens, themes, utilities.</p>
            </au-accordion-item>
          </au-accordion>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="standalone-item">
        ${usageHeading(
          '07 / STANDALONE ITEM',
          'A standalone item',
          html`An <code>au-accordion-item</code> outside an accordion is a styled disclosure. There
            is no single mode and no warning.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion-item>
            <span slot="heading">A lone disclosure</span>
            <p>It works without a parent.</p>
          </au-accordion-item>
          <code>&lt;au-accordion-item&gt;</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="animation">
        ${usageHeading(
          '08 / ANIMATION',
          'Height animation',
          html`The panel height animates with CSS (<code>::details-content</code> and
            <code>interpolate-size</code>) for <code>--aurora-accordion-duration</code>, 180ms by
            default. Reduced motion, and a duration of <code>0s</code>, open instantly. Engines
            without those features open instantly too.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion style="--aurora-accordion-duration: 500ms">
            <au-accordion-item>
              <span slot="heading">A slower panel</span>
              <p>--aurora-accordion-duration: 500ms</p>
            </au-accordion-item>
          </au-accordion>
          <au-accordion style="--aurora-accordion-duration: 0s">
            <au-accordion-item>
              <span slot="heading">No animation</span>
              <p>--aurora-accordion-duration: 0s</p>
            </au-accordion-item>
          </au-accordion>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="events">
        ${usageHeading(
          '09 / EVENTS',
          'The au-toggle event',
          html`<code>au-toggle</code> fires from the item on every change of <code>open</code>,
            whatever caused it, with <code>{ open }</code>. It bubbles, is composed and is not
            cancelable. In single mode the opened item reports first, then each item it closed.`,
        )}
        <div class="accordion-usage__sample" @au-toggle=${logToggle}>
          <au-accordion mode="single">
            <au-accordion-item id="first">
              <span slot="heading">First</span>
              <p>Open me.</p>
            </au-accordion-item>
            <au-accordion-item id="second">
              <span slot="heading">Second</span>
              <p>Then open me.</p>
            </au-accordion-item>
          </au-accordion>
          <output class="accordion-usage__log" aria-label="au-toggle log"></output>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="rtl">
        ${usageHeading(
          '10 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`The layout is logical: the chevron sits at the inline end and is mirrored, and the
          text aligns to the inline start.`,
        )}
        <div dir="rtl" class="accordion-usage__sample">
          <au-accordion>
            <au-accordion-item open>
              <span slot="heading">What is Aurora?</span>
              <p>A themeable Web Components library.</p>
            </au-accordion-item>
          </au-accordion>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="accordion-usage__section" data-section="theming">
        ${usageHeading(
          '11 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-accordion-*</code> property with a fallback to a
            semantic token.`,
        )}
        <div class="accordion-usage__sample">
          <au-accordion class="accordion-usage__themed">
            <au-accordion-item open>
              <span slot="heading">A themed accordion</span>
              <p>Border, summary color, heading size and panel padding are overridden.</p>
            </au-accordion-item>
          </au-accordion>
          <code
            >--aurora-accordion-border-color, --aurora-accordion-heading-font-size,
            --aurora-accordion-content-padding</code
          >
        </div>
      </section>
    </main>
  `,
};
