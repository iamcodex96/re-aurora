# Phase 5, Step 9: `au-kbd` (spec)

Status: **specified, not implemented** (2026-11-28). Scope: a new data-display component (P1), specified from scratch in the Step 9 session on the branch `feat/phase5-step9-flux-components`. It covers single keys and combinations, platform-aware modifier labels with a deterministic override, semantic `<kbd>` nesting, accessible names for symbols, a separator that assistive technology does not read, theming and forced colors.

**Verdict: admit `au-kbd` narrowly, in `data-display`.** Criterion 2 ("composition first") **fails for a single key**: `<kbd>K</kbd>` plus CSS is enough, and the README says so. The component is admitted on the contract a native element cannot provide (section 1):

- the `Mod` mapping per platform, with an override that SSR and tests can rely on;
- accessible names for symbol glyphs (`⌘` is read "Command");
- a key boundary that holds in the accessibility tree, which hand-written markup gets wrong (spike KS2: "ShiftK").

If that contract did not hold, the right answer would be a CSS recipe, not a component.

Evidence: `re;Flux` docs frontend:

- Wishlist row A.1 #21: "Shortcut hints (command palette) … Kbd: semantic `<kbd>` styling".
- `frontend-design-proposal.md` C8 (command palette): "Pressing Ctrl/Cmd+K, `/` … The shortcut is announced in the trigger's `aria-keyshortcuts` … Mobile: no shortcut hint".
- The Home page uses Unicode glyphs such as `⌘` as visual text (`Home.vue:338,389,400,423`).

There are no call-site counts: P1 rests on the planned palette and docs prose ("press ⌘K").

**AC prefix:** `AC-9.KB*` (`AC-9.KBU*` for unit). Test levels: **unit** (`tests/data-display/*.unit.ts`, Vitest, `node`), **spec** (Stencil + happy-dom, `src/components/data-display/au-kbd/tests/*.spec.tsx`, against the built bundle), **e2e** (Playwright, Chromium). Every `it` / `test` title starts with its ID.

---

## 0. Spike results (Chromium 156.0.8078.4, Playwright, 2026-11-28)

The probe was a scratchpad custom element whose open shadow root held a `<button>` around candidate key markup. The button's name, computed from its content, stands in for how the keys concatenate in the accessibility tree. The visually hidden style is the `au-button` rule (`position: absolute; clip-path: inset(50%)` …).

| #   | Markup inside the button                                                                                     | Name                                                                |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| KS1 | `kbd > kbd(<span aria-hidden>⌘</span><span vh>Command</span>) + span[aria-hidden]"+" + kbd "K"` (all inline) | **`Command K`** (the absolutely positioned hidden name ends a word) |
| KS2 | `kbd > kbd "Shift" + span[aria-hidden]"+" + kbd "K"` (all inline)                                            | **`ShiftK`**: the words run together                                |
| KS3 | KS2 with the outer `kbd` `display: inline-flex`                                                              | `Shift K` (flex items are blockified)                               |
| KS4 | KS2 inline, with a visually hidden `" "` between the keys                                                    | `Shift K`                                                           |
| KS5 | One hidden phrase `Command K` plus `aria-hidden` visible keys                                                | `Command K`                                                         |
| KS6 | axe-core over all of them                                                                                    | No violation.                                                       |
| KS7 | Screen readers, Firefox, WebKit                                                                              | **Not measured.** Phase 6.                                          |

**Conclusions.**

1. The word boundary is real and easy to lose (KS2). The component guarantees it in two independent ways: an `inline-flex` base, and **literal whitespace text nodes** between keys and separators. In flex layout the whitespace collapses. If a consumer forces `display: inline` through `::part(base)`, the whitespace still provides the boundary (KD-D6, pinned by AC-9.KB13).
2. `aria-label` cannot name a `kbd`: it has a `generic` role, and naming it is prohibited in ARIA 1.2. Names are hidden text per key (KD-D5).

## 1. Admission criteria (`docs/COMPONENT_CATALOG.md`)

| #   | Criterion         | Result                                         | Evidence                                                                                                                                                                                                |
| --- | ----------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Recurring need    | Passes, moderately                             | Shortcut hints appear in command palettes, menus, tooltips, docs prose and onboarding in most desktop-class web apps. The Flux evidence is one planned palette plus docs text, with no call-site count. |
| 2   | Composition first | **Fails (single key) / passes (combinations)** | A single key is `<kbd>` plus CSS. For a combination, each site rebuilds the platform test and the `Mod` mapping, writes symbol names, and loses the word boundary (KS2).                                |
| 3   | Distinct contract | Passes, narrowly                               | `keys` parsing, `platform` (`auto`, `apple`, `other`), the key-name table and its localization. There is no state, no event and no keyboard handling.                                                   |
| 4   | Accessibility     | Passes                                         | The text that is read is specified per key and tested through the accessibility tree (KS1 to KS4). The separator is silent. It is not focusable and adds no tab stop (AC-9.KB22).                       |
| 5   | Theming           | Passes                                         | `--aurora-kbd-*` custom properties that fall back to semantic tokens, plus parts.                                                                                                                       |
| 6   | Modularity        | Passes                                         | No dependency: no `au-icon`, no shared service, only `warn-once`.                                                                                                                                       |
| 7   | Maintenance value | Passes, at low cost                            | Pure helpers, one render, no lifecycle. The value is one correct mapping and naming table instead of one per app.                                                                                       |

**Verdict:** admit **narrowly** in **`data-display`** (the wishlist's domain: it presents information and triggers nothing). The README opens with "for one literal key in prose, a native `<kbd>` is fine".

## 2. Decisions

| #      | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Reason / evidence                                                                                                                                                                                                                                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KD-D1  | **Input: the `keys` prop is primary** (hard to change later). It holds one key **combination**, written with `+` (`Mod+K`, `Shift+Alt+ArrowUp`, `Escape`). When `keys` is blank, the **default slot** is the fallback: its text is shown as one key, as written, with no mapping and no hidden name. When `keys` is set, the slot is not rendered.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | The mapping and naming need tokens, so a prop gives exact, testable input. The slot covers labels with no meaning to the component ("Fn", "Click").                                                                                                                                                                                                                              |
| KD-D2  | **Parsing** (`parseKbdKeys`, internal, pure). (1) Trim. A blank value means no tokens. (2) A lone `+` is the plus key. (3) A trailing `++` means the last key is `+` (`Ctrl++` gives Ctrl and Plus). (4) Split the rest on `+` and trim each token. (5) Empty tokens are dropped and flag the input as malformed (`Ctrl+`, `+K`, `Ctrl++K`), which logs one warning per document (`au-kbd:keys`). (6) Each token is matched **case-insensitively** against the alias table (KD-D4). The named token `Plus` is also the plus key. (7) Tokens are rendered in the **order written**; modifiers are not reordered.                                                                                                                                                                                                           | This is deterministic and covers the plus-key edge case. Reordering to the Apple HIG order (Control, Option, Shift, Command) would surprise consumers who write the order they want.                                                                                                                                                                                             |
| KD-D3  | **Platform** (hard to change later). `platform` is `auto` (default), `apple` or `other`, reflected. `apple` covers macOS, iOS and iPadOS. `other` covers Windows, Linux, ChromeOS and Android. `auto` resolves through the pure `detectKbdPlatform(navigator)`: `navigator.userAgentData.platform` of `macOS` or `iOS` gives `apple`. Otherwise `navigator.platform` matching `/^(Mac\|iPhone\|iPad\|iPod)/i` gives `apple` (iPadOS reports `MacIntel`). Otherwise the result is `other`. **With no `navigator`** (SSR, prerender, a Node test), it is `other`. An explicit `platform` is never overridden. An unsupported value acts as `auto`, with one warning (`au-kbd:platform`).                                                                                                                                    | The request asks for a deterministic override so SSR and tests are stable. Only two mappings differ in practice: Apple glyphs, and the text labels everywhere else. Specs and stories always set `platform`. In auto mode, a prerendered page renders `other` and may switch to Apple glyphs after upgrade on a Mac; consumers who prerender set `platform` explicitly (README). |
| KD-D4  | **Key table** (`describeKbdKey(token, platform, names)`, internal, pure). It returns `{ glyph, name }` per token. See section 3.3 for the full table: `Mod` is `⌘` "Command" on Apple and `Ctrl` "Control" elsewhere; `Alt` is `⌥` "Option" or `Alt`; arrows are `↑` "Up Arrow" everywhere. A single character is upper-cased when it is a letter, and its glyph equals its name. `F1` to `F24` render as written, upper-cased. An unknown token renders as written, and its name is the same text.                                                                                                                                                                                                                                                                                                                       | This is the core of the contract. One table, unit-tested per platform.                                                                                                                                                                                                                                                                                                           |
| KD-D5  | **Accessible text: hidden text per key, never `aria-label`.** When `glyph === name` (`K`, `Shift` on `other`, `F5`), the key holds plain text. Otherwise it holds `span[part=glyph][aria-hidden=true]` with the glyph and a visually hidden `span.kbd__name` with the name. Hidden names get `user-select: none`, so copying a hint copies the glyphs (`⌘ K`, `Ctrl + K`), not "Command".                                                                                                                                                                                                                                                                                                                                                                                                                                 | KS1. `aria-label` on a generic `kbd` is prohibited and ignored in some engines. The names are read in reading order, so "Press ⌘K to search" is read "Press Command K to search".                                                                                                                                                                                                |
| KD-D6  | **Word boundary in two layers** (KS2 to KS4). (1) `kbd[part=base]` is `display: inline-flex` with `gap: var(--aurora-kbd-gap)`. (2) The render writes a **literal `' '` text node** between every key and the separator that follows it, and between the separator and the next key. On Apple, with no separator, the space sits directly between the keys.                                                                                                                                                                                                                                                                                                                                                                                                                                                               | If the boundary depended on CSS alone, it would break under a `::part(base) { display: inline }` override (AC-9.KB13).                                                                                                                                                                                                                                                           |
| KD-D7  | **Separator.** On `other`, a `span[part=separator][aria-hidden=true]` holding `+` sits between keys. On `apple`, there is **no separator element**: the keys sit next to each other (`⌘ K`), as macOS menus show them. There is no separator prop in v1 (Q3). The separator is styled through `::part(separator)` and `--aurora-kbd-separator-color`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | The separator is silent to assistive technology (`aria-hidden`), as requested. These are the platform conventions.                                                                                                                                                                                                                                                               |
| KD-D8  | **Semantic nesting.** Always `kbd[part=base] > kbd[part=key]+`, even for one key, following HTML's "nested `kbd` = an actual key, outer `kbd` = the input". The host has **no role**. It is `display: inline` and inherits font size, so it fits in prose, buttons and menu items.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | HTML semantics. One structure means one stylesheet.                                                                                                                                                                                                                                                                                                                              |
| KD-D9  | **Localization of names.** `keyNames` (JS-only property, `Partial<Record<KbdKeyId, string>>`) overrides the **names** (not the glyphs) of known keys for this element. Blank values are ignored. The default table is English.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | The task says "no hard-coded English without an exit". A per-element map is the least API. A document-wide default is Q2.                                                                                                                                                                                                                                                        |
| KD-D10 | **Direction.** The base is `direction: ltr; unicode-bidi: isolate`, so a combination keeps its written order (`Ctrl` then `K`) inside right-to-left text, and the surrounding text is not reordered.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Key combinations are not running text. Q4 reconsiders this after the RTL review.                                                                                                                                                                                                                                                                                                 |
| KD-D11 | **Inside a named control.** The hint is read as part of a trigger's name ("Search Command K") unless the consumer hides it. The README pattern for a trigger or menu item is `aria-hidden="true"` on the `au-kbd` host and `aria-keyshortcuts` on the control. That control must be a **native `<button>`** or an `au-menu-item` (whose host carries the `menuitem` role). **`au-button` does not forward `aria-keyshortcuts`** to its inner button (checked 2026-11-28; Q6), so on `au-button` the attribute would sit on a role-less host. The `aria-keyshortcuts` value must name the **same key** the hint shows (`Meta+K` on `apple`, `Control+K` on `other`). Otherwise both alternatives are written (`"Meta+K Control+K"`). There is no `decorative` prop: a host `aria-hidden` already hides the shadow content. | Flux C8 uses `aria-keyshortcuts`. One writer per attribute.                                                                                                                                                                                                                                                                                                                      |
| KD-D12 | **No events, no methods, no keyboard handling.** `au-kbd` does not listen for the shortcut it displays.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | It presents a hint. Binding shortcuts is the application's job (Flux C8).                                                                                                                                                                                                                                                                                                        |
| KD-D13 | **States.** `disabled`, `readonly`, `invalid` and `loading` do not apply. The only cases are _keys_, _slot fallback_ and _empty_. Empty means blank `keys` and a slot with no assigned non-whitespace content, re-measured on `slotchange`. In the empty case the host gets the **component-owned `empty` attribute** (the `au-toc` precedent) and `:host([empty]) { display: none }`. The component removes the attribute as soon as there is content.                                                                                                                                                                                                                                                                                                                                                                   | Nothing owns a state. An empty hint takes no space.                                                                                                                                                                                                                                                                                                                              |
| KD-D14 | **Constants and helpers.** `au-kbd.constants.ts` holds `KBD_PLATFORM` (`{ auto, apple, other }`), `KBD_KEY` (the known key ids, see 3.3), `KBD_DEFAULT_NAMES` (per platform: `{ apple: Record<KbdKeyId, string>, other: … }`) and the guards. `au-kbd.types.ts` holds `KbdPlatform`, `KbdResolvedPlatform`, `KbdKeyId`, `KbdKeyNames`. Both are published at `./data-display/au-kbd/constants`. `internal/parse.ts` (`parseKbdKeys`), `internal/describe.ts` (`describeKbdKey`) and `internal/platform.ts` (`detectKbdPlatform`) are not exported (Q1 covers an `aria-keyshortcuts` helper).                                                                                                                                                                                                                              | Conventions.                                                                                                                                                                                                                                                                                                                                                                     |

> KD-D5 note: `Esc`'s glyph is `Esc` and its name is `Escape`, so it gets a hidden name. Only keys whose glyph and name are the same string (`Shift` on `other`, letters, digits, `F5`, `Home`, `End`, `Tab` on `other`, `Space`) are plain text.

## 3. Public API

### 3.1 Properties

| Property / attribute | Type                                | Default     | Reflect | Notes                                             |
| -------------------- | ----------------------------------- | ----------- | ------- | ------------------------------------------------- |
| `keys`               | `string`                            | `''`        | yes     | One combination (KD-D1, D2). Blank uses the slot. |
| `platform`           | `'auto' \| 'apple' \| 'other'`      | `'auto'`    | yes     | KD-D3.                                            |
| `keyNames`           | `Partial<Record<KbdKeyId, string>>` | `undefined` | no      | JS-only. Overrides the names (KD-D9).             |

**Component-owned host attribute:** `empty` (KD-D13). **Slots:** default (the fallback key text when `keys` is blank; plain text only, never interactive). **Events, methods:** none. **Parts:** `base`, `key`, `glyph`, `separator`.

### 3.2 Shadow structure

```html
<!-- keys="Mod+K" platform="apple" -->
<kbd part="base" class="kbd kbd--apple">
  <kbd part="key"
    ><span part="glyph" aria-hidden="true">⌘</span><span class="kbd__name">Command</span></kbd
  >
  <!-- literal ' ' text node -->
  <kbd part="key">K</kbd>
</kbd>

<!-- keys="Mod+Shift+P" platform="other" -->
<kbd part="base" class="kbd kbd--other">
  <kbd part="key"
    ><span part="glyph" aria-hidden="true">Ctrl</span><span class="kbd__name">Control</span></kbd
  >
  ' ' <span part="separator" aria-hidden="true">+</span> ' '
  <kbd part="key">Shift</kbd>
  ' ' <span part="separator" aria-hidden="true">+</span> ' '
  <kbd part="key">P</kbd>
</kbd>

<!-- keys="" with slotted text "Fn" -->
<kbd part="base" class="kbd"
  ><kbd part="key"><slot></slot></kbd
></kbd>
```

`.kbd__name` is a private visually hidden class (a copy of the `au-button` rule). The shared mixin is a separate Phase 2 roadmap item.

### 3.3 Key table (`describeKbdKey`)

| Id                               | Aliases (case-insensitive)               | `apple` glyph / name                                            | `other` glyph / name    |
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
| `up` / `down` / `left` / `right` | `arrowup`, `up` …                        | `↑` `↓` `←` `→` / Up Arrow, Down Arrow, Left Arrow, Right Arrow | same                    |
| `home` / `end`                   | `home` / `end`                           | `Home` / Home, `End` / End                                      | same                    |
| `pageup` / `pagedown`            | `pageup`, `pgup` / `pagedown`, `pgdn`    | `PgUp` / Page Up, `PgDn` / Page Down                            | same                    |
| `capslock`                       | `capslock`                               | `⇪` / Caps Lock                                                 | `Caps Lock` / Caps Lock |
| `plus`                           | `plus` (and the `+` rules of KD-D2)      | `+` / Plus                                                      | `+` / Plus              |
| —                                | one character                            | letters upper-cased, others as written; glyph = name            | same                    |
| —                                | `f1` … `f24`                             | upper-cased; glyph = name                                       | same                    |
| —                                | anything else                            | as written; glyph = name                                        | same                    |

### 3.4 Consumer markup

```html
<p>Press <au-kbd keys="Mod+K"></au-kbd> to search.</p>

<!-- a trigger: the hint is visual, the shortcut is exposed once on a native button
     (au-button does not forward aria-keyshortcuts, KD-D11). Both alternatives, because the
     hint follows the platform. -->
<button type="button" aria-keyshortcuts="Meta+K Control+K">
  Search <au-kbd keys="Mod+K" aria-hidden="true"></au-kbd>
</button>

<!-- prerendered docs: fix the platform so the server and client markup agree -->
<au-kbd keys="Mod+Shift+P" platform="other"></au-kbd>
<au-kbd>Fn</au-kbd>
```

## 4. Theming, forced colors, motion, RTL

| Property                           | Fallback                                                            |
| ---------------------------------- | ------------------------------------------------------------------- |
| `--aurora-kbd-background`          | `--aurora-color-surface-muted` (opaque in every theme since Step 7) |
| `--aurora-kbd-color`               | `--aurora-color-text`                                               |
| `--aurora-kbd-border-color`        | `--aurora-color-border`                                             |
| `--aurora-kbd-border-width`        | `1px`                                                               |
| `--aurora-kbd-border-bottom-width` | `2px` (the key-cap depth)                                           |
| `--aurora-kbd-radius`              | `--aurora-radius-sm`                                                |
| `--aurora-kbd-font-family`         | `--aurora-font-family-code`                                         |
| `--aurora-kbd-font-size`           | `0.85em` (relative to the surrounding text)                         |
| `--aurora-kbd-padding-inline`      | `0.4em`                                                             |
| `--aurora-kbd-min-inline-size`     | `1.6em` (one-letter keys are square-ish)                            |
| `--aurora-kbd-gap`                 | `0.25em`                                                            |
| `--aurora-kbd-separator-color`     | `--aurora-color-text-muted`                                         |

- **Contrast (4 themes × 2 schemes, `APPEARANCES`).** The key text is `--aurora-color-text` on `--aurora-color-surface-muted`, and the separator is muted text on the canvas. Both are at least 4.5:1 (asserted). The key border is decoration: a non-interactive key cap has no 1.4.11 requirement.
- **Forced colors:** the key border is a border, so it survives, and it is `CanvasText`. Text and separator are `CanvasText`. The background is dropped. Hidden names stay hidden.
- **Reduced motion:** there is no transition or animation in either mode.
- **RTL:** KD-D10 (isolated, left to right).
- **Focus and keyboard:** the host and every shadow element are not focusable (no `tabindex`, no interactive element). `au-kbd` adds no tab stop and handles no key (KD-D12).

## 5. Acceptance criteria

### Test rules

- Specs always set `platform`, except AC-9.KB8, which stubs `navigator` (restored after). Node unit tests pass the navigator shape as an argument.
- happy-dom does not compute accessible names. Name criteria are e2e, read from the CDP name of a probe `<button>` that contains the `au-kbd` (KS1 method).
- Every warning-count criterion lives in `au-kbd.warnings.spec.tsx`.
- Themes come from `APPEARANCES` / `applyTheme`. Stories set `platform` explicitly except `Playground` (control default `auto`). E2E tests that need `auto` stub `navigator.platform` and `navigator.userAgentData` with `page.addInitScript`, because Chromium on a macOS runner reports `MacIntel`.

### Unit (`tests/data-display/`)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-9.KBU1 | unit  | (`kbd-parse.unit.ts`.) Given `parseKbdKeys`: `'Mod+K'` gives the ids/texts `[mod, K]`. `' mod + shift + p '` gives `[mod, shift, P]`. `'Ctrl++'` gives `[ctrl, plus]`. `'+'` gives `[plus]`. `'Ctrl+Plus'` gives `[ctrl, plus]`. `'ESC'` gives `[escape]`. `'Shift+ArrowUp'` gives `[shift, up]`. `'f5'` gives `F5`. `'Alt+é'` gives `[alt, É]`. `'Hyper+K'` gives `[Hyper, K]` (unknown token, verbatim). None of these is malformed. `'Ctrl+'`, `'+K'` and `'Ctrl++K'` drop the empty token and are malformed. `''`, `'   '`, `undefined` and `42` give `[]` and are not malformed. |
| AC-9.KBU2 | unit  | (`kbd-describe.unit.ts`.) Given `describeKbdKey` and every row of section 3.3, Then `apple` and `other` return the glyph and name of the table. Given `names: { mod: 'Commande' }` on `apple`, Then `mod` is `{ glyph: '⌘', name: 'Commande' }`; a blank override is ignored. Given the letter `k`, Then `{ glyph: 'K', name: 'K' }`. Given the unknown `Hyper`, Then `{ glyph: 'Hyper', name: 'Hyper' }`.                                                                                                                                                                            |
| AC-9.KBU3 | unit  | (`kbd-platform.unit.ts`.) Given `detectKbdPlatform`: `{ userAgentData: { platform: 'macOS' } }` gives `apple`. `{ userAgentData: { platform: 'iOS' } }` gives `apple`. `{ userAgentData: { platform: 'Windows' }, platform: 'MacIntel' }` gives `other` (userAgentData wins). `{ platform: 'MacIntel' }`, `{ platform: 'iPhone' }` and `{ platform: 'iPad' }` give `apple`. `{ platform: 'Win32' }`, `{ platform: 'Linux x86_64' }` and `{}` give `other`. `undefined` gives `other`.                                                                                                 |
| AC-9.KBU4 | unit  | (`kbd-constants.unit.ts`.) Given the constants module, Then `KBD_PLATFORM` is exactly `{ auto, apple, other }`, `KBD_KEY` holds exactly the ids of section 3.3, and `KBD_DEFAULT_NAMES.apple.mod` is `'Command'` and `.other.mod` is `'Control'`. The guards accept every value and reject `''`, `'mac'`, `'Apple'` and `undefined`.                                                                                                                                                                                                                                                  |
| AC-9.KBU5 | unit  | (`kbd-imports.unit.ts`.) Given every `.ts` / `.tsx` file under `src/components/data-display/au-kbd/` except `tests/` and `stories/`, Then every import specifier is `@stencil/core`, a relative path inside that directory, or one resolving to `src/shared/warn-once.ts`. None imports `src/foundations/`, `src/shared/live-announcer`, another component or `au-icon`.                                                                                                                                                                                                              |

### Component spec (`src/components/data-display/au-kbd/tests/au-kbd.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-9.KB1 | spec  | Given `<au-kbd keys="Mod+K" platform="apple">`, Then the host has no `role` and no `aria-*` attribute. The shadow root has exactly one `kbd[part=base]` whose element children are exactly two `kbd[part=key]` and no `[part=separator]`. Key 1 holds `[part=glyph][aria-hidden=true]` reading `⌘` and a `.kbd__name` reading `Command`. Key 2's `textContent` is `K`, and it has no element children. The base's child nodes are `[kbd, Text(' '), kbd]`.                                                                                                                   |
| AC-9.KB2 | spec  | Given `keys="Mod+Shift+P" platform="other"`, Then the base's child nodes are, in order: `kbd`, `Text(' ')`, `span[part=separator][aria-hidden=true]` with `+`, `Text(' ')`, `kbd`, `Text(' ')`, separator, `Text(' ')`, `kbd`. Key 1 has the glyph `Ctrl` and the hidden name `Control`. Key 2 (`Shift`) and key 3 (`P`) are plain text with no `.kbd__name`.                                                                                                                                                                                                                |
| AC-9.KB3 | spec  | Given `keys="Escape"` on `other`, Then one key with the glyph `Esc` and the hidden name `Escape`. Given `keys="Alt+ArrowUp"` on `apple`, Then the glyphs `⌥` and `↑` and the names `Option` and `Up Arrow`. Given `keys="Ctrl++"` on `other`, Then two keys, `Ctrl` and `+` (name `Plus`), with exactly one separator between them.                                                                                                                                                                                                                                          |
| AC-9.KB4 | spec  | Given `keys="Mod+K" platform="apple"`, When `platform` changes to `other`, Then key 1 shows `Ctrl` / `Control` and a separator appears. When `keys` changes to `Shift+Tab`, Then the keys re-render to `Shift`, `Tab`.                                                                                                                                                                                                                                                                                                                                                       |
| AC-9.KB5 | spec  | Given `keys` blank and the slotted text `Fn`, Then the base holds exactly one `kbd[part=key]` containing a default `slot` and no `.kbd__name`. Given `keys="K"` and slotted text `Fn`, Then no `slot` is rendered and the key reads `K`. Given `keys` blank and no slotted content (or whitespace only), Then the host has the `empty` attribute. When text is slotted (`slotchange`), Then `empty` is removed. When `keys="K"` is set on an empty host, Then `empty` is removed. Given a consumer-written `empty` on a host with `keys="K"`, Then the component removes it. |
| AC-9.KB6 | spec  | Given `platform="apple"` and the property `keyNames = { mod: 'Commande', shift: '  ' }` with `keys="Mod+Shift+K"`, Then key 1's hidden name is `Commande`, and key 2's is `Shift` (the blank override is ignored). Its glyph stays `⇧`.                                                                                                                                                                                                                                                                                                                                      |
| AC-9.KB7 | spec  | Given a `dispatchEvent` spy on the host, When `keys`, `platform` and `keyNames` change, Then no event is dispatched. Given a `document` `keydown` listener count before and after the element is attached, Then `au-kbd` added no `keydown` listener (KD-D12; spy on `addEventListener`).                                                                                                                                                                                                                                                                                    |
| AC-9.KB8 | spec  | Given `navigator.platform` stubbed `MacIntel` and `userAgentData` undefined (restored after), When `<au-kbd keys="Mod+K">` (no `platform`) renders, Then the host reflects `platform="auto"` and key 1's glyph is `⌘`. With `Win32`, Then `Ctrl`. Given `platform="other"` with `MacIntel`, Then `Ctrl` (an explicit value wins).                                                                                                                                                                                                                                            |

### Component spec, warnings (`tests/au-kbd.warnings.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                  |
| -------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-9.KB9 | spec  | Given a `console.warn` spy and two elements with `keys="Ctrl+"`, Then exactly one warning names `au-kbd` and `keys`, and both render one key `Ctrl` with no separator. Given two with `platform="mac"`, Then one warning names `platform` and both behave as `auto`. Given `keys="Hyper+K"` (unknown token), Then nothing is logged. |

### E2E (`tests/e2e/kbd.spec.ts`, Chromium)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-9.KB10 | e2e   | Given a module fixture with `<button id="p1">Search <au-kbd keys="Mod+K" platform="apple"></au-kbd></button>`, Then the CDP name of `#p1` is `Search Command K`. With `platform="other"`, Then it is `Search Control K`. With `keys="Shift+K" platform="other"`, Then `Search Shift K`. With `keys="Mod+Shift+P" platform="apple"`, Then `Search Command Shift P`. No name contains `+`, `⌘` or `⇧`.                                                                                                                                                                                                                                                            |
| AC-9.KB11 | e2e   | Given the `Variants` story, Then (after asserting keys are present) axe reports no serious or critical violation (no `aria-prohibited-attr`, no `aria-hidden-focus`), and no `kbd` in any shadow root has an `aria-label`. The CDP subtree of every `[part=separator]` and `[part=glyph]` is ignored.                                                                                                                                                                                                                                                                                                                                                           |
| AC-9.KB12 | e2e   | Given `<button id="p2"><au-kbd keys="Mod+K" aria-hidden="true"></au-kbd> Open</button>`, Then the CDP name of `#p2` is `Open` (KD-D11 pattern).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| AC-9.KB13 | e2e   | Given a page stylesheet `au-kbd::part(base) { display: inline }` and `<button id="p3"><au-kbd keys="Shift+K" platform="other"></au-kbd></button>`, Then `[part=base]` computes `display: inline` and the CDP name of `#p3` is still `Shift K` (not `ShiftK`). The same holds for `keys="Mod+K" platform="apple"`, which gives `Command K`.                                                                                                                                                                                                                                                                                                                      |
| AC-9.KB14 | e2e   | Given `page.addInitScript` stubbing `navigator.platform` to `MacIntel` and `userAgentData` to `undefined`, Then `<au-kbd keys="Mod+K">` shows `⌘`. With `Win32`, Then `Ctrl` and a visible `+` separator. With `userAgentData.platform = 'macOS'` and `navigator.platform = 'Win32'`, Then `⌘`.                                                                                                                                                                                                                                                                                                                                                                 |
| AC-9.KB15 | e2e   | Given the `Variants` story in each of the seven `APPEARANCES` on the themed canvas, Then axe `color-contrast` reports nothing. Each key's text reaches 4.5:1 against its computed background, and the background's alpha is 1. The separator reaches 4.5:1 against a canvas probe.                                                                                                                                                                                                                                                                                                                                                                              |
| AC-9.KB16 | e2e   | Given `forcedColors: 'active'`, Then each `[part=key]` has a border width of at least 1px whose color equals the probed `CanvasText`, its text color is `CanvasText`, and `.kbd__name` still has a 1×1 clipped box (not shown).                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| AC-9.KB17 | e2e   | Given `reducedMotion: 'reduce'`, and again `'no-preference'`, Then every shadow element computes `transition-duration` `0s` and `animation-name` `none`. Given an empty `<au-kbd></au-kbd>` between two words, Then the host computes `display: none` and has a zero-size box.                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-9.KB18 | e2e   | Given `dir="rtl"` on a paragraph containing `<au-kbd keys="Ctrl+K" platform="other">`, Then the `Ctrl` key's center x is **less** than the `K` key's (left to right inside RTL, KD-D10), and `[part=base]` computes `direction: ltr` and `unicode-bidi: isolate`.                                                                                                                                                                                                                                                                                                                                                                                               |
| AC-9.KB19 | e2e   | Given `font-size: 32px` on a parent, Then the base's font size is `0.85 × 32` (±0.5px). Given a fixture text selection over `<p>Press <au-kbd keys="Mod+K" platform="apple"></au-kbd> now</p>`, Then `.kbd__name` computes `user-select: none`.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| AC-9.KB20 | e2e   | Given a module fixture whose page imports **only** `/dist/components/au-kbd.js`, Then `au-kbd` is defined, `customElements.get('au-icon')` is `undefined`, and no `[data-aurora-live-announcer]` exists.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AC-9.KB21 | e2e   | Given Storybook, Then `listStoryNames(request, 'Data Display/Kbd')` equals the sorted `['Playground', 'Usage', 'Variants']`. The `Usage` story has the sections `single-key`, `combination`, `platform`, `symbols`, `plus-key`, `slotted`, `in-text`, `in-button`, `in-menu`, `localization`, `native-kbd`, `rtl` and `theming`, each found by `[data-section]`, and its controls are disabled. The `in-button` and `in-menu` sections use `aria-hidden` on the hint and `aria-keyshortcuts` on the control. That control is a native `button` (in-button) or an `au-menu-item` (in-menu), never an `au-button`, and its value includes the key the hint shows. |
| AC-9.KB22 | e2e   | Given a module fixture with `#before` (a button), `<p>Press <au-kbd keys="Mod+K" platform="apple"></au-kbd></p>`, a slotted `<au-kbd>Fn</au-kbd>` and `#after` (a button), When Tab is pressed from `#before`, Then focus lands on `#after`. No element in either shadow root has a `tabindex`, and `host.matches(':focus-within')` is never true during the Tab.                                                                                                                                                                                                                                                                                               |

## 6. Non-goals

- Key **sequences** (`G` then `I`; write two `au-kbd` with a word between them) and alternatives (`Ctrl+K or /`).
- Listening for or binding the shortcut.
- Generating `aria-keyshortcuts` (Q1).
- Reordering modifiers.
- A `size` or `variant` (it inherits the font size).
- Icons (`au-icon`).
- Detecting keyboard layouts (AZERTY, Dvorak) or the Windows key glyph.
- Hiding hints on touch devices (consumer CSS such as `@media (hover: none)`, README).

## 7. README outline (`src/components/data-display/au-kbd/README.md`)

1. Purpose and import lines. **A native `<kbd>` is fine for one literal key in prose.** Use `au-kbd` for combinations and platform-aware modifiers.
2. API tables: properties, the slot, parts, custom properties. The key table (3.3).
3. Writing `keys`: `+`, `Plus`, `Ctrl++`, aliases, order, unknown tokens, warnings.
4. Platform: `auto` detection, SSR and prerender (set `platform`), tests.
5. Accessibility: what is read, the silent separator, why there is no `aria-label`, the trigger and menu pattern with `aria-keyshortcuts` and `aria-hidden` (KD-D11).
6. Localization (`keyNames`).
7. Forced colors, RTL isolation, copying a hint.
8. Known limits and Phase 6 checks.

## 8. Exports, sidecar, docs and dependencies

**Create:**

- `src/components/data-display/au-kbd/au-kbd.tsx`, `au-kbd.scss`, `au-kbd.constants.ts`, `au-kbd.types.ts`, `index.ts`, `README.md`, `internal/parse.ts`, `internal/describe.ts`, `internal/platform.ts`
- `src/components/data-display/au-kbd/tests/au-kbd.spec.tsx`, `au-kbd.warnings.spec.tsx`
- `src/components/data-display/au-kbd/stories/au-kbd.stories.ts` (exactly `Playground`, `Variants`, `Usage`; title `Data Display/Kbd`), `au-kbd.stories.scss`
- `tests/data-display/kbd-parse.unit.ts`, `kbd-describe.unit.ts`, `kbd-platform.unit.ts`, `kbd-constants.unit.ts`, `kbd-imports.unit.ts`
- `tests/e2e/kbd.spec.ts`

**Change:**

- `package.json` exports: `./data-display/au-kbd` (filled by `generate-component-exports.mjs`) and `./data-display/au-kbd/constants`.
- `scripts/generate-component-exports.mjs`: add `['data-display/au-kbd/constants', 'au-kbd.constants']` to `publicConstantEntries`.
- `scripts/check-component-outputs.mjs`: add `./data-display/au-kbd/constants` to `publicConstantExports`, with the imports `KBD_PLATFORM`, `KBD_KEY`, `KBD_DEFAULT_NAMES` and the types `KbdPlatform`, `KbdResolvedPlatform`, `KbdKeyId`, `KbdKeyNames`.
- `tests/e2e/contrast-sweep.spec.ts`: add `{ title: 'Data Display/Kbd', tag: 'au-kbd' }` to `COMPONENTS`.
- Regenerated, never hand-edited: `.storybook/register-components.mjs`, `src/components.d.ts`, the Custom Elements Manifest and the Vue types. The README must name `keys`, `platform` and the JS-only `keyNames` (`check:custom-elements`).
- **Unchanged:** `src/domains/dependencies.json` (no component dependency), `core-icons.ts`, `scripts/check-architecture.mjs`.

**Docs:** `src/components/data-display/README.md` and `src/domains/data-display/README.md` list `au-kbd`. `docs/COMPONENT_CATALOG.md` gets an "implemented" paragraph that states the narrow admission. `docs/ACCESSIBILITY.md` gets an `au-kbd` section. `docs/ROADMAP.md` gets a new `au-kbd` item (none exists yet), ticked with a "Done as" line pointing to this spec.

## 9. Tasks for the executer (in order; each green before the next)

1. **Pure helpers (RED first).** Write AC-9.KBU1 to KBU4 and watch them fail. Then implement `internal/parse.ts`, `describe.ts`, `platform.ts`, the constants and the types. **Done when:** green.
2. **Skeleton and wiring.** Write AC-9.KB1 to KB9 and watch them fail. Then implement the render (KD-D1 to D9, D13), and wire the exports and both scripts. **Done when:** green, and `check:architecture` and `check:package` pass.
3. **Styles and stories.** Write `au-kbd.scss` (section 4, including the `inline-flex` base, isolation and `user-select`) and the three stories. **Done when:** Storybook builds and the a11y addon is clean.
4. **E2E.** Write AC-9.KB10 to KB22 and watch them fail for the right reason (KB13 must fail if the whitespace text nodes are removed: prove it once with a temporary change). Then fix, and add the kbd to the contrast sweep. **Done when:** green in Chromium.
5. **Bundle guard and docs.** Write AC-9.KBU5, then the section 8 docs, then run `npm run check`. **Done when:** it passes.

## 10. Roadmap items to add (not done in this step)

- **Phase 6:** screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) that "⌘K" is read "Command K" in browse mode and in a paragraph, that the separator is silent, and that `aria-keyshortcuts` with a hidden hint is announced once.
- **Phase 6:** Firefox and WebKit measurements of the word boundary (KS1 to KS4) with both layouts, and of `user-select: none` on the hidden names when copying.
- **Later (`actions`):** `au-button` forwards `aria-keyshortcuts` to its inner button (Q6), with a criterion first. Then the README trigger pattern can use `au-button`.
- **Later:** Q1 to Q5.

## 11. Record of the advisor review

The advisor was consulted before the contract was fixed. Adopted:

1. **Admit narrowly**, like the divider, and say that a single key is a native `<kbd>` (section 1, README item 1).
2. **`keys` primary, slot fallback**, the `+` and `Plus` rules, aliases case-insensitive, unknown tokens verbatim, sequences out of scope (KD-D1, D2).
3. **`platform="auto" | "apple" | "other"`**: `auto` without a `navigator` is `other`, iPadOS `MacIntel` counts as Apple, and specs set the value (KD-D3, AC-9.KBU3, KB8, KB14).
4. **Hidden names per key, never `aria-label`**, and a **word boundary that does not depend on `inline-flex`**: literal whitespace text nodes too, pinned by an `inline` override criterion (KD-D5, D6, AC-9.KB13).
5. **An exit from English names** (`keyNames`, KD-D9).
6. **`aria-keyshortcuts` generation is an open question**, not scope (Q1).

## 12. Open questions

- **Q1.** Publish a pure `toAriaKeyShortcuts(keys, platform)` (`Mod+K` to `Meta+K` or `Control+K`) in the constants sidecar for triggers? v1: no, the consumer writes it. It is useful to the command palette, so it is additive.
- **Q2.** A document-wide platform or name default (for example `data-aurora-kbd-platform` on `<html>`, or a `setKbdDefaults()`), so a prerendered site does not set `platform` on every hint? v1: per element.
- **Q3.** A `separator` prop (for example `then` or none on `other`)? v1: no. `::part(separator)` styles it.
- **Q4.** Should combinations mirror in right-to-left interfaces instead of the isolated left-to-right order (KD-D10)? Decide after the RTL review.
- **Q5.** `Meta` on `other` renders "Meta". Should Windows show "Win" and Linux "Super", which needs a third platform value? v1: no.
- **Q6.** Should `au-button` forward `aria-keyshortcuts` to its inner button (like `aria-describedby`)? It is out of this step (it changes `actions`). Until then the trigger pattern uses a native `<button>` (KD-D11). Roadmap item below.

## 13. Deviations from the request

1. **One combination per element**: there are no sequences.
2. **The slot is a fallback**, not a parsed input (KD-D1).
3. **No separator on Apple** (KD-D7), following the platform convention. On other platforms the separator is a silent `+`.
