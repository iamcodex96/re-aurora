# au-kbd

A keyboard shortcut hint: **one key combination** drawn as nested native `<kbd>` elements, with platform-aware modifier labels, accessible names for symbol glyphs, and a separator that assistive technology does not read.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-kbd.md`](../../../../docs/specs/phase5-step9-kbd.md).

**A native `<kbd>` is fine for one literal key in prose** (`Press <kbd>Esc</kbd>`). Use `au-kbd` for combinations and for platform-aware modifiers: it knows that `Mod` is `⌘` on a Mac and `Ctrl` elsewhere, it says "Command" for `⌘` to a screen reader, and it keeps the keys from running together in the accessibility tree ("ShiftK"). It presents a shortcut; it never listens for it.

## Usage

```ts
import '@re-code/aurora/data-display/au-kbd';
import {
  KBD_PLATFORM,
  KBD_KEY,
  KBD_DEFAULT_NAMES,
} from '@re-code/aurora/data-display/au-kbd/constants';
import type {
  KbdPlatform,
  KbdResolvedPlatform,
  KbdKeyId,
  KbdKeyNames,
} from '@re-code/aurora/data-display/au-kbd/constants';
```

```html
<p>Press <au-kbd keys="Mod+K"></au-kbd> to search.</p>

<!-- a trigger: the hint is visual, the shortcut is exposed once on a native button -->
<button type="button" aria-keyshortcuts="Meta+K Control+K">
  Search <au-kbd keys="Mod+K" aria-hidden="true"></au-kbd>
</button>

<!-- prerendered docs: fix the platform so the server and client markup agree -->
<au-kbd keys="Mod+Shift+P" platform="other"></au-kbd>
<au-kbd>Fn</au-kbd>
```

## API

### Properties

| Property / attribute | Type                                | Default     | Reflected | Notes                                                                                                            |
| -------------------- | ----------------------------------- | ----------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| `keys`               | `string`                            | `''`        | yes       | One combination written with `+` (`Mod+K`, `Shift+Alt+ArrowUp`, `Escape`). Blank shows the default slot instead. |
| `platform`           | `'auto' \| 'apple' \| 'other'`      | `'auto'`    | yes       | `apple` is macOS, iOS and iPadOS; `other` is the rest. An unsupported value acts as `auto` and warns once.       |
| `keyNames`           | `Partial<Record<KbdKeyId, string>>` | `undefined` | no        | JavaScript property only, no attribute. Overrides the visually hidden **names** (not the glyphs) of known keys.  |

**Slot:** the default slot is the fallback key when `keys` is blank: its text is shown as **one key, as written**, with no mapping and no hidden name (`<au-kbd>Fn</au-kbd>`). Plain text only, never interactive. When `keys` is set the slot is not rendered. **Component-owned attribute:** `empty`, set when `keys` is blank and the host has no content (the host is then `display: none`); a consumer-written `empty` is overwritten. **Events and methods:** none.

### Parts

`base` (the outer `kbd`, the combination), `key` (each nested `kbd`), `glyph` (the drawn symbol of a key that has a hidden name), `separator` (the silent `+`, not on Apple).

### Custom properties

| Property                           | Fallback                                    |
| ---------------------------------- | ------------------------------------------- |
| `--aurora-kbd-background`          | `--aurora-color-surface-muted`              |
| `--aurora-kbd-color`               | `--aurora-color-text`                       |
| `--aurora-kbd-border-color`        | `--aurora-color-border`                     |
| `--aurora-kbd-border-width`        | `1px`                                       |
| `--aurora-kbd-border-bottom-width` | `2px` (the key-cap depth)                   |
| `--aurora-kbd-radius`              | `--aurora-radius-sm`                        |
| `--aurora-kbd-font-family`         | `--aurora-font-family-code`                 |
| `--aurora-kbd-font-size`           | `0.85em` (relative to the surrounding text) |
| `--aurora-kbd-padding-inline`      | `0.4em`                                     |
| `--aurora-kbd-min-inline-size`     | `1.6em`                                     |
| `--aurora-kbd-gap`                 | `0.25em`                                    |
| `--aurora-kbd-separator-color`     | `--aurora-color-text-muted`                 |

### Key table

Aliases are case-insensitive. The glyph is drawn; the name is read.

| Id                               | Aliases                                  | `apple` glyph / name                                            | `other` glyph / name    |
| -------------------------------- | ---------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| `mod`                            | `mod`                                    | `⌘` / Command                                                   | `Ctrl` / Control        |
| `meta`                           | `meta`, `cmd`, `command`, `super`, `win` | `⌘` / Command                                                   | `Meta` / Meta           |
| `ctrl`                           | `ctrl`, `control`                        | `⌃` / Control                                                   | `Ctrl` / Control        |
| `alt`                            | `alt`, `option`, `opt`                   | `⌥` / Option                                                    | `Alt` / Alt             |
| `shift`                          | `shift`                                  | `⇧` / Shift                                                     | `Shift` / Shift         |
| `enter`                          | `enter`, `return`                        | `↩` / Return                                                    | `Enter` / Enter         |
| `escape`                         | `escape`, `esc`                          | `Esc` / Escape                                                  | `Esc` / Escape          |
| `tab`                            | `tab`                                    | `⇥` / Tab                                                       | `Tab` / Tab             |
| `backspace`                      | `backspace`                              | `⌫` / Delete                                                    | `Backspace` / Backspace |
| `delete`                         | `delete`, `del`                          | `⌦` / Forward Delete                                            | `Del` / Delete          |
| `space`                          | `space`                                  | `Space` / Space                                                 | `Space` / Space         |
| `up` / `down` / `left` / `right` | `arrowup`, `up` and so on                | `↑` `↓` `←` `→` / Up Arrow, Down Arrow, Left Arrow, Right Arrow | same                    |
| `home` / `end`                   | `home` / `end`                           | `Home` / Home, `End` / End                                      | same                    |
| `pageup` / `pagedown`            | `pageup`, `pgup` / `pagedown`, `pgdn`    | `PgUp` / Page Up, `PgDn` / Page Down                            | same                    |
| `capslock`                       | `capslock`                               | `⇪` / Caps Lock                                                 | `Caps Lock` / Caps Lock |
| `plus`                           | `plus` (and the `+` rules below)         | `+` / Plus                                                      | `+` / Plus              |
| (none)                           | one character                            | letters upper-cased, others as written; glyph = name            | same                    |
| (none)                           | `f1` to `f24`                            | upper-cased; glyph = name                                       | same                    |
| (none)                           | anything else                            | as written; glyph = name                                        | same                    |

## Writing `keys`

- `+` separates keys: `Mod+Shift+P`. Spaces around a key are trimmed.
- The **plus key**: a lone `+`, a trailing `++` (`Ctrl++` is Ctrl and Plus), or the name `Plus` (`Ctrl+Plus`).
- Tokens are matched **case-insensitively** against the aliases (`esc`, `ESC` and `Escape` are the same key). A letter is upper-cased (`k` shows `K`), and so is `f5`.
- **Order is kept as written.** Modifiers are not reordered to the Apple HIG order.
- An **unknown token** (`Hyper`) is shown as written and read as written. Nothing is logged.
- An **empty token** (`Ctrl+`, `+K`, `Ctrl++K`) is dropped, and one warning per document is logged (`au-kbd:keys`).
- One combination per element. Key **sequences** (`G` then `I`) and alternatives (`Ctrl+K or /`) are out of scope: write two `au-kbd` with a word between them.

## Platform

`auto` (default) resolves **when the element renders**: a `navigator.userAgentData.platform` of `macOS` or `iOS` is Apple; otherwise `navigator.platform` starting with `Mac`, `iPhone`, `iPad` or `iPod` is Apple (iPadOS reports `MacIntel`); otherwise it is `other`. With **no `navigator`** (server rendering, prerendering, a Node test) it is `other`. An explicit `apple` or `other` is never overridden. An unsupported value acts as `auto` and warns once (`au-kbd:platform`).

- **Prerendered pages:** in `auto`, the server renders `other` and the page may switch to Apple glyphs after upgrade on a Mac. Set `platform` explicitly when the markup must be stable.
- **Tests:** always set `platform`, so the result does not depend on the machine that runs them.
- **Apple** shows glyphs next to each other with no separator (`⌘ K`), as macOS menus do. **Other** platforms show a silent `+` between keys.

## Accessibility

- **What is read.** A key whose glyph and name are the same text (`K`, `Shift` on `other`, `F5`, `Home`, `Space`) is plain text. A symbol or abbreviation (`⌘`, `Ctrl`, `Esc`, `↑`) is an `aria-hidden` glyph followed by a visually hidden name (`Command`, `Control`, `Escape`, `Up Arrow`). So "Press ⌘K to search" is read "Press Command K to search", and a trigger reads "Search Command K".
- **The separator is silent.** The `+` is `aria-hidden`. It adds no word and no tab stop.
- **The keys do not run together.** The base is `display: inline-flex`, and a literal space sits between every key and separator, so the boundary holds even if you force `::part(base) { display: inline }` (Chromium reads `Shift K`, not `ShiftK`). A hidden name also ends with a generated space (`.kbd__name::after`), because Chromium drops a literal space that touches an absolutely positioned box: without it an Apple combination reads `CommandK` or `CommandOption K` under that override. Firefox and WebKit are Phase 6 checks.
- **Why there is no `aria-label`.** A `kbd` has the generic role, and naming a generic element is prohibited in ARIA 1.2. The names are hidden text per key. They are `user-select: none`, so copying a hint copies the glyphs (`⌘ K`, `Ctrl + K`), not "Command".
- **No role, not focusable.** The host has no role. Nothing in it is focusable, and `au-kbd` adds no tab stop and handles no key.
- **Inside a named control** the hint is read as part of the name unless you hide it. Hide it with `aria-hidden="true"` on the `au-kbd` host (this hides the shadow content too), and expose the shortcut once with `aria-keyshortcuts` on the control:

  ```html
  <button type="button" aria-keyshortcuts="Meta+K Control+K">
    Search <au-kbd keys="Mod+K" aria-hidden="true"></au-kbd>
  </button>
  ```

  The control must be a **native `<button>`** or an `au-menu-item` (its host has the `menuitem` role). **`au-button` does not forward `aria-keyshortcuts`** to its inner button, so on an `au-button` the attribute would sit on a role-less host. The value must name the same key the hint shows (`Meta+K` on `apple`, `Control+K` on `other`); when the platform is `auto`, write both alternatives, as above.

- **Touch devices:** to hide hints where there is no keyboard, use your own CSS, for example `@media (hover: none) { au-kbd { display: none } }`.

## Localization

The default names are English. Override the **names** (never the glyphs) of known keys per element with the JavaScript property `keyNames`; blank values are ignored:

```ts
kbd.keyNames = { mod: 'Commande', shift: 'Majuscule', up: 'Flèche haut' };
```

The ids are the `KBD_KEY` values. Names read by default are `KBD_DEFAULT_NAMES.apple` and `KBD_DEFAULT_NAMES.other`.

## Forced colors, direction and copying

- **Forced colors:** the key border is a real border and survives (`CanvasText`), text and separator are `CanvasText`, the background is dropped, and hidden names stay hidden.
- **Reduced motion:** nothing animates or transitions.
- **Right to left:** the base is `direction: ltr` and `unicode-bidi: isolate`, so a combination keeps its written order (`Ctrl` then `K`) inside right-to-left text without reordering the surrounding words.
- **Size:** the font size is `0.85em` of the surrounding text, so the hint fits prose, buttons and menu items. Use `--aurora-kbd-font-size` to change it.

## Known limits

- Screen readers (NVDA, VoiceOver) were not run: that "⌘K" is read "Command K" in browse mode and in a paragraph, that the separator is silent, and that `aria-keyshortcuts` with a hidden hint is announced once are Phase 6 checks. Firefox and WebKit measurements of the word boundary, and of `user-select: none` on the hidden names when copying, are Phase 6 items too.
- No key sequences or alternatives, no modifier reordering, no keyboard-layout detection (AZERTY, Dvorak), no Windows key glyph (`Meta` shows "Meta" on `other`), no `aria-keyshortcuts` generation and no document-wide platform default.
