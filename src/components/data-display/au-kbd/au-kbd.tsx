import { Component, Element, Host, Prop, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  KBD_PLATFORM,
  isKbdPlatform,
  type KbdKeyNames,
  type KbdPlatform,
  type KbdResolvedPlatform,
} from './au-kbd.constants';
import { describeKbdKey } from './internal/describe';
import { parseKbdKeys, type KbdParseResult, type KbdToken } from './internal/parse';
import { detectKbdPlatform } from './internal/platform';

const SPACE = ' ';

/**
 * A keyboard shortcut hint: one key combination drawn as nested native `kbd` elements. The
 * `Mod` key and the modifier glyphs follow the platform, symbols get a visually hidden name,
 * and the separator is silent. It presents a shortcut; it never listens for it.
 *
 * @slot - The text of one key, used only when `keys` is blank (a label with no meaning to the component, such as `Fn`). Plain text, never interactive.
 */
@Component({
  tag: 'au-kbd',
  styleUrl: 'au-kbd.scss',
  shadow: true,
})
export class AuKbd {
  @Element() host!: HTMLElement;

  /** One key combination written with `+` (`Mod+K`, `Shift+Alt+ArrowUp`, `Ctrl++`). Blank shows the default slot instead. */
  @Prop({ reflect: true }) keys = '';

  /** `auto` detects the platform when rendering. `apple` (macOS, iOS, iPadOS) and `other` are deterministic. An unsupported value acts as `auto` and warns once. */
  @Prop({ reflect: true }) platform: KbdPlatform = KBD_PLATFORM.auto;

  /** JavaScript property only: overrides the visually hidden names (never the glyphs) of known keys, by key id. Blank values are ignored. */
  @Prop() keyNames?: KbdKeyNames;

  private parsed: KbdParseResult = { tokens: [], malformed: false };

  componentWillLoad(): void {
    this.syncEmpty();
  }

  componentWillRender(): void {
    this.parsed = parseKbdKeys(this.keys);
    this.warnAboutProperties();
    this.syncEmpty();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-kbd:${key}`, `[au-kbd] ${message}`);
  }

  private warnAboutProperties(): void {
    if (this.parsed.malformed) {
      this.warn(
        'keys',
        `The keys value ${JSON.stringify(this.keys)} has an empty key (a stray "+"); the empty key is dropped. Write the plus key as "Plus" or as a trailing "++".`,
      );
    }
    if (!isKbdPlatform(this.platform)) {
      this.warn(
        'platform',
        `Unsupported platform ${JSON.stringify(this.platform)}; it acts as "auto". Use "auto", "apple" or "other".`,
      );
    }
  }

  /** `apple` or `other` as written; anything else is detected from `navigator`, so it is read at render time. */
  private resolvePlatform(): KbdResolvedPlatform {
    if (this.platform === KBD_PLATFORM.apple || this.platform === KBD_PLATFORM.other) {
      return this.platform;
    }
    return detectKbdPlatform(typeof navigator === 'undefined' ? undefined : navigator);
  }

  private get usesKeys(): boolean {
    return typeof this.keys === 'string' && this.keys.trim() !== '';
  }

  /**
   * The component-owned `empty` attribute (KD-D13): blank `keys` and no content in the host. It is
   * set imperatively, not through `<Host>`, so a consumer-written `empty` is removed as well.
   */
  private syncEmpty(): void {
    const hasContent = Array.from(this.host.childNodes).some(
      (node) =>
        node.nodeType === 1 || (node.nodeType === 3 && (node.textContent ?? '').trim() !== ''),
    );
    if (!this.usesKeys && !hasContent) this.host.setAttribute('empty', '');
    else this.host.removeAttribute('empty');
  }

  private handleSlotChange = (): void => {
    this.syncEmpty();
  };

  private get names(): KbdKeyNames | undefined {
    return typeof this.keyNames === 'object' && this.keyNames !== null ? this.keyNames : undefined;
  }

  private renderKey(token: KbdToken, platform: KbdResolvedPlatform) {
    const { glyph, name } = describeKbdKey(token, platform, this.names);
    if (glyph === name) {
      return (
        <kbd part="key" class="kbd__key">
          {glyph}
        </kbd>
      );
    }
    // No whitespace between the two spans: the hidden name follows the glyph without a gap.
    return (
      <kbd part="key" class="kbd__key">
        <span part="glyph" aria-hidden="true">
          {glyph}
        </span>
        <span class="kbd__name">{name}</span>
      </kbd>
    );
  }

  /** Keys, with one literal space between a key and what follows (KD-D6), and a silent `+` outside Apple (KD-D7). */
  private renderKeys(platform: KbdResolvedPlatform) {
    const children: unknown[] = [];
    this.parsed.tokens.forEach((token, index) => {
      if (index > 0) {
        if (platform === KBD_PLATFORM.apple) {
          children.push(SPACE);
        } else {
          children.push(
            SPACE,
            <span part="separator" class="kbd__separator" aria-hidden="true">
              +
            </span>,
            SPACE,
          );
        }
      }
      children.push(this.renderKey(token, platform));
    });
    return children;
  }

  render() {
    if (!this.usesKeys) {
      return (
        <Host>
          <kbd part="base" class="kbd">
            <kbd part="key" class="kbd__key">
              <slot onSlotchange={this.handleSlotChange} />
            </kbd>
          </kbd>
        </Host>
      );
    }
    const platform = this.resolvePlatform();
    return (
      <Host>
        <kbd part="base" class={`kbd kbd--${platform}`}>
          {this.renderKeys(platform)}
        </kbd>
      </Host>
    );
  }
}
