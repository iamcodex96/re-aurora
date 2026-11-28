import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { KBD_PLATFORM, type KbdPlatform } from '../au-kbd.constants';
import './au-kbd.stories.scss';

interface KbdStoryArgs {
  keys: string;
  platform: KbdPlatform;
  fallback: string;
}

const meta = {
  title: 'Data Display/Kbd',
  argTypes: {
    keys: { control: 'text' },
    platform: { control: 'inline-radio', options: Object.values(KBD_PLATFORM) },
    fallback: { control: 'text' },
  },
  args: {
    keys: 'Mod+K',
    platform: KBD_PLATFORM.auto,
    fallback: 'Fn',
  },
  render: (args: KbdStoryArgs) => html`
    <div class="kbd-story-stage">
      <p>
        Press
        <au-kbd .keys=${args.keys} .platform=${args.platform}>${args.fallback}</au-kbd>
        to continue.
      </p>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A keyboard shortcut hint: one key combination as nested native kbd elements, with platform-aware modifier labels, accessible names for symbols and a silent separator. keys is primary; the default slot is the fallback when keys is blank.',
      },
    },
  },
} satisfies Meta<KbdStoryArgs>;

export default meta;
type Story = StoryObj<KbdStoryArgs>;

export const Playground: Story = {};

/** Every variant sets `platform`, so the result does not depend on the machine that renders it. */
export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="kbd-story-grid">
      <section class="kbd-story-cell" data-variant="apple-mod">
        <p class="kbd-story__caption">Mod on Apple</p>
        <p><au-kbd keys="Mod+K" platform="apple"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="other-mod">
        <p class="kbd-story__caption">Mod elsewhere</p>
        <p><au-kbd keys="Mod+K" platform="other"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="three-other">
        <p class="kbd-story__caption">Three keys</p>
        <p><au-kbd keys="Mod+Shift+P" platform="other"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="three-apple">
        <p class="kbd-story__caption">Three keys on Apple</p>
        <p><au-kbd keys="Mod+Shift+P" platform="apple"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="symbols">
        <p class="kbd-story__caption">Symbols with a spoken name</p>
        <p><au-kbd keys="Alt+ArrowUp" platform="apple"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="single">
        <p class="kbd-story__caption">One key</p>
        <p><au-kbd keys="Escape" platform="other"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="plus">
        <p class="kbd-story__caption">The plus key</p>
        <p><au-kbd keys="Ctrl++" platform="other"></au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="slotted">
        <p class="kbd-story__caption">Slotted fallback</p>
        <p><au-kbd platform="other">Fn</au-kbd></p>
      </section>
      <section class="kbd-story-cell" data-variant="in-text">
        <p class="kbd-story__caption">In running text</p>
        <p>Press <au-kbd keys="Mod+K" platform="apple"></au-kbd> to search.</p>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="kbd-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="kbd-usage">
      <header class="kbd-usage__intro">
        <p class="kbd-usage__eyebrow">DATA DISPLAY / KBD</p>
        <h1>Using keyboard hints</h1>
        <p>
          <code>au-kbd</code> draws one key combination as nested native <code>kbd</code> elements.
          It maps <code>Mod</code> to the platform, names symbols for screen readers and keeps its
          separator silent. It presents a shortcut; it never listens for it. Every sample sets
          <code>platform</code>, so the page looks the same on every machine.
        </p>
      </header>

      <section class="kbd-usage__section" data-section="single-key">
        ${usageHeading(
          '01 / SINGLE KEY',
          'One key',
          html`<code>keys</code> with one token draws one key. For one literal key in prose, a
            native <code>kbd</code> is enough (see section 11).`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p>Press <au-kbd keys="Escape" platform="other"></au-kbd> to close.</p>
            <code>keys="Escape"</code>
          </div>
          <div class="kbd-usage__sample">
            <p>Press <au-kbd keys="k" platform="other"></au-kbd> to jump.</p>
            <code>keys="k"</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="combination">
        ${usageHeading(
          '02 / COMBINATION',
          'Several keys',
          html`Write one combination with <code>+</code>. Keys are shown in the order you write
            them; nothing is reordered. Aliases are case-insensitive: <code>mod</code>,
            <code>Mod</code> and <code>MOD</code> are the same key.`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Mod+Shift+P" platform="other"></au-kbd></p>
            <code>keys="Mod+Shift+P"</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd keys="shift + alt + arrowup" platform="other"></au-kbd></p>
            <code>keys="shift + alt + arrowup"</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="platform">
        ${usageHeading(
          '03 / PLATFORM',
          'Apple or other',
          html`<code>platform</code> is <code>auto</code> (default), <code>apple</code> (macOS, iOS,
            iPadOS) or <code>other</code>. <code>auto</code> reads <code>navigator</code> when the
            element renders, and acts as <code>other</code> with no navigator. Set it when a page is
            prerendered or tested. Apple shows glyphs side by side; other platforms show a silent
            <code>+</code>.`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Mod+K" platform="apple"></au-kbd></p>
            <code>platform="apple"</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Mod+K" platform="other"></au-kbd></p>
            <code>platform="other"</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="symbols">
        ${usageHeading(
          '04 / SYMBOLS',
          'Glyphs have names',
          html`A symbol or an abbreviation is hidden from assistive technology and followed by a
            visually hidden name, so <code>⌘K</code> is read "Command K". The names are not
            selectable, so copying the hint copies the glyphs.`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Alt+ArrowUp" platform="apple"></au-kbd></p>
            <code>⌥ Option, ↑ Up Arrow</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Ctrl+Backspace" platform="other"></au-kbd></p>
            <code>Ctrl Control, Backspace</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Mod+Enter" platform="apple"></au-kbd></p>
            <code>⌘ Command, ↩ Return</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="plus-key">
        ${usageHeading(
          '05 / THE PLUS KEY',
          'Writing a plus',
          html`A lone <code>+</code>, a trailing <code>++</code> and the name <code>Plus</code> are
            the plus key. An empty token (<code>Ctrl+</code>, <code>+K</code>) is dropped and logs
            one warning.`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Ctrl++" platform="other"></au-kbd></p>
            <code>keys="Ctrl++"</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd keys="Ctrl+Plus" platform="other"></au-kbd></p>
            <code>keys="Ctrl+Plus"</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="slotted">
        ${usageHeading(
          '06 / SLOTTED',
          'A label the component does not know',
          html`When <code>keys</code> is blank, the default slot is shown as one key, as written: no
            mapping and no hidden name. With no content at all the element is hidden.`,
        )}
        <div class="kbd-usage__row">
          <div class="kbd-usage__sample">
            <p>Hold <au-kbd platform="other">Fn</au-kbd> and press a key.</p>
            <code>&lt;au-kbd&gt;Fn&lt;/au-kbd&gt;</code>
          </div>
          <div class="kbd-usage__sample">
            <p><au-kbd platform="other">Click</au-kbd> to select.</p>
            <code>&lt;au-kbd&gt;Click&lt;/au-kbd&gt;</code>
          </div>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="in-text">
        ${usageHeading(
          '07 / IN TEXT',
          'It follows the text around it',
          html`The host is inline and the font size is <code>0.85em</code> of the surrounding text,
            so a hint fits a sentence or a heading.`,
        )}
        <div class="kbd-usage__sample">
          <p>Press <au-kbd keys="Mod+K" platform="apple"></au-kbd> to open the command palette.</p>
          <h3>Search with <au-kbd keys="Mod+K" platform="other"></au-kbd></h3>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="in-button">
        ${usageHeading(
          '08 / IN A BUTTON',
          'A hint on a trigger',
          html`The hint is read as part of the control's name unless you hide it. Put
            <code>aria-hidden="true"</code> on the <code>au-kbd</code> and
            <code>aria-keyshortcuts</code> on a native <code>button</code>. Write both alternatives
            when the platform is <code>auto</code>; <code>au-button</code> does not forward
            <code>aria-keyshortcuts</code> yet.`,
        )}
        <div class="kbd-usage__sample">
          <button type="button" class="kbd-usage__button" aria-keyshortcuts="Meta+K Control+K">
            Search
            <au-kbd keys="Mod+K" platform="apple" aria-hidden="true"></au-kbd>
          </button>
          <code>aria-keyshortcuts="Meta+K Control+K"</code>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="in-menu">
        ${usageHeading(
          '09 / IN A MENU',
          'A hint on a menu item',
          html`An <code>au-menu-item</code> carries the <code>menuitem</code> role on its host, so
            <code>aria-keyshortcuts</code> belongs there. The hint goes in the <code>end</code> slot
            and is hidden from assistive technology. Open the menu to see it.`,
        )}
        <div class="kbd-usage__sample">
          <au-button id="kbd-usage-trigger" popovertarget="kbd-usage-menu" aria-haspopup="menu"
            >Edit</au-button
          >
          <au-menu id="kbd-usage-menu" aria-labelledby="kbd-usage-trigger">
            <au-menu-item value="search" aria-keyshortcuts="Meta+K Control+K"
              >Search<au-kbd slot="end" keys="Mod+K" platform="apple" aria-hidden="true"></au-kbd
            ></au-menu-item>
            <au-menu-item value="palette"
              >Palette<au-kbd
                slot="end"
                keys="Mod+Shift+P"
                platform="apple"
                aria-hidden="true"
              ></au-kbd
            ></au-menu-item>
          </au-menu>
          <code>&lt;au-menu-item aria-keyshortcuts&gt;</code>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="localization">
        ${usageHeading(
          '10 / LOCALIZATION',
          'Names in your language',
          html`The default names are English. The JavaScript property
            <code>keyNames</code> overrides the names, never the glyphs, of known keys for one
            element. Blank values are ignored.`,
        )}
        <div class="kbd-usage__sample">
          <p>
            Appuyez sur
            <au-kbd
              keys="Mod+Shift+K"
              platform="apple"
              .keyNames=${{ mod: 'Commande', shift: 'Majuscule' }}
            ></au-kbd>
            pour chercher.
          </p>
          <code>.keyNames = { mod: 'Commande', shift: 'Majuscule' }</code>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="native-kbd">
        ${usageHeading(
          '11 / NATIVE KBD',
          'When a native kbd is enough',
          html`For one literal key in prose, <code>&lt;kbd&gt;Esc&lt;/kbd&gt;</code> and a little
            CSS is fine. Use <code>au-kbd</code> when you want the platform mapping, the names for
            symbols or the word boundary.`,
        )}
        <div class="kbd-usage__sample">
          <p>Press <kbd>Esc</kbd> to close, or <au-kbd keys="Esc" platform="other"></au-kbd>.</p>
          <code>&lt;kbd&gt;Esc&lt;/kbd&gt;</code>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="rtl">
        ${usageHeading(
          '12 / RIGHT TO LEFT',
          'A combination keeps its order',
          html`The hint is isolated and runs left to right, so <code>Ctrl</code> comes before
            <code>K</code> inside right-to-left text, and the words around it keep their order.`,
        )}
        <div class="kbd-usage__sample">
          <p dir="rtl">اضغط <au-kbd keys="Ctrl+K" platform="other"></au-kbd> للبحث في المستندات.</p>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="kbd-usage__section" data-section="theming">
        ${usageHeading(
          '13 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-kbd-*</code> property with a fallback to a semantic
            token. In forced colors the border, the text and the separator are
            <code>CanvasText</code> and the background is dropped.`,
        )}
        <div class="kbd-usage__sample">
          <p>
            <au-kbd class="kbd-usage__themed" keys="Mod+K" platform="apple"></au-kbd>
          </p>
          <code
            >--aurora-kbd-background, --aurora-kbd-border-bottom-width, --aurora-kbd-radius</code
          >
        </div>
      </section>
    </main>
  `,
};
