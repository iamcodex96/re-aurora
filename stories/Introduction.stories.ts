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
      ['Progress', 'feedback-progress--playground', 'au-progress'],
      ['Skeleton', 'feedback-skeleton--playground', 'au-skeleton'],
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
      ['Kbd', 'data-display-kbd--playground', 'au-kbd'],
      ['List', 'data-display-list--playground', 'au-list'],
      ['Stat', 'data-display-stat--playground', 'au-stat'],
      ['Table', 'data-display-table--playground', 'au-table'],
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

/** The six sections, in page order (docs/specs/storybook-landing-v2.md, D-L17). */
const SECTIONS = [
  ['themes', 'Themes'],
  ['components', 'Components'],
  ['install', 'Install'],
  ['principles', 'Principles'],
  ['status', 'Project status'],
  ['docs', 'Documentation'],
] as const;

const LEDE = 'Themeable, framework-agnostic Web Components, built with Stencil.';
const SUB_LEDE =
  'Semantic CSS custom properties are the theming contract, so a theme changes values, never component code. Composition comes first.';

/** Lucide icon names (spec table 2.5), all verified against `ICONS.outline`. */
const DOMAIN_ICONS = {
  Actions: 'mouse-pointer-click',
  Forms: 'text-cursor-input',
  Feedback: 'bell',
  Overlays: 'layers',
  Navigation: 'compass',
  'Data display': 'layout-grid',
  Layout: 'columns-2',
  Primitives: 'shapes',
} as const;

const THEME_ICONS = {
  default: 'sun',
  dark: 'moon',
  glass: 'sparkles',
  minimal: 'type',
} as const;

const PRINCIPLE_ICONS = {
  Accessibility: 'accessibility',
  'Test-driven': 'flask-conical',
  'Reduced motion': 'timer-off',
} as const;

const DOMAIN_DESCRIPTIONS: Record<keyof typeof DOMAIN_ICONS, string> = {
  Actions: 'Trigger an action or a navigation.',
  Forms: 'Form-associated controls with labels, hints and validation.',
  Feedback: 'Status messages, inline or as toasts.',
  Overlays: 'Content above the page: dialogs, menus, popovers and tooltips.',
  Navigation: 'Move between pages and sections.',
  'Data display': 'Present content and data.',
  Layout: 'Structure and divide the page.',
  Primitives: 'Building blocks the other components use.',
};

/** From docs/THEMING.md, "What each theme looks like" (spec table 2.7). */
const THEME_SENTENCES: Record<keyof typeof THEME_ICONS, string> = {
  default: 'Neutral and flat.',
  dark: 'Depth on a dark canvas: shadows that show, a top sheen on raised surfaces and a soft glow at the top of the canvas.',
  glass:
    'Translucent surfaces over a colorful canvas: three soft color blobs, a 24px blur with saturation, a bright edge on every surface.',
  minimal:
    'Ink on paper: square corners, an ink border, a canvas apart from the surface, no shadows and no blur.',
};

/** The install tabs (spec table 2.6). */
const INSTALL_COMMANDS = [
  ['npm', 'npm install @re-code/aurora'],
  ['pnpm', 'pnpm add @re-code/aurora'],
  ['yarn', 'yarn add @re-code/aurora'],
  ['bun', 'bun add @re-code/aurora'],
] as const;

/** The status timeline: label, badge color and state word (spec 2.4, row 5; states are hand-written). */
const MILESTONES = [
  ['Phase 5 component rollout', 'success', 'Shipped'],
  ['Phase 6 release readiness', 'warning', 'Open'],
  ['First release', 'success', 'Published'],
] as const;

const RELEASE_CHANGES = [
  'Glass, dark and minimal have their own character.',
  'New color scheme global in the toolbar.',
  'A landing page that shows it.',
];

const SHOWCASE_MARKUP = '<au-button variant="primary">Deploy</au-button>';

const THEME_OPTIONS = [
  ['default', 'Default'],
  ['dark', 'Dark'],
  ['glass', 'Glass'],
  ['minimal', 'Minimal'],
] as const;

const SCHEME_HINT =
  'Applies to Glass and Minimal. Default is light, System follows your OS, and Dark is always dark.';

const INSTALL_MODULE = [
  "import '@re-code/aurora/styles.css';",
  "import '@re-code/aurora/themes/glass.css'; // optional",
  "import '@re-code/aurora/actions/au-button';",
].join('\n');
const INSTALL_MARKUP = '<au-button variant="primary">Save</au-button>';

/** `1 component`, `13 components`: the count badge of a domain card. */
const countLabel = (count: number): string =>
  `${count} ${count === 1 ? 'component' : 'components'}`;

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
    const themeLabel = THEME_OPTIONS.find(([value]) => value === theme)?.[1] ?? 'system';
    const schemeSuffix = hasScheme ? `, ${scheme} scheme` : '';
    const componentCount = COMPONENT_GROUPS.reduce((sum, { links }) => sum + links.length, 0);

    return html`
      <main class="aurora-introduction">
        <div class="aurora-introduction__content">
          <div class="aurora-introduction__bar aurora-introduction__panel">
            <span class="aurora-introduction__brand">Aurora</span>
            <nav class="aurora-introduction__toc" aria-label="On this page">
              <ul>
                ${SECTIONS.map(([id, heading]) => html`<li><a href="#${id}">${heading}</a></li>`)}
              </ul>
            </nav>
          </div>

          <header class="aurora-introduction__hero">
            <div class="aurora-introduction__copy">
              <au-badge color="info">Pre-release</au-badge>
              <h1>Aurora</h1>
              <p class="aurora-introduction__lede aurora-introduction__lede--hero">${LEDE}</p>
              <p class="aurora-introduction__sublede">${SUB_LEDE}</p>
              <div class="aurora-introduction__actions">
                <au-button variant="primary" href="#components">Browse components</au-button>
                <au-button variant="outline" href="#install">Install</au-button>
              </div>
              <dl class="aurora-introduction__stats">
                <div>
                  <dt>components</dt>
                  <dd>${componentCount}</dd>
                </div>
                <div>
                  <dt>domains</dt>
                  <dd>${COMPONENT_GROUPS.length}</dd>
                </div>
                <div>
                  <dt>themes</dt>
                  <dd>${THEME_OPTIONS.length}</dd>
                </div>
              </dl>
            </div>

            <figure id="showcase" class="aurora-introduction__showcase aurora-introduction__panel">
              <figcaption>Live preview. Real Aurora components in the active theme.</figcaption>
              <div class="aurora-introduction__controls">
                <au-segmented-control
                  label="Theme"
                  size="small"
                  .value=${theme === 'system' ? undefined : theme}
                  @change=${(event: Event) => updateGlobals({ theme: valueOf(event) })}
                >
                  ${THEME_OPTIONS.map(
                    ([value, label]) =>
                      html`<au-segmented-option
                        value=${value}
                        label=${label}
                      ></au-segmented-option>`,
                  )}
                </au-segmented-control>
                <au-segmented-control
                  label="Color scheme"
                  size="small"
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

              <div class="aurora-introduction__board">
                <au-card variant="elevated" class="aurora-introduction__board-wide">
                  <div slot="header" class="aurora-introduction__card-head">
                    <au-avatar initials="AU" label="Aurora team"></au-avatar>
                    <p class="aurora-introduction__panel-title">Design system</p>
                    <au-badge color="success">Healthy</au-badge>
                  </div>
                  <au-tabs aria-label="Release views" selected="overview">
                    <au-tab slot="tab" value="overview">Overview</au-tab>
                    <au-tab slot="tab" value="changes">Changes</au-tab>
                    <au-tab-panel value="overview">
                      <p>Eight domains, one token contract.</p>
                      <div class="aurora-introduction__row">
                        <au-chip>Web Components</au-chip>
                        <au-chip>Stencil</au-chip>
                      </div>
                    </au-tab-panel>
                    <au-tab-panel value="changes">
                      <ul class="aurora-introduction__changes">
                        ${RELEASE_CHANGES.map((change) => html`<li>${change}</li>`)}
                      </ul>
                    </au-tab-panel>
                  </au-tabs>
                </au-card>

                <au-card variant="elevated">
                  <p slot="header" class="aurora-introduction__panel-title">Preferences</p>
                  <div class="aurora-introduction__stack">
                    <au-switch label="Notifications" checked></au-switch>
                    <au-slider label="Volume" value="60" show-value></au-slider>
                    <au-segmented-control label="View" size="small" value="list">
                      <au-segmented-option value="list" label="List"></au-segmented-option>
                      <au-segmented-option value="grid" label="Grid"></au-segmented-option>
                    </au-segmented-control>
                  </div>
                </au-card>

                <au-card variant="elevated">
                  <p slot="header" class="aurora-introduction__panel-title">Actions</p>
                  <div class="aurora-introduction__stack">
                    <div class="aurora-introduction__row">
                      <au-chip selectable>Design</au-chip>
                      <au-chip>Code</au-chip>
                    </div>
                    <div class="aurora-introduction__row">
                      <au-button variant="primary">Deploy</au-button>
                      <au-button variant="secondary">Preview</au-button>
                      <au-button variant="outline">Share</au-button>
                      <au-button variant="danger">Delete</au-button>
                    </div>
                  </div>
                </au-card>

                <au-alert variant="success" live="off" class="aurora-introduction__board-wide"
                  >Rendering with the ${themeLabel} theme${schemeSuffix}.</au-alert
                >

                <au-code-block
                  class="aurora-introduction__board-wide"
                  language="html"
                  label="Markup"
                  no-copy
                  wrap
                  .code=${SHOWCASE_MARKUP}
                ></au-code-block>
              </div>
            </figure>
          </header>

          <section id="themes" class="aurora-introduction__section" aria-labelledby="themes-title">
            <h2 id="themes-title">Themes</h2>
            <p class="aurora-introduction__lede">
              Every component reads the same semantic tokens. Switch the theme in the live preview
              above or in the Storybook toolbar.
            </p>
            <div class="aurora-introduction__themes">
              ${THEME_OPTIONS.map(
                ([value, label]) => html`
                  <div class="aurora-introduction__panel aurora-introduction__theme">
                    <au-icon icon=${THEME_ICONS[value]} size="medium" decorative></au-icon>
                    <h3>${label}</h3>
                    <p>${THEME_SENTENCES[value]}</p>
                    ${theme === value ? html`<au-badge color="success">Active</au-badge>` : nothing}
                  </div>
                `,
              )}
            </div>
          </section>

          <section
            id="components"
            class="aurora-introduction__section"
            aria-labelledby="components-title"
          >
            <h2 id="components-title">Components</h2>
            <p class="aurora-introduction__lede">
              ${componentCount} components in ${COMPONENT_GROUPS.length} domains. Every component
              has a Playground, Variants and Usage story.
            </p>
            <div class="aurora-introduction__map">
              ${COMPONENT_GROUPS.map(
                ({ heading, links }) => html`
                  <div
                    class="aurora-introduction__panel aurora-introduction__domain ${
                      heading === 'Forms' ? 'aurora-introduction__domain--wide' : ''
                    }"
                  >
                    <div class="aurora-introduction__domain-head">
                      <au-icon
                        icon=${DOMAIN_ICONS[heading as keyof typeof DOMAIN_ICONS]}
                        size="medium"
                        decorative
                      ></au-icon>
                      <h3>${heading}</h3>
                      <au-badge>${countLabel(links.length)}</au-badge>
                    </div>
                    <p>${DOMAIN_DESCRIPTIONS[heading as keyof typeof DOMAIN_ICONS]}</p>
                    <ul class="aurora-introduction__links">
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

          <section
            id="install"
            class="aurora-introduction__section"
            aria-labelledby="install-title"
          >
            <h2 id="install-title">Install</h2>
            <p class="aurora-introduction__lede">
              The package <code>@re-code/aurora</code> is published on npm. This is how you install
              and use it.
            </p>
            <div class="aurora-introduction__steps">
              <div class="aurora-introduction__panel aurora-introduction__step--wide">
                <h3>Add the package</h3>
                <au-tabs aria-label="Package manager" selected="npm">
                  ${INSTALL_COMMANDS.map(
                    ([name]) => html`<au-tab slot="tab" value=${name}>${name}</au-tab>`,
                  )}
                  ${INSTALL_COMMANDS.map(
                    ([name, command]) => html`
                      <au-tab-panel value=${name} no-tab-stop>
                        <au-code-block language="bash" label="Terminal" .code=${command}>
                        </au-code-block>
                      </au-tab-panel>
                    `,
                  )}
                </au-tabs>
              </div>
              <div class="aurora-introduction__panel aurora-introduction__step">
                <h3>Import the styles and a component</h3>
                <au-code-block
                  language="ts"
                  label="main.ts"
                  .code=${INSTALL_MODULE}
                ></au-code-block>
              </div>
              <div class="aurora-introduction__panel aurora-introduction__step">
                <h3>Use it in markup</h3>
                <au-code-block
                  language="html"
                  label="index.html"
                  .code=${INSTALL_MARKUP}
                ></au-code-block>
              </div>
            </div>
          </section>

          <section
            id="principles"
            class="aurora-introduction__section"
            aria-labelledby="principles-title"
          >
            <h2 id="principles-title">Principles</h2>
            <p class="aurora-introduction__lede">
              Three rules shape every component, from the first test to the last token.
            </p>
            <div class="aurora-introduction__principles">
              <div class="aurora-introduction__panel">
                <au-icon icon=${PRINCIPLE_ICONS.Accessibility} size="large" decorative></au-icon>
                <h3>Accessibility</h3>
                <p>
                  WCAG 2.1 AA, full keyboard support and forced colors are requirements, not extras.
                  See <code>docs/ACCESSIBILITY.md</code>.
                </p>
              </div>
              <div class="aurora-introduction__panel">
                <au-icon icon=${PRINCIPLE_ICONS['Test-driven']} size="large" decorative></au-icon>
                <h3>Test-driven</h3>
                <p>
                  Acceptance criteria first, then failing tests, then the code that passes them.
                </p>
              </div>
              <div class="aurora-introduction__panel">
                <au-icon
                  icon=${PRINCIPLE_ICONS['Reduced motion']}
                  size="large"
                  decorative
                ></au-icon>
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
            <p class="aurora-introduction__lede">
              Version <strong>${packageJson.version}</strong>, published on npm.
            </p>
            <ol class="aurora-introduction__panel aurora-introduction__timeline">
              ${MILESTONES.map(
                ([label, color, state]) =>
                  html`<li>
                    <span>${label}</span>
                    <au-badge color=${color}>${state}</au-badge>
                  </li>`,
              )}
            </ol>
          </section>

          <section id="docs" class="aurora-introduction__section" aria-labelledby="docs-title">
            <h2 id="docs-title">Documentation</h2>
            <p class="aurora-introduction__lede">
              The guides live in the repository. The Foundations stories show the tokens.
            </p>
            <div class="aurora-introduction__panel aurora-introduction__docs-band">
              <div>
                <h3>Repository files</h3>
                <ul class="aurora-introduction__docs">
                  ${DOCS.map(([path, about]) => html`<li><code>${path}</code> ${about}</li>`)}
                </ul>
              </div>
              <div>
                <h3>Foundations stories</h3>
                <ul class="aurora-introduction__foundations">
                  ${FOUNDATIONS_LINKS.map(([text, id]) => html`<li>${storyLink(id, text)}</li>`)}
                </ul>
              </div>
              <p class="aurora-introduction__colophon">
                Aurora ${packageJson.version}. Built with Stencil.
              </p>
            </div>
          </section>
        </div>
      </main>
    `;
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Introduction: Story = {};
