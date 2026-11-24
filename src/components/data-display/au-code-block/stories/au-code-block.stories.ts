import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { demoHighlighter } from './demo-highlighter';
import './au-code-block.stories.scss';

interface CodeBlockStoryArgs {
  code: string;
  language: string;
  label: string;
  lineNumbers: boolean;
  highlightLines: string;
  wrap: boolean;
  noCopy: boolean;
  noDedent: boolean;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  highlight: boolean;
}

const TS_SAMPLE = [
  "import { copyText } from '@re-code/aurora/clipboard';",
  '',
  '// Copy the install command and report the outcome.',
  "const command = 'npm i @re-code/aurora';",
  'const result = await copyText(command);',
  'if (!result.ok) console.warn(result.reason, 42, true);',
].join('\n');

const BASH_SAMPLE = [
  '# Install the library and start Storybook',
  'npm install @re-code/aurora --save',
  'export STORYBOOK_PORT=6006',
  'npm run storybook -- --port "$STORYBOOK_PORT"',
].join('\n');

const HTML_SAMPLE = '<au-code-block language="ts" label="demo.ts" line-numbers></au-code-block>';
const DIFF_SAMPLE = ['@@ -1,2 +1,2 @@', '-npm i old-package', '+npm i @re-code/aurora'].join('\n');
const REGEX_SAMPLE = '/^lang(?:uage)?-(.+)$/gi';
const LONG_LINE =
  'const message = "This single line is intentionally long so that the block needs to scroll sideways, and the scroll region becomes reachable with the keyboard.";';

const meta = {
  title: 'Data Display/Code Block',
  argTypes: {
    code: { control: 'text' },
    language: { control: 'select', options: ['', 'ts', 'bash', 'html', 'diff'] },
    label: { control: 'text' },
    lineNumbers: { control: 'boolean' },
    highlightLines: { control: 'text' },
    wrap: { control: 'boolean' },
    noCopy: { control: 'boolean' },
    noDedent: { control: 'boolean' },
    copyLabel: { control: 'text' },
    copiedLabel: { control: 'text' },
    copyFailedLabel: { control: 'text' },
    highlight: { control: 'boolean' },
  },
  args: {
    code: TS_SAMPLE,
    language: 'ts',
    label: 'copy.ts',
    lineNumbers: true,
    highlightLines: '5',
    wrap: false,
    noCopy: false,
    noDedent: false,
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    copyFailedLabel: 'Copy failed',
    highlight: true,
  },
  render: (args: CodeBlockStoryArgs) => html`
    <div class="code-story-stage">
      <au-code-block
        .code=${args.code}
        .highlighter=${args.highlight ? demoHighlighter : undefined}
        language=${args.language}
        label=${args.label}
        highlight-lines=${args.highlightLines}
        copy-label=${args.copyLabel}
        copied-label=${args.copiedLabel}
        copy-failed-label=${args.copyFailedLabel}
        ?line-numbers=${args.lineNumbers}
        ?wrap=${args.wrap}
        ?no-copy=${args.noCopy}
        ?no-dedent=${args.noDedent}
      ></au-code-block>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable block of source code with a copy button, optional line numbers and highlighted lines, a keyboard-reachable scroll region, and a highlighter you plug in (Aurora bundles none). The stories use a tiny demo tokenizer.',
      },
    },
  },
} satisfies Meta<CodeBlockStoryArgs>;

export default meta;
type Story = StoryObj<CodeBlockStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="code-story-grid">
      <section class="code-story-cell" data-variant="default">
        <p class="code-story__caption">Default</p>
        <au-code-block code="npm i @re-code/aurora"></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="label">
        <p class="code-story__caption">Label and language</p>
        <au-code-block
          label="install.sh"
          language="bash"
          .code=${BASH_SAMPLE}
          .highlighter=${demoHighlighter}
        ></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="lines">
        <p class="code-story__caption">Line numbers and highlighted lines</p>
        <au-code-block
          label="copy.ts"
          language="ts"
          line-numbers
          highlight-lines="4-5"
          .code=${TS_SAMPLE}
          .highlighter=${demoHighlighter}
        ></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="wrap">
        <p class="code-story__caption">Wrapped</p>
        <au-code-block wrap line-numbers .code=${LONG_LINE}></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="scroll">
        <p class="code-story__caption">Scrolling (keyboard reachable)</p>
        <au-code-block label="Long line" .code=${LONG_LINE}></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="no-copy">
        <p class="code-story__caption">Without the copy button</p>
        <au-code-block
          no-copy
          label="read-only.sh"
          language="bash"
          .code=${BASH_SAMPLE}
        ></au-code-block>
      </section>
      <section class="code-story-cell" data-variant="palette">
        <p class="code-story__caption">Token palette (every default-colored scope)</p>
        <au-code-block
          label="comment, keyword, string, number, constant"
          language="ts"
          line-numbers
          highlight-lines="2"
          .code=${'// A comment\nconst count = 42;\nconst label = "text";\nif (count) return true;'}
          .highlighter=${demoHighlighter}
        ></au-code-block>
        <au-code-block
          label="tag, attribute, string"
          language="html"
          .code=${HTML_SAMPLE}
          .highlighter=${demoHighlighter}
        ></au-code-block>
        <au-code-block
          label="inserted, deleted"
          language="diff"
          .code=${DIFF_SAMPLE}
          .highlighter=${demoHighlighter}
        ></au-code-block>
        <au-code-block
          label="regexp"
          language="regex"
          .code=${REGEX_SAMPLE}
          .highlighter=${demoHighlighter}
        ></au-code-block>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="code-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="code-usage">
      <header class="code-usage__intro">
        <p class="code-usage__eyebrow">DATA DISPLAY / CODE BLOCK</p>
        <h1>Using code blocks</h1>
        <p>
          <code>au-code-block</code> shows source code with a copy button. The source is a property
          or the light DOM, the highlighter is yours, and what you copy is exactly what you see.
        </p>
      </header>

      <section class="code-usage__section" data-section="source">
        ${usageHeading(
          '01 / SOURCE',
          'Property or light DOM',
          html`A string <code>code</code> property wins, including <code>''</code>. Without it, the
            first <code>pre</code>, then <code>code</code>, then the host text is the source. It is
            normalized: line endings, edge blank lines and common indentation.`,
        )}
        <div class="code-usage__pair">
          <div class="code-usage__sample">
            <au-code-block language="bash" code="npm i @re-code/aurora"></au-code-block>
            <code>code="npm i @re-code/aurora"</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block>
              <pre><code class="language-ts">
                const total = items.length;
                console.log(total);
              </code></pre>
            </au-code-block>
            <code>&lt;pre&gt;&lt;code class="language-ts"&gt;</code>
          </div>
        </div>
      </section>

      <section class="code-usage__section" data-section="language">
        ${usageHeading(
          '02 / LANGUAGE AND LABEL',
          'Language and caption',
          html`<code>language</code> (or a <code>language-*</code> class) is shown in the header and
            given to the highlighter. <code>label</code> replaces the caption.`,
        )}
        <div class="code-usage__pair">
          <div class="code-usage__sample">
            <au-code-block language="bash" code="echo hello"></au-code-block>
            <code>language="bash"</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block language="bash" label="install.sh" code="echo hello"></au-code-block>
            <code>label="install.sh"</code>
          </div>
        </div>
      </section>

      <section class="code-usage__section" data-section="copy">
        ${usageHeading(
          '03 / COPY',
          'Copy button and feedback',
          html`The button keeps its name. A status appears beside it and is announced politely.
            <code>au-copy</code> fires on the host. The four labels are localizable.`,
        )}
        <div class="code-usage__pair">
          <div class="code-usage__sample">
            <au-code-block code="npm i @re-code/aurora"></au-code-block>
            <code>(default)</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block
              code="npm i @re-code/aurora"
              copy-label="Copier"
              copied-label="Copié"
              copy-failed-label="Échec"
            ></au-code-block>
            <code>copy-label="Copier" copied-label="Copié" copy-failed-label="Échec"</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block label="read-only" no-copy code="npm i @re-code/aurora"></au-code-block>
            <code>no-copy</code>
          </div>
        </div>
      </section>

      <section class="code-usage__section" data-section="line-numbers">
        ${usageHeading(
          '04 / LINE NUMBERS',
          'Line numbers',
          html`A CSS gutter. Numbers are never copied and, where supported, not read aloud.`,
        )}
        <div class="code-usage__sample">
          <au-code-block
            line-numbers
            language="ts"
            .code=${TS_SAMPLE}
            .highlighter=${demoHighlighter}
          ></au-code-block>
          <code>line-numbers</code>
        </div>
      </section>

      <section class="code-usage__section" data-section="highlight-lines">
        ${usageHeading(
          '05 / HIGHLIGHTED LINES',
          'Highlighted lines',
          html`Numbers and ranges, 1-based over the normalized code. A bar and a background mark
          each line; a screen reader may say "highlighted".`,
        )}
        <div class="code-usage__sample">
          <au-code-block
            line-numbers
            highlight-lines="1,4-5"
            language="ts"
            .code=${TS_SAMPLE}
            .highlighter=${demoHighlighter}
          ></au-code-block>
          <code>highlight-lines="1,4-5"</code>
        </div>
      </section>

      <section class="code-usage__section" data-section="wrap">
        ${usageHeading(
          '06 / WRAP',
          'Scroll or wrap',
          html`Long lines scroll by default, and the scroll region joins the tab order only while it
            overflows. <code>wrap</code> wraps them instead.`,
        )}
        <div class="code-usage__pair">
          <div class="code-usage__sample">
            <au-code-block code-label="Long line" .code=${LONG_LINE}></au-code-block>
            <code>(default) scrolls</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block wrap line-numbers .code=${LONG_LINE}></au-code-block>
            <code>wrap line-numbers</code>
          </div>
        </div>
      </section>

      <section class="code-usage__section" data-section="max-height">
        ${usageHeading(
          '07 / MAXIMUM HEIGHT',
          'Maximum height',
          html`Set <code>--aurora-code-block-max-block-size</code>. The block then scrolls
            vertically and is reachable with the keyboard.`,
        )}
        <div class="code-usage__sample">
          <au-code-block
            style="--aurora-code-block-max-block-size: 6rem"
            label="Long listing"
            code-label="Long listing"
            line-numbers
            .code=${Array.from({ length: 24 }, (_, index) => `line ${index + 1}`).join('\n')}
          ></au-code-block>
          <code>style="--aurora-code-block-max-block-size: 6rem"</code>
        </div>
      </section>

      <section class="code-usage__section" data-section="highlighter">
        ${usageHeading(
          '08 / HIGHLIGHTER',
          'Bring your own highlighter',
          html`Set the <code>highlighter</code> property to a function that returns
            <code>{ text, scope }</code> tokens (data, never HTML). Aurora bundles none; these
            stories use a tiny demo tokenizer.`,
        )}
        <div class="code-usage__pair">
          <div class="code-usage__sample">
            <au-code-block
              language="ts"
              label="Highlighted"
              .code=${TS_SAMPLE}
              .highlighter=${demoHighlighter}
            ></au-code-block>
            <code>block.highlighter = highlight</code>
          </div>
          <div class="code-usage__sample">
            <au-code-block language="ts" label="Plain" .code=${TS_SAMPLE}></au-code-block>
            <code>(no highlighter)</code>
          </div>
        </div>
      </section>

      <section class="code-usage__section" data-section="tabs">
        ${usageHeading(
          '09 / TABS',
          'Variants in tabs',
          html`Compose <code>au-tabs</code> with one block per panel. Each block copies its own
            code, and <code>no-tab-stop</code> keeps the panel itself out of the tab order.`,
        )}
        <au-tabs aria-label="Package manager">
          <au-tab slot="tab" value="npm">npm</au-tab>
          <au-tab slot="tab" value="pnpm">pnpm</au-tab>
          <au-tab-panel value="npm" no-tab-stop>
            <au-code-block language="bash" code="npm i @re-code/aurora"></au-code-block>
          </au-tab-panel>
          <au-tab-panel value="pnpm" no-tab-stop>
            <au-code-block language="bash" code="pnpm add @re-code/aurora"></au-code-block>
          </au-tab-panel>
        </au-tabs>
        <code>au-tabs &gt; au-tab-panel no-tab-stop &gt; au-code-block</code>
      </section>

      <section class="code-usage__section" data-section="rtl">
        ${usageHeading(
          '10 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`Code stays left-to-right. The header follows the page: the label at the inline-start
          and the copy button at the inline-end.`,
        )}
        <div class="code-usage__sample" dir="rtl">
          <au-code-block
            label="install.sh"
            line-numbers
            language="bash"
            .code=${BASH_SAMPLE}
            .highlighter=${demoHighlighter}
          ></au-code-block>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="code-usage__section" data-section="theming">
        ${usageHeading(
          '11 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-code-block-*</code> property with a fallback to a
            semantic token. Parts reach every element from outside.`,
        )}
        <div class="code-usage__sample">
          <au-code-block
            class="code-usage__themed"
            label="Dark surface"
            language="ts"
            .code=${TS_SAMPLE}
            .highlighter=${demoHighlighter}
          ></au-code-block>
          <code
            >--aurora-code-block-background, --aurora-code-block-color,
            --aurora-code-block-token-keyword</code
          >
        </div>
      </section>
    </main>
  `,
};
