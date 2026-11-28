import { html, nothing } from 'lit';
import { useGlobals } from 'storybook/preview-api';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import packageJson from '../package.json';
import './Introduction.scss';

/** One `[link text, story id, tag]` entry per documented component (docs/specs/storybook-landing.md, table 2.1). */
type ComponentLink = readonly [text: string, id: string, tag: string];

const COMPONENT_GROUPS: ReadonlyArray<{ heading: string; links: readonly ComponentLink[] }> = [
  { heading: 'Actions', links: [['Button', 'actions-button--playground', 'au-button']] },
  {
    heading: 'Forms',
    links: [
      ['Checkbox', 'forms-checkbox--playground', 'au-checkbox'],
      ['Combobox', 'forms-combobox--playground', 'au-combobox'],
      ['Field', 'forms-field--playground', 'au-field'],
      ['Input', 'forms-input--playground', 'au-input'],
      ['Label', 'forms-label--playground', 'au-label'],
      ['Number Input', 'forms-number-input--playground', 'au-number-input'],
      ['Radio', 'forms-radio--playground', 'au-radio'],
      ['Radio Group', 'forms-radio-group--playground', 'au-radio-group'],
      ['Segmented Control', 'forms-segmented-control--playground', 'au-segmented-control'],
      ['Select', 'forms-select--playground', 'au-select'],
      ['Slider', 'forms-slider--playground', 'au-slider'],
      ['Switch', 'forms-switch--playground', 'au-switch'],
      ['Textarea', 'forms-textarea--playground', 'au-textarea'],
    ],
  },
  {
    heading: 'Feedback',
    links: [
      ['Alert', 'feedback-alert--playground', 'au-alert'],
      ['Toast', 'feedback-toast--playground', 'au-toast'],
    ],
  },
  {
    heading: 'Overlays',
    links: [
      ['Dialog', 'overlays-dialog--playground', 'au-dialog'],
      ['Menu', 'overlays-menu--playground', 'au-menu'],
      ['Popover', 'overlays-popover--playground', 'au-popover'],
      ['Tooltip', 'overlays-tooltip--playground', 'au-tooltip'],
    ],
  },
  {
    heading: 'Navigation',
    links: [
      ['Breadcrumb', 'navigation-breadcrumb--playground', 'au-breadcrumb'],
      ['Nav Group', 'navigation-nav-group--playground', 'au-nav-group'],
      ['Nav Link', 'navigation-nav-link--playground', 'au-nav-link'],
      ['Navbar', 'navigation-navbar--playground', 'au-navbar'],
      ['Sidebar Nav', 'navigation-sidebar-nav--playground', 'au-sidebar-nav'],
      ['Tabs', 'navigation-tabs--playground', 'au-tabs'],
      ['TOC', 'navigation-toc--playground', 'au-toc'],
    ],
  },
  {
    heading: 'Data display',
    links: [
      ['Accordion', 'data-display-accordion--playground', 'au-accordion'],
      ['Avatar', 'data-display-avatar--playground', 'au-avatar'],
      ['Badge', 'data-display-badge--playground', 'au-badge'],
      ['Card', 'data-display-card--playground', 'au-card'],
      ['Chip', 'data-display-chip--playground', 'au-chip'],
      ['Code Block', 'data-display-code-block--playground', 'au-code-block'],
    ],
  },
  {
    heading: 'Layout',
    links: [
      ['Container', 'layout-container--playground', 'au-container'],
      ['Divider', 'layout-divider--playground', 'au-divider'],
      ['Splitter', 'layout-splitter--playground', 'au-splitter'],
    ],
  },
  { heading: 'Primitives', links: [['Icon', 'primitives-icon--playground', 'au-icon']] },
];

const FOUNDATIONS_LINKS: ReadonlyArray<readonly [text: string, id: string]> = [
  ['Design tokens', 'foundations-design-tokens--color-tokens'],
  ['Typography', 'foundations-typography--typography-scale'],
  ['Borders', 'foundations-borders--border-scale'],
  ['Constants', 'foundations-constants--core-scales'],
  ['Interactions', 'foundations-interactions--interaction-states'],
  ['Responsive', 'foundations-responsive--breakpoint-catalogue'],
];

const DOCS: ReadonlyArray<readonly [path: string, about: string]> = [
  ['README.md', 'Overview, principles and development commands.'],
  ['docs/THEMING.md', 'Tokens, themes and color schemes.'],
  ['docs/ACCESSIBILITY.md', 'Accessibility requirements and contracts.'],
  ['docs/TESTING.md', 'Test layers, naming and commands.'],
  ['docs/COMPONENT_CONVENTIONS.md', 'How components are built and documented.'],
  ['docs/COMPONENT_CATALOG.md', 'The component catalogue and its direction.'],
  ['docs/EVENTS.md', 'Event names and payloads.'],
  ['docs/ICONS.md', 'Icon names and loading.'],
  ['docs/ROADMAP.md', 'Phases, working agreement and open items.'],
];

const SECTIONS = [
  ['about', 'What Aurora is'],
  ['install', 'Install'],
  ['components', 'Components'],
  ['themes', 'Themes'],
  ['principles', 'Principles'],
  ['status', 'Project status'],
  ['docs', 'Documentation'],
] as const;

const THEME_OPTIONS = [
  ['default', 'Default'],
  ['dark', 'Dark'],
  ['glass', 'Glass'],
  ['minimal', 'Minimal'],
] as const;

const SCHEME_HINT =
  'Applies to Glass and Minimal. Default is light, System follows your OS, and Dark is always dark.';

const INSTALL_TERMINAL = 'npm install @re-code/aurora';
const INSTALL_MODULE = [
  "import '@re-code/aurora/styles.css';",
  "import '@re-code/aurora/themes/glass.css'; // optional",
  "import '@re-code/aurora/actions/au-button';",
].join('\n');
const INSTALL_MARKUP = '<au-button variant="primary">Save</au-button>';

/** A link to another story. It leaves the preview iframe, so the manager follows it (D-L7). */
const storyLink = (id: string, text: string) =>
  html`<a href="./?path=/story/${id}" target="_top">${text}</a>`;

type ValueHost = HTMLElement & { value?: string };
const valueOf = (event: Event): string => (event.target as ValueHost).value ?? '';

const meta = {
  title: 'Introduction',
  tags: ['!autodocs'],
  parameters: {
    controls: { disable: true },
  },
  render: () => {
    const [globals, updateGlobals] = useGlobals();
    const theme = String(globals.theme ?? 'default');
    const scheme = globals.colorScheme === 'dark' ? 'dark' : 'light';
    const hasScheme = theme === 'glass' || theme === 'minimal';

    return html`
      <main class="aurora-introduction">
        <div class="aurora-introduction__content">
          <header class="aurora-introduction__intro">
            <h1>Aurora</h1>
            <p class="aurora-introduction__lede">
              A themeable, framework-agnostic Web Components library built with Stencil.
            </p>
          </header>

          <nav class="aurora-introduction__toc" aria-label="On this page">
            <ul>
              ${SECTIONS.map(([id, heading]) => html`<li><a href="#${id}">${heading}</a></li>`)}
            </ul>
          </nav>

          <section id="about" class="aurora-introduction__section" aria-labelledby="about-title">
            <h2 id="about-title">What Aurora is</h2>
            <p>
              Aurora is a themeable, framework-agnostic Web Components library and design-system
              foundation, built with Stencil. Semantic CSS custom properties are the theming
              contract, so a theme changes values and never component code.
            </p>
            <p>
              Composition comes first: components are added only when recurring needs, accessibility
              contracts and theming justify them.
            </p>
          </section>

          <section
            id="install"
            class="aurora-introduction__section"
            aria-labelledby="install-title"
          >
            <h2 id="install-title">Install</h2>
            <p>
              The package <code>@re-code/aurora</code> is not published yet. This is how you will
              use it once a first beta is released.
            </p>
            <div class="aurora-introduction__code">
              <au-code-block language="bash" label="Terminal" .code=${INSTALL_TERMINAL}>
              </au-code-block>
              <au-code-block language="ts" label="main.ts" .code=${INSTALL_MODULE}></au-code-block>
              <au-code-block
                language="html"
                label="index.html"
                .code=${INSTALL_MARKUP}
              ></au-code-block>
            </div>
          </section>

          <section
            id="components"
            class="aurora-introduction__section"
            aria-labelledby="components-title"
          >
            <h2 id="components-title">Components</h2>
            <p>Every component has a Playground, Variants and Usage story.</p>
            <div class="aurora-introduction__map">
              ${COMPONENT_GROUPS.map(
                ({ heading, links }) => html`
                  <div class="aurora-introduction__group">
                    <h3>${heading}</h3>
                    <ul>
                      ${links.map(
                        ([text, id, tag]) =>
                          html`<li>${storyLink(id, text)} <code>${tag}</code></li>`,
                      )}
                    </ul>
                  </div>
                `,
              )}
            </div>
          </section>

          <section id="themes" class="aurora-introduction__section" aria-labelledby="themes-title">
            <h2 id="themes-title">Themes</h2>
            <p>
              Switch the theme and the color scheme here. The controls drive the same toolbar
              globals as the Storybook toolbar, so the whole page, and every story, follows them.
            </p>
            <div class="aurora-introduction__controls">
              <au-segmented-control
                label="Theme"
                .value=${theme === 'system' ? undefined : theme}
                @change=${(event: Event) => updateGlobals({ theme: valueOf(event) })}
              >
                ${THEME_OPTIONS.map(
                  ([value, label]) =>
                    html`<au-segmented-option value=${value} label=${label}></au-segmented-option>`,
                )}
              </au-segmented-control>
              <au-segmented-control
                label="Color scheme"
                hint=${SCHEME_HINT}
                .value=${scheme}
                ?disabled=${!hasScheme}
                @change=${(event: Event) => updateGlobals({ colorScheme: valueOf(event) })}
              >
                <au-segmented-option value="light" label="Light"></au-segmented-option>
                <au-segmented-option value="dark" label="Dark"></au-segmented-option>
              </au-segmented-control>
            </div>
            ${
              theme === 'system'
                ? html`<p class="aurora-introduction__note">
                    The theme follows the system preference.
                  </p>`
                : nothing
            }
            <au-card class="aurora-introduction__demo">
              <h3 slot="header">Live preview</h3>
              <div class="aurora-introduction__row">
                <au-button variant="primary">Primary</au-button>
                <au-button variant="secondary">Secondary</au-button>
                <au-button variant="outline">Outline</au-button>
                <au-button variant="danger">Danger</au-button>
              </div>
              <div class="aurora-introduction__row">
                <au-badge color="success">Stable</au-badge>
                <au-chip>Draft</au-chip>
                <au-chip selectable>Selectable</au-chip>
                <au-switch label="Notifications"></au-switch>
              </div>
              <au-alert variant="info">Components read the active theme through tokens.</au-alert>
            </au-card>
          </section>

          <section
            id="principles"
            class="aurora-introduction__section"
            aria-labelledby="principles-title"
          >
            <h2 id="principles-title">Principles</h2>
            <div class="aurora-introduction__principles">
              <div>
                <h3>Accessibility</h3>
                <p>
                  WCAG 2.1 AA, full keyboard support and forced colors are requirements, not extras.
                  See <code>docs/ACCESSIBILITY.md</code>.
                </p>
              </div>
              <div>
                <h3>Test-driven</h3>
                <p>
                  Acceptance criteria first, then failing tests, then the code that passes them.
                </p>
              </div>
              <div>
                <h3>Reduced motion</h3>
                <p>
                  The motion tokens drop to <code>0ms</code> under
                  <code>prefers-reduced-motion</code>.
                </p>
              </div>
            </div>
          </section>

          <section id="status" class="aurora-introduction__section" aria-labelledby="status-title">
            <h2 id="status-title">Project status</h2>
            <p>
              Version <strong>${packageJson.version}</strong>, not published yet. The Phase 5
              component rollout (Steps 1 to 8) has shipped. Its follow-ups and Phase 6 (release
              readiness) remain open, and a first beta needs owner approval.
            </p>
          </section>

          <section id="docs" class="aurora-introduction__section" aria-labelledby="docs-title">
            <h2 id="docs-title">Documentation</h2>
            <p>These files live in the repository:</p>
            <ul class="aurora-introduction__docs">
              ${DOCS.map(([path, about]) => html`<li><code>${path}</code> ${about}</li>`)}
            </ul>
            <h3>Foundations stories</h3>
            <ul class="aurora-introduction__foundations">
              ${FOUNDATIONS_LINKS.map(([text, id]) => html`<li>${storyLink(id, text)}</li>`)}
            </ul>
          </section>
        </div>
      </main>
    `;
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Introduction: Story = {};
