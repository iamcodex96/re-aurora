import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './Interactions.scss';

const meta = {
  title: 'Foundations/Interactions',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Shared focus, disabled and interaction-state foundations. Use Tab to inspect visible keyboard focus; semantic states remain owned by each component.',
      },
    },
  },
  render: () => html`
    <main class="interaction-foundation">
      <header class="interaction-foundation__intro">
        <p class="interaction-foundation__eyebrow">FOUNDATIONS / INTERACTIONS</p>
        <h1>Predictable, accessible interaction</h1>
        <p>
          Components share focus and disabled treatments while retaining ownership of selected,
          invalid, expanded and read-only states.
        </p>
      </header>

      <section class="interaction-foundation__section" aria-labelledby="interaction-focus-title">
        <header class="interaction-foundation__heading">
          <span>01 / FOCUS</span>
          <h2 id="interaction-focus-title">Keyboard focus</h2>
          <p>Press Tab to see the same focus ring used by Aurora's interactive primitives.</p>
        </header>
        <div class="interaction-foundation__grid">
          <article class="interaction-foundation__sample">
            <button class="interaction-demo__button" type="button">Focusable action</button>
            <code>:focus-visible</code>
            <small>Two-pixel outline with a consistent offset and semantic focus color.</small>
          </article>
          <article class="interaction-foundation__sample">
            <label for="interaction-focus-field">Text field</label>
            <input
              id="interaction-focus-field"
              class="interaction-demo__input"
              type="text"
              value="Keyboard focus"
            />
            <code>focus ring</code>
            <small>Focus remains visible on native controls as well as custom elements.</small>
          </article>
          <article class="interaction-foundation__sample">
            <a class="interaction-demo__link" href="#interaction-disabled-title">Focusable link</a>
            <code>outline-offset</code>
            <small>Focus indication does not depend on color alone.</small>
          </article>
        </div>
      </section>

      <section class="interaction-foundation__section" aria-labelledby="interaction-states-title">
        <header class="interaction-foundation__heading">
          <span>02 / STATES</span>
          <h2 id="interaction-states-title">Component-owned states</h2>
          <p>
            Shared foundations define common treatment; components decide when each semantic state
            applies.
          </p>
        </header>
        <div class="interaction-foundation__grid">
          <article class="interaction-foundation__sample">
            <button class="interaction-demo__button" type="button" aria-pressed="true">
              Selected
            </button>
            <code>aria-pressed="true"</code>
            <small>Selected state is communicated semantically.</small>
          </article>
          <article class="interaction-foundation__sample">
            <button class="interaction-demo__button" type="button" disabled>Disabled</button>
            <code>:disabled</code>
            <small>Shared cursor and opacity tokens provide a consistent disabled treatment.</small>
          </article>
          <article class="interaction-foundation__sample">
            <label for="interaction-invalid-field">Invalid value</label>
            <input
              id="interaction-invalid-field"
              class="interaction-demo__input interaction-demo__input--invalid"
              type="email"
              aria-invalid="true"
              value="not-an-email"
            />
            <code>aria-invalid="true"</code>
            <small
              >Validation state belongs to the form control, not the generic interaction
              layer.</small
            >
          </article>
        </div>
      </section>

      <section class="interaction-foundation__section" aria-labelledby="interaction-tokens-title">
        <header class="interaction-foundation__heading">
          <span>03 / TOKENS</span>
          <h2 id="interaction-tokens-title">Themeable interaction values</h2>
          <p>
            Override these custom properties to tune the shared treatment without rewriting
            component selectors.
          </p>
        </header>
        <dl class="interaction-foundation__tokens">
          <div>
            <dt><code>--aurora-focus-ring-width</code></dt>
            <dd>2px</dd>
          </div>
          <div>
            <dt><code>--aurora-focus-ring-offset</code></dt>
            <dd>2px</dd>
          </div>
          <div>
            <dt><code>--aurora-focus-ring-color</code></dt>
            <dd>Semantic focus color</dd>
          </div>
          <div>
            <dt><code>--aurora-disabled-opacity</code></dt>
            <dd>0.58</dd>
          </div>
          <div>
            <dt><code>--aurora-disabled-cursor</code></dt>
            <dd>not-allowed</dd>
          </div>
        </dl>
      </section>
    </main>
  `,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;
export const InteractionStates: Story = {};
