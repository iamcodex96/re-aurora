# au-code-block

A themeable block of source code with a copy button, optional line numbers and highlighted lines, a keyboard-reachable scroll region, and a **highlighter you plug in**. Aurora bundles no tokenizer. What the user copies is exactly what the block displays.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step6-code-block.md`](../../../../docs/specs/phase5-step6-code-block.md). It uses the clipboard service and the document announcer from [`docs/specs/phase5-step6-foundations.md`](../../../../docs/specs/phase5-step6-foundations.md).

## Usage

```ts
import '@re-code/aurora/data-display/au-code-block';
import {
  CODE_TOKEN_SCOPE,
  CODE_BLOCK_FEEDBACK_DURATION,
  CODE_BLOCK_HIGHLIGHT_MAX_LENGTH,
} from '@re-code/aurora/data-display/au-code-block/constants';
import type {
  CodeHighlighter,
  CodeHighlightRequest,
  CodeToken,
} from '@re-code/aurora/data-display/au-code-block/constants';
```

```html
<au-code-block language="bash" label="Terminal" code="npm i @re-code/aurora"></au-code-block>
```

## Source

The source is **one of two things**.

1. **The `code` property**, when it is a string (an empty string included). Frameworks should use it: Vue's default `whitespace: 'condense'` collapses whitespace in text children outside `<pre>`.
2. **The light DOM**, otherwise: the first `pre` element child's text, else the first `code` element child's text, else the host's own text. Static HTML and Markdown output (`<pre><code class="language-ts">`) work as they are.

```html
<au-code-block line-numbers highlight-lines="2">
  <pre><code class="language-ts">const a = 1;
console.log(a);</code></pre>
</au-code-block>
```

- **The light DOM is not slotted.** Before the element upgrades (no JavaScript, prerendering) the consumer's `<pre><code>` renders natively. After the upgrade it is not rendered and not in the accessibility tree, so the code is not read twice. The block re-reads it when its text or a `class` changes.
- **Escaping.** Markup in the light DOM is parsed as HTML. Write `&lt;` and `&amp;` for literal `<` and `&`, or use the `code` property, which is never parsed.
- **A `code` that is not a string** (a number, an object) is treated as unset, with one warning per document, and the light DOM is used.
- **Normalization** is one function. CRLF and CR become LF. Whitespace-only lines are removed at both edges, so there is **no trailing newline**. Unless `no-dedent` is set, the exact common leading whitespace of the non-blank lines is removed (a tab and spaces are different prefixes). The result is what is displayed and what is copied.

## API

### Properties

| Property / attribute                    | Type                           | Default       | Reflected | Notes                                                                                                                                                                                                              |
| --------------------------------------- | ------------------------------ | ------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `code` / `code`                         | `string \| undefined`          | `undefined`   | no        | The source when it is a string. Typed `any` in the declarations because Stencil would turn a number into a string for a `string` property. Anything that is not a string is read as unset.                         |
| `language` / `language`                 | `string \| undefined`          | `undefined`   | yes       | Trimmed. Shown in the header, passed to the highlighter and set as `data-language` on the shadow `code`. Blank falls back to the first `language-*` or `lang-*` class on the source `code`, then the source `pre`. |
| `label` / `label`                       | `string \| undefined`          | `undefined`   | no        | Header caption, for example a file name. Blank shows the language instead.                                                                                                                                         |
| `highlighter` (property only)           | `CodeHighlighter \| undefined` | `undefined`   | no        | See "Highlighter". A value that is not a function is ignored, with one warning per document.                                                                                                                       |
| `lineNumbers` / `line-numbers`          | `boolean`                      | `false`       | yes       | A CSS-counter gutter.                                                                                                                                                                                              |
| `highlightLines` / `highlight-lines`    | `string \| undefined`          | `undefined`   | no        | `"1,3-5"`. See "Line numbers and highlighted lines".                                                                                                                                                               |
| `wrap` / `wrap`                         | `boolean`                      | `false`       | yes       | Wraps long lines. No horizontal overflow.                                                                                                                                                                          |
| `noCopy` / `no-copy`                    | `boolean`                      | `false`       | yes       | Hides the copy button and its status.                                                                                                                                                                              |
| `noDedent` / `no-dedent`                | `boolean`                      | `false`       | no        | Keeps the common indentation. Edge blank lines are still removed.                                                                                                                                                  |
| `copyLabel` / `copy-label`              | `string`                       | `Copy`        | no        | Visible text and accessible name of the button. Trimmed; blank falls back.                                                                                                                                         |
| `copiedLabel` / `copied-label`          | `string`                       | `Copied`      | no        | Visible status and announcement after a successful copy. Trimmed; blank falls back.                                                                                                                                |
| `copyFailedLabel` / `copy-failed-label` | `string`                       | `Copy failed` | no        | Visible status and announcement after a failed copy. Trimmed; blank falls back.                                                                                                                                    |
| `codeLabel` / `code-label`              | `string`                       | `Code`        | no        | Accessible name of the scroll region when `label` is blank. Trimmed; blank falls back.                                                                                                                             |

There are no methods (a programmatic `copy()` would have no user activation) and no slots.

### Component-owned attributes

The component writes these on the host. Consumers must not set them.

| Attribute                     | Meaning                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `empty`                       | The normalized code is `''`.                                                    |
| `highlighted`                 | Highlighter output for the current code is rendered.                            |
| `scrollable`                  | The scroller currently has the focusable-region attributes.                     |
| `copy-state="copied\|failed"` | Present only while the copy feedback is shown (`CODE_BLOCK_FEEDBACK_DURATION`). |

### Events

| Event     | When                     | Detail                                                                                 |
| --------- | ------------------------ | -------------------------------------------------------------------------------------- |
| `au-copy` | After every copy attempt | A `CopyResult` (`{ ok, method, reason?, error? }`). It never contains the copied text. |

`au-copy` is dispatched by the clipboard service **on the host** (`bubbles`, `composed`, not cancelable), so `event.target` and `event.composedPath()[0]` are both the host. The block adds no other copy event. The native `click` of the inner button reaches the host as usual. See [`docs/EVENTS.md`](../../../../docs/EVENTS.md) and [`docs/specs/phase5-step6-foundations.md`](../../../../docs/specs/phase5-step6-foundations.md).

```ts
block.addEventListener('au-copy', (event) => {
  const { ok, reason } = (event as CustomEvent).detail;
});
```

### CSS parts

`base`, `header`, `label`, `copy-button`, `copy-label`, `copy-status`, `scroller`, `pre`, `code`, `line`, `line-highlighted` (a highlighted line has both `line` and `line-highlighted`), `token`, and `token-<scope>` (a token has `token` and `token-<scope>`).

```css
au-code-block::part(token-keyword) {
  font-weight: 600;
}
```

### CSS custom properties

Every value falls back to a global code token, and that token aliases an existing semantic token (`--aurora-color-code-surface` is `--aurora-color-canvas`, and so on). The code tokens are redeclared at every theme root, so a themed subtree follows its own values. Set a code token on `:root` to restyle every block, or a `--aurora-code-block-*` property to restyle one.

| Property                                   | Fallback                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `--aurora-code-block-background`           | `--aurora-color-code-surface` (`--aurora-color-canvas`, opaque in every theme)            |
| `--aurora-code-block-color`                | `--aurora-color-code-text` (`--aurora-color-text`)                                        |
| `--aurora-code-block-border-color`         | `--aurora-color-code-border` (`--aurora-color-border`)                                    |
| `--aurora-code-block-radius`               | `--aurora-radius-md`                                                                      |
| `--aurora-code-block-font-family`          | `--aurora-font-family-code` (`--aurora-font-family-mono`), then `ui-monospace, monospace` |
| `--aurora-code-block-font-size`            | `--aurora-font-size-code` (`--aurora-font-size-sm`)                                       |
| `--aurora-code-block-line-height`          | `--aurora-line-height-normal`                                                             |
| `--aurora-code-block-tab-size`             | `2`                                                                                       |
| `--aurora-code-block-padding`              | `--aurora-spacing-medium`                                                                 |
| `--aurora-code-block-max-block-size`       | `none`                                                                                    |
| `--aurora-code-block-header-background`    | the code background                                                                       |
| `--aurora-code-block-header-color`         | `--aurora-color-code-muted` (`--aurora-color-text-muted`)                                 |
| `--aurora-code-block-line-number-color`    | `--aurora-color-code-muted` (`--aurora-color-text-muted`)                                 |
| `--aurora-code-block-highlight-background` | 8% `--aurora-color-primary` mixed into the code background                                |
| `--aurora-code-block-highlight-bar-color`  | `--aurora-color-primary`                                                                  |
| `--aurora-code-block-token-<scope>`        | The default palette below. A scope without a default inherits the code color.             |

### Token palette

`CODE_TOKEN_SCOPE` is a closed set of 18 scopes that have a part name. The default colors are chosen to reach 4.5:1 against the code background and the highlight background in all six theme combinations (checked by `AC-6.CB29`).

| Scope                                                                                    | Default color                       |
| ---------------------------------------------------------------------------------------- | ----------------------------------- |
| `comment`                                                                                | `--aurora-color-text-muted`, italic |
| `keyword`, `tag`                                                                         | `--aurora-color-primary`            |
| `string`, `inserted`                                                                     | `--aurora-color-success`            |
| `number`, `constant`, `regexp`, `attribute`                                              | `--aurora-color-warning`            |
| `deleted`                                                                                | `--aurora-color-danger`             |
| `function`, `type`, `builtin`, `variable`, `property`, `operator`, `punctuation`, `meta` | none (part only)                    |

In the minimal theme `--aurora-color-primary` equals the text color, so `keyword` and `tag` are distinguished only when you override `--aurora-code-block-token-keyword`.

## Highlighter

The block ships no tokenizer. You assign a function that turns code into **data**, never HTML:

```ts
type CodeHighlighter = (request: {
  code: string; // the normalized code, exactly what is displayed and copied
  language: string; // '' when none
  signal: AbortSignal; // aborted when the result is no longer wanted
}) => readonly { text: string; scope?: string }[] | null | undefined | PromiseLike<...>;
```

- Return a **flat array of `{ text, scope? }`** tokens. The block renders each token as a text node inside a `span`, so there is no `innerHTML`, no sanitizer and no XSS path. The joined `text` must equal `code` exactly, or the result is rejected.
- Return `null` or `undefined` to decline (for example an unknown language). The code stays plain, with no warning.
- A `scope` is used only if it matches `/^[a-z][a-z0-9-]{0,31}$/`. The token then has `part="token token-<scope>"`. Any other scope keeps the token as a `span` with `part="token"` only and is not a failure. A token given **no scope at all** (absent, `undefined` or `null`) renders as plain text, so it has no element and does not match `::part(token)`. Empty tokens are dropped.
- The result may be a promise. **Races:** the highlighter runs once per change of the effective code, language or highlighter (changes in the same task coalesce into one run). A newer run aborts the older `signal`, and a result or rejection that arrives for a run that is no longer current is dropped silently. While a run is pending the code is shown plain, so stale tokens never cover new code.
- **Failures** (a throw, a rejection of the current run, a result that is not an array, a token without a string `text`, a mismatch) show the code plain and log **one warning per document** (`au-code-block:highlighter`). A failure never disables later runs.
- **Size limit.** Code longer than `CODE_BLOCK_HIGHLIGHT_MAX_LENGTH` (100 000 UTF-16 units) is never passed to the highlighter. It renders plain with one warning per document. Plain rendering has no limit.

For static pages, one loop wires every block:

```ts
import { highlight } from './my-tokenizer'; // your choice; Aurora ships none
for (const block of document.querySelectorAll('au-code-block')) block.highlighter = highlight;
```

Adapters are your code, and they are examples here only (no dependency is added to Aurora).

```ts
// Shiki: codeToTokens gives lines of tokens. Flatten them with a "\n" token between lines.
import { codeToTokens } from 'shiki';

const highlight: CodeHighlighter = async ({ code, language }) => {
  const { tokens } = await codeToTokens(code, { lang: language, theme: 'github-dark' }).catch(
    () => ({ tokens: null }),
  );
  if (!tokens) return null; // unknown language
  return tokens.flatMap((line, index) => [
    ...(index > 0 ? [{ text: '\n' }] : []),
    ...line.map((token) => ({ text: token.content })), // map token.explanation scopes to `scope` if you want colors
  ]);
};
```

```ts
// Prism: Prism.tokenize gives a tree of strings and Token objects. Flatten it, keeping the top-level type.
import Prism from 'prismjs';

const flatten = (items: Array<string | Prism.Token>, type?: string): CodeToken[] =>
  items.flatMap((item) =>
    typeof item === 'string'
      ? [{ text: item, ...(type ? { scope: type } : {}) }]
      : typeof item.content === 'string'
        ? [{ text: item.content, scope: type ?? item.type }]
        : flatten([item.content].flat() as Array<string | Prism.Token>, type ?? item.type),
  );

const highlight: CodeHighlighter = ({ code, language }) => {
  const grammar = Prism.languages[language];
  return grammar ? flatten(Prism.tokenize(code, grammar)) : null;
};
```

Map the library's scope names to the `CODE_TOKEN_SCOPE` names (`keyword`, `string`, `comment`, ...) so that the default palette applies. Prism's `class-name` and `attr-name` are valid scopes without a default color.

## Line numbers and highlighted lines

- `line-numbers` adds a gutter made of CSS counters (`::before`). The numbers are **never copied** (selection copy and the copy button both give the source) and, in engines that support the alternative-text syntax of `content`, they are not read by screen readers. The declaration is written twice so an engine without it still shows numbers.
- `highlight-lines="1,3-5"` marks those lines. The grammar: items separated by commas, each `N` or `N-M` (optional spaces around `-`), decimal integers from 1, `N` not greater than `M`, over the **normalized** code. Empty items and numbers beyond the line count are ignored silently, and a range is clamped to the line count. Anything else (`0`, `-1`, `a`, `1.5`, `5-3`, `2-`) is ignored, and one warning per document lists it.
- A highlighted line is a `mark` element with `part="line line-highlighted"`. The cue is not only color: an inline-start bar marks it, and a screen reader may announce "highlighted". How verbose that is in NVDA and VoiceOver is a Phase 6 check.

## Copy

- The button is a native `<button type="button">` with a decorative `au-icon` and the visible text of `copy-label`. **Its name never changes.** When a header caption exists, the button has `aria-describedby` pointing to it, so a list of buttons reads "Copy, install.sh".
- After a copy, a status beside the button shows `copied-label` or `copy-failed-label` for `CODE_BLOCK_FEEDBACK_DURATION` (2000 ms), the icon changes, and the host has `copy-state`. The status is `aria-hidden`: the spoken feedback is one **polite** announcement through the document live region (`au-code-block:copy` dedupe key).
- **Only the latest click counts.** A result that arrives after a later click has started changes neither the state nor the announcement (its `au-copy` still fires).
- Localize the four labels (`copy-label`, `copied-label`, `copy-failed-label`, `code-label`).
- **In a modal `au-dialog`**, the announcer host and the clipboard fallback textarea move into the dialog (a modal makes everything else inert), so the copy works, focus returns to the button and "Copied" is announced.
- **Fallback focus side effect.** Without `navigator.clipboard.writeText` (or when it is rejected), the service copies through a hidden `textarea` that takes focus for an instant and gives it back. The element that had focus gets `focusout` and `focusin`. See [`docs/ACCESSIBILITY.md`](../../../../docs/ACCESSIBILITY.md).
- The button and status are not rendered when the code is empty or `no-copy` is set.

## Accessibility

- **Scroll region.** `div[part=scroller]` is `tabindex="0"`, `role="group"` and has an `aria-label` (`label`, else `code-label`) **only while the code overflows** on either axis (the host then has `scrollable`). A keyboard user can reach it and scroll with the arrow keys. It is measured with a `ResizeObserver` on the scroller and on the code element, so wrapping, font loading and highlighting are covered. It keeps the attributes while it has focus and is re-evaluated when focus leaves. Without `ResizeObserver` it is measured after each render only.
- **Keyboard.** Tab reaches the copy button (Enter and Space copy) and then, when it overflows, the scroll region.
- **Direction.** The code, the gutter and the highlight bar are always left to right. The header follows the page direction.
- **Forced colors.** Tokens use the system text color. A highlighted line uses `Mark` and `MarkText` and keeps its bar (`CanvasText`). Line numbers use `GrayText`, the button uses `ButtonText` and `ButtonFace`, and the focus ring is `Highlight`.
- **Reduced motion.** Under `prefers-reduced-motion: reduce` every transition is `0s`.
- **Print.** Nothing is clipped: no maximum height, long lines wrap, and the copy control is hidden.
- Screen readers: the button name and description, the announcement, the silent line numbers and how `mark` is announced are checked manually in Phase 6.

## Recipes

### Tabs

Compose the other way round: `au-tabs` holds one block per `au-tab-panel`. Each block copies its own code. `no-tab-stop` on the panel is recommended because the block has its own focusable button.

```html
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
```

Import `au-tabs`, `au-tab`, `au-tab-panel` and `au-code-block`. A block written directly in an unselected panel is connected, upgraded and highlighted at load, but it is not displayed. To defer creation and highlighting too, wrap the block in a `<template>` as the panel's first element child (static HTML only until the open question about framework template compilers is answered). A block measured while hidden has no overflow and is measured again when shown.

A joined look is a CSS recipe: remove the block's own radius and share the panel's border.

```css
au-tab-panel au-code-block {
  --aurora-code-block-radius: 0 0 var(--aurora-radius-md) var(--aurora-radius-md);
}
```

Leave the language and label empty so the header holds only the copy button.

### Maximum height

```html
<au-code-block style="--aurora-code-block-max-block-size: 12rem" code="..."></au-code-block>
```

### Wrap

```html
<au-code-block wrap line-numbers code="..."></au-code-block>
```

## Known limits and Phase 6 checks

- No bundled highlighter, language detection, copy transform (such as stripping `$ ` prompts), start-line offset, sticky gutter, header slot, virtualization, folding or diff rendering beyond the `inserted` and `deleted` scopes.
- Measured in Chromium only: selection copy through a shadow range, the counter alternative-text syntax and the `ResizeObserver` overflow. Firefox, WebKit and the screen-reader checks are Phase 6 items.
- The `mark` on every highlighted line may be verbose in some screen readers (spec question Q6).
