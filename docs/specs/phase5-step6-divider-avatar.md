# Phase 5, Step 6: `au-divider` and `au-avatar` (spec)

Status: implemented (designer decisions of 2026-11-28: DD-25 and DD-26 in [`phase5-design-decisions.md`](phase5-design-decisions.md)). Scope: the second box of "Step 6 — Data display additions" in `docs/ROADMAP.md` (`au-divider`, P0, 25 uses; `au-avatar`, P0, 24 uses). Two independent components in one spec because the roadmap groups them; they share nothing at runtime.

Evidence: `re;Flux` docs frontend, wishlist row A.1 #8 ("P0 (cheap)"): 25 `UiDivider` and 24 `UiAvatar` call sites. Contract sketch there: divider = `<hr>`/`role="separator"`, orientation, inset, label; avatar = image, initials or icon fallback, sizes, group, decorative vs named.

**AC prefixes:** `AC-6.DV*` (divider), `AC-6.AV*` (avatar), `AC-6.DVU*` / `AC-6.AVU*` for unit. Test levels: **unit** (Vitest, `node` unless stated: `tests/layout/*.unit.ts`, `tests/data-display/*.unit.ts`), **spec** (Stencil + happy-dom, `src/components/<domain>/<tag>/tests/*.spec.tsx`, run against the built bundle), **e2e** (Playwright, Chromium). Every `it` / `test` title starts with its ID.

---

## 0. Spike results (Chromium 156.0.8078.4, Playwright, 2026-11-25)

A throwaway scratchpad page with custom elements whose open shadow roots held the candidate structures. The accessibility tree was read through CDP (`Accessibility.getPartialAXTree`, `getFullAXTree` walked through `childIds`), and axe-core ran on the whole page.

| #   | Question                                                                                                                            | Result                                                                                                                                                                                                                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DS1 | Shadow `<hr>`, and `<hr aria-orientation="vertical">`                                                                               | `separator`, `orientation: horizontal` and `vertical` respectively.                                                                                                                                                                                                                                    |
| DS2 | Shadow `<hr aria-hidden="true">`                                                                                                    | Ignored (`none`).                                                                                                                                                                                                                                                                                      |
| DS3 | `<div role="separator" aria-labelledby="lt">` holding an `aria-hidden` line span, `<span id="lt">Or</span>`, ...                    | `separator` named `Or`, `orientation: horizontal`. **The child `StaticText "Or"` is still exposed** under the separator (Chromium does not prune separator children).                                                                                                                                  |
| DS4 | The same with `aria-orientation="vertical"`                                                                                         | `separator` named `And`, `orientation: vertical`.                                                                                                                                                                                                                                                      |
| AS1 | `<span role="img" aria-label="Ada Lovelace">` holding `<img alt="">` with a 404 `src`                                               | One `image` node named `Ada Lovelace`, no children. The `error` event fired inside the shadow root.                                                                                                                                                                                                    |
| AS2 | `<span role="img" aria-label="Grace Hopper">` holding `<span aria-hidden="true">GH</span>`                                          | One `image` node named `Grace Hopper`. The initials are not read.                                                                                                                                                                                                                                      |
| AS3 | `<span aria-hidden="true"><span>AL</span></span>`                                                                                   | Ignored.                                                                                                                                                                                                                                                                                               |
| AS4 | axe-core over all of the above                                                                                                      | Only page-level moderate rules (`region`, `landmark-one-main`, `page-has-heading-one`) from the bare fixture. No serious or critical violation.                                                                                                                                                        |
| AS5 | A deferred `img loading="lazy"` 100 000px below the fold, read right after insertion, two frames later, then after `scrollIntoView` | `complete: false`, `naturalWidth: 0`, no request (twice); after scrolling: one request, `load`, `complete: true`, `naturalWidth: 1`. A deferred lazy image is **not** `complete`, so the AV-D5 rule cannot misclassify it. (At 3000px the image loaded at once: the lazy threshold is engine-defined.) |
| DS5 | Screen readers, Firefox, WebKit; whether a named separator's text is read twice                                                     | **Not measured.** Phase 6.                                                                                                                                                                                                                                                                             |

**Conclusions.** (1) A labelled separator works as `role="separator"` + `aria-labelledby` (DS3, DS4). ARIA says a separator's children are presentational, but Chromium keeps the text node, so a screen reader may read "Or" twice; that is a Phase 6 check (Q-DV1). (2) A named avatar is one `image` node whatever the fallback (AS1, AS2), and a decorative one disappears (AS3).

---

# Part A. `au-divider`

## A.1 Admission criteria (`docs/COMPONENT_CATALOG.md`)

The catalogue warns that "a visual wrapper around one native element … should generally remain outside the public catalogue". A **plain horizontal rule is exactly that**: `<hr>` plus three CSS declarations. The admission rests on the cases `<hr>` cannot express.

1. **Recurring need.** Yes: 25 uses in one app, and every settings page, menu, toolbar, card and sign-in form ("or continue with") has separators.
2. **Composition first.** **Partly fails** for the plain case (`<hr>` is enough). It passes for the rest: `<hr>` is a void element, so a **labelled** divider needs `role="separator"`, a name, decorative lines on both sides of the text, and a rule for when the text is meaningful. A **vertical** divider inside a flex row needs stretch sizing, `aria-orientation` and an inline-axis border, which consumers get wrong (zero height, or a horizontal separator role on a vertical line).
3. **Distinct contract.** Small but real: orientation, label alignment, inset, decorative versus semantic.
4. **Accessibility.** Specifiable and testable (DS1 to DS4): role, orientation only when vertical, the name of a labelled divider, nothing exposed when decorative.
5. **Theming.** `--aurora-divider-*` custom properties with fallbacks to `--aurora-color-border` and `--aurora-color-text-muted`; parts for the line and label.
6. **Modularity.** No dependency at all: no `au-icon`, no shared service, only `warn-once`.
7. **Maintenance value.** Low cost (no state machine, no events). The value is one consistent rule across 25 sites and the labelled and vertical cases.

**Verdict:** admit, **narrowly**, in **`layout`** (the catalogue's domain map lists "divider" under `layout`; the wishlist's "layout / data-display" is resolved to the catalogue). The README states plainly that a bare `<hr>` remains a valid choice for a plain horizontal rule.

## A.2 Decisions

| #      | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Reason / evidence                                                                                                                                                                                                                                                                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DV-D1  | **One structure for every case:** `div[part=base]` holding `span[part~=line][part~=line-start]`, `span[part=label]#label` (with the default slot) and `span[part~=line][part~=line-end]`. Semantic dividers put `role="separator"` on the base. **Not `<hr>`**.                                                                                                                                                                                                                                       | `<hr>` is void, so the labelled case needs `role="separator"` anyway (DS3). One structure means one stylesheet and one set of tests. `role="separator"` on a non-focusable element is the documented ARIA equivalent of `<hr>` (DS1 versus DS3: same role and orientation). This is the justified custom part. |
| DV-D2  | **Orientation.** `orientation` is `horizontal` (default) or `vertical`, reflected. `aria-orientation="vertical"` is rendered **only when vertical** (horizontal is the separator default, so writing it adds nothing). An unsupported value renders horizontal, with one warning per document (`au-divider:orientation`).                                                                                                                                                                             | The roadmap asks for `aria-orientation` only where meaningful.                                                                                                                                                                                                                                                 |
| DV-D3  | **Label.** The divider is **labelled** when the default slot has an assigned element or non-whitespace text (the `au-alert` content rule, re-measured on `slotchange`). Then the base gets `aria-labelledby="label"`, the label is shown between the two lines, and the host gets the component-owned `labelled` attribute. Unlabelled, the label span is `hidden` and only one line is drawn (`line-end` is `display: none`). The label is **plain text**: interactive content in it is unsupported. | The separator name carries the text (DS3). Interactive content inside a separator would be presentational per ARIA.                                                                                                                                                                                            |
| DV-D4  | **Decorative.** `decorative` (boolean, reflected) removes `role`, `aria-orientation` and `aria-labelledby` from the base. A decorative **unlabelled** divider exposes nothing. A decorative **labelled** divider exposes its label as ordinary text (it is never hidden, because visible text must not be silent). The lines are always `aria-hidden="true"`.                                                                                                                                         | For lists, menus and cards whose structure is already conveyed, a separator per item is noise. Text the user can see stays readable (WCAG 1.3.1).                                                                                                                                                              |
| DV-D5  | **Inset.** `inset` is `start`, `end` or `both` (absent means none), reflected, logical. Horizontal: the line is shortened at the inline start, end or both by `--aurora-divider-inset` (default `--aurora-spacing-medium`). Vertical: the same on the block axis. An unsupported value is treated as none, with one warning (`au-divider:inset`).                                                                                                                                                     | List dividers aligned with the text after an avatar or icon. Logical so RTL mirrors it.                                                                                                                                                                                                                        |
| DV-D6  | **Label alignment.** `align` is `start`, `center` (default) or `end`, reflected, logical, used only when labelled. An unsupported value renders `center`, with one warning (`au-divider:align`).                                                                                                                                                                                                                                                                                                      | The common "section title" divider starts at the inline start.                                                                                                                                                                                                                                                 |
| DV-D7  | **Lines are borders**, never backgrounds: `border-block-start` (horizontal) or `border-inline-start` (vertical), width `--aurora-divider-thickness` (1px), style `--aurora-divider-style` (`solid`).                                                                                                                                                                                                                                                                                                  | Forced colors erase backgrounds and keep borders (mapped to `CanvasText`).                                                                                                                                                                                                                                     |
| DV-D8  | **Sizing.** Horizontal: `:host { display: block }`, full inline size. Vertical: `:host { display: inline-flex; align-self: stretch; min-block-size: 1em; vertical-align: middle }`, so it fills a flex row and is 1em tall inline. No outer margin by default; `--aurora-divider-spacing` (default `0`) is the block margin (horizontal) or inline margin (vertical).                                                                                                                                 | The roadmap's 25 uses sit in flex toolbars and stacks whose gap already spaces them.                                                                                                                                                                                                                           |
| DV-D9  | **No events, no methods, no observers** beyond `slotchange`.                                                                                                                                                                                                                                                                                                                                                                                                                                          | Nothing to report.                                                                                                                                                                                                                                                                                             |
| DV-D10 | **Constants** in `au-divider.constants.ts` (`DIVIDER_ORIENTATION`, `DIVIDER_INSET`, `DIVIDER_ALIGN`, guards, literals only, no generated `COLOR`), published at `./layout/au-divider/constants`. The decorated module exports only its class.                                                                                                                                                                                                                                                         | `COMPONENT_CONVENTIONS.md`, "Stencil component module exports"; the Step 4 packaging bug.                                                                                                                                                                                                                      |

## A.3 Public API

| Property / attribute | Type                                      | Default        | Reflect | Notes                           |
| -------------------- | ----------------------------------------- | -------------- | ------- | ------------------------------- |
| `orientation`        | `'horizontal' \| 'vertical'`              | `'horizontal'` | yes     | DV-D2.                          |
| `decorative`         | `boolean`                                 | `false`        | yes     | DV-D4.                          |
| `inset`              | `'start' \| 'end' \| 'both' \| undefined` | `undefined`    | yes     | DV-D5.                          |
| `align`              | `'start' \| 'center' \| 'end'`            | `'center'`     | yes     | DV-D6. Ignored when unlabelled. |

**Component-owned host attribute:** `labelled` (DV-D3). **Slots:** default (the label). **Events / methods:** none.

**Parts:** `base`, `line`, `line-start`, `line-end`, `label`.

**Shadow structure:**

```html
<!-- semantic, labelled, horizontal -->
<div part="base" role="separator" aria-labelledby="label">
  <span part="line line-start" aria-hidden="true"></span>
  <span part="label" id="label"><slot></slot></span>
  <span part="line line-end" aria-hidden="true"></span>
</div>
<!-- semantic, unlabelled, vertical: the label span is hidden, line-end is display: none -->
<div part="base" role="separator" aria-orientation="vertical">…</div>
<!-- decorative: no role, no aria-orientation, no aria-labelledby -->
```

## A.4 Theming, forced colors, motion, RTL

| Property                           | Fallback                                           |
| ---------------------------------- | -------------------------------------------------- |
| `--aurora-divider-color`           | `--aurora-color-border`                            |
| `--aurora-divider-thickness`       | `1px`                                              |
| `--aurora-divider-style`           | `solid`                                            |
| `--aurora-divider-inset`           | `--aurora-spacing-medium`                          |
| `--aurora-divider-spacing`         | `0`                                                |
| `--aurora-divider-label-color`     | `--aurora-color-text-muted`                        |
| `--aurora-divider-label-font-size` | `--aurora-font-size-sm`                            |
| `--aurora-divider-label-gap`       | `--aurora-spacing-small` (between label and lines) |

- **Contrast.** The label is text: at least 4.5:1 against the canvas in all six theme combinations (`--aurora-color-text-muted` on `--aurora-color-canvas` is at least 5.83:1, computed for `au-code-block`). The line is not text and not a control. A separator is not required to understand the content, so WCAG 1.4.11 does not bind it; the default border color stays. The README tells consumers who use a divider as the only cue to raise `--aurora-divider-color`.
- **Forced colors:** the line border computes to `CanvasText` and the label to `CanvasText` (no `forced-color-adjust: none`).
- **Reduced motion:** the divider has no transition and no animation in any mode.
- **RTL:** inset and alignment are logical (DV-D5, DV-D6).
- **Print:** unchanged (borders print).

## A.5 Acceptance criteria (divider)

### Unit (`tests/layout/`)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                     |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.DVU1 | unit  | (`divider-constants.unit.ts`.) Given the constants module, Then `DIVIDER_ORIENTATION` is exactly `{ horizontal, vertical }`, `DIVIDER_INSET` exactly `{ start, end, both }`, `DIVIDER_ALIGN` exactly `{ start, center, end }` (values equal keys), and each guard (`isDividerOrientation`, `isDividerInset`, `isDividerAlign`) accepts every value and rejects `''`, `'Vertical'`, `undefined` and `1`. |
| AC-6.DVU2 | unit  | (`divider-imports.unit.ts`.) Given every `.ts` / `.tsx` file under `src/components/layout/au-divider/` except `tests/` and `stories/`, Then every import specifier is `@stencil/core`, a relative path inside that directory, or a relative path resolving to `src/shared/warn-once.ts`.                                                                                                                |

### Component spec (`src/components/layout/au-divider/tests/au-divider.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                    |
| -------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-6.DV1 | spec  | Given `<au-divider>`, Then the host reflects `orientation="horizontal"` and `align="center"`, has no `labelled`, `inset` or `decorative`. The shadow `[part=base]` has `role="separator"` and no `aria-orientation` or `aria-labelledby`. `[part=label]` has `id="label"`, the `hidden` attribute and holds the default `slot`. Both `[part~=line]` spans have `aria-hidden="true"`.                   |
| AC-6.DV2 | spec  | Given `orientation="vertical"`, Then the base has `aria-orientation="vertical"`. When `orientation` is set back to `horizontal`, Then `aria-orientation` is removed.                                                                                                                                                                                                                                   |
| AC-6.DV3 | spec  | Given `<au-divider>Or</au-divider>`, Then the host has `labelled`, the base has `aria-labelledby="label"`, and `[part=label]` is not `hidden`. Given `<au-divider>   </au-divider>` (whitespace only), Then it is unlabelled. Given an empty divider, When a `<span>Section</span>` is appended (and `slotchange` fires), Then it becomes labelled; when the span is removed, Then `labelled` is gone. |
| AC-6.DV4 | spec  | Given `decorative` and no label, Then the base has no `role`, no `aria-orientation` and no `aria-labelledby`, also with `orientation="vertical"`. Given `decorative` and the label `Or`, Then the base has no `role` and no `aria-labelledby`, `[part=label]` is not hidden and not `aria-hidden`, and the lines are `aria-hidden="true"`.                                                             |
| AC-6.DV5 | spec  | Given `inset="both"` and `align="start"` with a label, Then the host reflects both. Given `inset="none"`, Then it is treated as no inset (the host reflects the written value; the stylesheet keys only on the three supported values) and, as any unsupported value, logs the `inset` warning (AC-6.DV7).                                                                                             |
| AC-6.DV6 | spec  | Given a `dispatchEvent` spy on the host, When orientation, label, inset and decorative change, Then no event is dispatched.                                                                                                                                                                                                                                                                            |

### Component spec, warnings (`tests/au-divider.warnings.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                     |
| -------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.DV7 | spec  | Given two dividers with `orientation="diagonal"`, Then exactly one `console.warn` names `au-divider` and `orientation`, and both render horizontal (no `aria-orientation`). Given two with `inset="middle"`, Then one warning names `inset`. Given two with `align="left"`, Then one warning names `align`. A valid value logs nothing. |

### E2E (`tests/e2e/divider.spec.ts`, Chromium)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.DV8  | e2e   | Given a module fixture with a default, a vertical, a labelled `Or`, a vertical labelled `And`, a decorative and a decorative labelled `Or` divider, Then the CDP nodes of the bases are respectively: `separator` with orientation `horizontal`; `separator` vertical; `separator` named `Or`; `separator` vertical named `And`; ignored; and for the last, no `separator` in its subtree and a `StaticText` `Or` (DS1 to DS4).           |
| AC-6.DV9  | e2e   | Given a vertical divider inside a `display: flex; align-items: center` row 48px tall, Then its host's block size is 48px (±1), its line's `border-inline-start-width` is `1px` and its style `solid`. Given a vertical divider inside a paragraph, Then its block size is at least the computed `1em`. Given a horizontal divider in a 400px container, Then its inline size is 400px and the line's `border-block-start-width` is `1px`. |
| AC-6.DV10 | e2e   | Given a 400px labelled horizontal divider: with `align="center"`, Then the two lines' widths differ by at most 1px and the label's gap to each line equals `--aurora-divider-label-gap`. With `align="start"`, Then the start line is narrower than the end line. Under `dir="rtl"` with `align="start"`, Then the label's right edge is closer to the container's right edge than its left edge is to the left edge.                     |
| AC-6.DV11 | e2e   | Given a 400px horizontal divider with `inset="start"` and `--aurora-divider-inset: 24px`, Then the line's left edge is 24px (±1) right of the host's left edge and its right edge equals the host's. Under `dir="rtl"`, Then the 24px are on the right. With `inset="both"`, Then the line is 352px wide. Given a vertical divider 48px tall with `inset="both"` and 8px, Then the line is 32px tall.                                     |
| AC-6.DV12 | e2e   | Given the `Variants` story in each of the six `THEMES`, Then (after asserting dividers are present) axe reports no serious or critical violation, and every label's color reaches 4.5:1 against the story canvas.                                                                                                                                                                                                                         |
| AC-6.DV13 | e2e   | Given `forcedColors: 'active'`, Then a line's border color equals the computed system `CanvasText` (probed on a reference element) and its border width is still `1px`, and the label color equals `CanvasText`. Given `reducedMotion: 'reduce'` and also `'no-preference'`, Then every shadow element of every divider computes `transition-duration` `0s` and `animation-name` `none`.                                                  |
| AC-6.DV14 | e2e   | Given a module fixture whose page imports **only** `/dist/components/au-divider.js`, Then `au-divider` is defined and `customElements.get('au-icon')` is `undefined` (no dependency).                                                                                                                                                                                                                                                     |
| AC-6.DV15 | e2e   | Given Storybook, Then `listStoryNames(request, 'Layout/Divider')` equals the sorted `['Playground', 'Usage', 'Variants']`. The `Usage` story has the sections `horizontal`, `vertical`, `label`, `align`, `inset`, `decorative`, `rtl` and `theming`, each found by `[data-section]`, and its controls are disabled.                                                                                                                      |

## A.6 Non-goals (divider)

A spacer, dashed or dotted presets (use `--aurora-divider-style`), interactive or rich label content, a resizable splitter (`role="separator"` with a value is `au-splitter`, P2), list integration that draws dividers between items automatically.

## A.7 README outline (`src/components/layout/au-divider/README.md`)

1. Purpose, import line (`@re-code/aurora/layout/au-divider`), constants import, and **when a bare `<hr>` is enough**.
2. API: properties, the owned `labelled` attribute, slot, parts, custom properties.
3. Semantic versus decorative: when to use `decorative`, and that visible label text is never hidden.
4. Vertical dividers in flex rows and inline text.
5. Labels and alignment; inset for list dividers; RTL.
6. Accessibility, forced colors, contrast note for the line.
7. Known limits and Phase 6 checks.

---

# Part B. `au-avatar`

## B.1 Admission criteria

1. **Recurring need.** 24 uses in one app. Avatars appear in comment threads, author bylines, account menus and member lists of any product.
2. **Composition first.** Without the component, each site writes an `img`, an `error` listener, an initials function (grapheme-safe, which is easy to get wrong), an icon fallback and a naming rule that changes with the fallback. That is behavior, not markup.
3. **Distinct contract.** Yes: a fallback chain with an image state, initials derivation, sizes and shapes, decorative versus named.
4. **Accessibility.** One `image` node named by `label` whatever is shown, or nothing when decorative (AS1 to AS3). Testable.
5. **Theming.** `--aurora-avatar-*` custom properties and parts.
6. **Modularity.** Only the `au-icon` primitive (exempt from `dependencies.json`) and `warn-once`.
7. **Maintenance value.** Moderate cost, high reuse.

**Verdict:** admit `au-avatar` in **`data-display`**. **`au-avatar-group` is deferred** (B.2, AV-D10).

## B.2 Decisions

| #      | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Reason / evidence                                                                                                                                                            |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AV-D1  | **Name.** `label` (the person's or entity's name) is the accessible name. Named: `span[part=base]` has `role="img"` and `aria-label` equal to the trimmed `label`. The `img` always has `alt=""`, initials are `aria-hidden="true"`, the icon is `decorative`. So the name is the same whether the image, the initials or the icon shows.                                                                                                                                                                                                                                                                                                                                                                                                                 | AS1, AS2: one `image` node. An `alt` on the `img` would change the name when the image fails.                                                                                |
| AV-D2  | **Decorative.** With `decorative`, or with a blank `label`, the base has **no role and no `aria-label`**, and has `aria-hidden="true"`. A nameless `role="img"` is never rendered. A blank `label` without `decorative` also logs one warning per document (`au-avatar:unnamed`), so an unintended silent avatar is visible to developers; `decorative` is the explicit way to say "the name is next to it".                                                                                                                                                                                                                                                                                                                                              | Most avatars sit beside a visible name, where a second name would be read twice. A lone avatar without a name is a bug, hence the warning.                                   |
| AV-D3  | **Fallback chain.** (1) The image, once it has **loaded**. (2) Else **initials**: `initials` when non-blank (trimmed, at most 3 graphemes, kept as written), else derived from `label` by `deriveInitials` (AV-D4). (3) Else the **icon** `icon` (default `user-round`, `au-icon` `decorative`). The fallback is rendered underneath while the image loads, so there is never an empty circle.                                                                                                                                                                                                                                                                                                                                                            | A slow or failing image must still identify the person.                                                                                                                      |
| AV-D4  | **`deriveInitials(label)`** (internal, pure): trim; split on Unicode whitespace; keep words whose **first grapheme** contains a letter or number (`/[\p{L}\p{N}]/u`); take the first grapheme of the first kept word and, when there are two or more, of the last kept word; upper-case with `toUpperCase()`. Graphemes come from `Intl.Segmenter(undefined, { granularity: 'grapheme' })`, else from code points (`Array.from`). Non-strings and blanks give `''`.                                                                                                                                                                                                                                                                                       | Grapheme safety keeps combining marks and emoji sequences whole. A single-word CJK name gives one character. `toUpperCase()` is locale-independent on purpose (Q-AV2).       |
| AV-D5  | **Image state.** With a non-blank `src`, the component renders `<img part="image" alt="" src loading decoding="async">` and owns the host attribute `image-state`: `loading` until `load` or `error`, then `loaded` or `error`. `error` removes the `img` from the render. A **`src` change** resets the state to `loading` and renders the `img` again. A blank `src` removes the `img` and the attribute. On `componentDidLoad` and on reconnection, an `img` that is already `complete` is classified at once (`naturalWidth > 0` → `loaded`, else `error`), so an image that settled before the listener ran (prerender, hydration, a moved element) is not stuck in `loading`. A deferred lazy image is not `complete` (AS5), so it stays `loading`. | The image has no event of its own outside the shadow root (`load` and `error` do not bubble out). The `complete` check is the defensive rule for the Step 8 hydration story. |
| AV-D6  | **Size.** `size` is `extraSmall` (24px), `small` (32px), `medium` (default, 40px), `large` (48px) or `extraLarge` (64px): the shared `SIZE` names written as **literals** (no import of the generated constants). `--aurora-avatar-size` overrides any preset. An unsupported value renders `medium` with one warning (`au-avatar:size`). Initials use `calc(size * 0.4)` font size.                                                                                                                                                                                                                                                                                                                                                                      | Badge and button use the same size vocabulary. Literals avoid the Step 4 packaging bug.                                                                                      |
| AV-D7  | **Shape.** `shape` is `circle` (default, `50%`) or `square` (`--aurora-avatar-radius`, default `--aurora-radius-md`). An unsupported value renders `circle` with one warning (`au-avatar:shape`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Organizations and bots are often square.                                                                                                                                     |
| AV-D8  | **`loading`** is `lazy` (default) or `eager`, passed to the `img`. An unsupported value renders `lazy`, no warning.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Avatar lists are long. `crossorigin` and `referrerpolicy` are additive later (Q-AV3).                                                                                        |
| AV-D9  | **No status dot.** Presence or status is out of scope.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | No evidence in the 24 uses. It would need its own name, color-independent cue and live update policy. A consumer can position an `au-badge` next to it.                      |
| AV-D10 | **`au-avatar-group` is deferred** (deviation from the roadmap wording "group"). A group needs an overflow count with a localizable name ("and 3 more"), list semantics around items whose hosts are `img` roles, a maximum and a stacking order that mirrors in RTL. The wishlist gives no group count, and the visual stack is a CSS recipe: a `ul` in a flex row with a negative `margin-inline-start`, `--aurora-avatar-ring-width` / `--aurora-avatar-ring-color` to separate the faces, and the overflow as `<au-avatar initials="+3" label="3 more people">`. The Usage story shows it (section `group-recipe`), and AC-6.AV16 pins it in RTL.                                                                                                      | Admission criterion 2 for the group alone fails today: it composes from `au-avatar` plus a list. Revisit when a second consumer needs the max and overflow logic.            |
| AV-D11 | **Constants and helpers.** `au-avatar.constants.ts` (`AVATAR_SIZE`, `AVATAR_SHAPE`, `AVATAR_LOADING`, `AVATAR_DEFAULT_ICON = 'user-round'`, `AVATAR_MAX_INITIALS = 3`, guards) published at `./data-display/au-avatar/constants`. `internal/initials.ts` holds `deriveInitials` and `normalizeInitials` (no export).                                                                                                                                                                                                                                                                                                                                                                                                                                      | Conventions.                                                                                                                                                                 |

## B.3 Public API

| Property / attribute | Type                                                             | Default        | Reflect | Notes                                                            |
| -------------------- | ---------------------------------------------------------------- | -------------- | ------- | ---------------------------------------------------------------- |
| `src`                | `string \| undefined`                                            | `undefined`    | no      | Trimmed. Blank means none (AV-D5).                               |
| `label`              | `string \| undefined`                                            | `undefined`    | no      | Accessible name and initials source. Trimmed.                    |
| `initials`           | `string \| undefined`                                            | `undefined`    | no      | Trimmed, at most 3 graphemes, kept as written. Blank falls back. |
| `icon`               | `IconName`                                                       | `'user-round'` | no      | Fallback icon when there are no initials.                        |
| `decorative`         | `boolean`                                                        | `false`        | yes     | AV-D2.                                                           |
| `size`               | `'extraSmall' \| 'small' \| 'medium' \| 'large' \| 'extraLarge'` | `'medium'`     | yes     | AV-D6.                                                           |
| `shape`              | `'circle' \| 'square'`                                           | `'circle'`     | yes     | AV-D7.                                                           |
| `loading`            | `'lazy' \| 'eager'`                                              | `'lazy'`       | no      | AV-D8.                                                           |

**Component-owned host attribute:** `image-state="loading" | "loaded" | "error"` (only with a non-blank `src`). **Slots, events, methods:** none.

**Parts:** `base`, `image`, `initials`, `icon`.

```html
<!-- named, image loaded -->
<span part="base" role="img" aria-label="Ada Lovelace">
  <span part="initials" aria-hidden="true">AL</span>
  <img part="image" alt="" src="/ada.jpg" loading="lazy" decoding="async" />
</span>
<!-- decorative, icon fallback -->
<span part="base" aria-hidden="true">
  <au-icon part="icon" icon="user-round" decorative></au-icon>
</span>
```

The `img` is absolutely positioned over the fallback. The fallback gets `visibility: hidden` once `image-state="loaded"`.

## B.4 Theming, forced colors, motion, RTL

| Property                       | Fallback                                        |
| ------------------------------ | ----------------------------------------------- |
| `--aurora-avatar-size`         | the size preset                                 |
| `--aurora-avatar-background`   | `--aurora-color-canvas` (opaque in every theme) |
| `--aurora-avatar-color`        | `--aurora-color-text-muted`                     |
| `--aurora-avatar-border-color` | `--aurora-color-border`                         |
| `--aurora-avatar-border-width` | `1px`                                           |
| `--aurora-avatar-radius`       | `--aurora-radius-md` (square only)              |
| `--aurora-avatar-font-family`  | `--aurora-font-family-body`                     |
| `--aurora-avatar-font-weight`  | `--aurora-font-weight-semibold`                 |
| `--aurora-avatar-ring-width`   | `0` (the group recipe sets it)                  |
| `--aurora-avatar-ring-color`   | `--aurora-color-surface`                        |

- **Contrast.** Initials are text: muted text on canvas is at least 5.83:1 in all six combinations (computed for `au-code-block`), asserted in AC-6.AV13.
- **Forced colors:** the base keeps a `CanvasText` border (1px minimum, so the shape is visible without a background), initials and icon are `CanvasText`, the image is not adjusted.
- **Reduced motion:** the image fades in over at most `--aurora-motion-duration-fast`; under `prefers-reduced-motion: reduce` the duration is `0s` (the motion tokens are zeroed globally, and the component also has its own media query).
- **RTL:** initials are not reordered (they are text in the label's own direction). The group recipe overlaps toward the inline start.

## B.5 Acceptance criteria (avatar)

### Unit (`tests/data-display/`)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.AVU1 | unit  | (`avatar-initials.unit.ts`.) Given `deriveInitials`: `'Ada Lovelace'` → `'AL'`; `'  ada   king  lovelace '` → `'AL'`; `'Plato'` → `'P'`; `'李小龍'` → `'李'`; `'émile zola'` → `'ÉZ'`; `'Émile Zola'` → `'ÉZ'` (the combining mark stays with its letter); `'👩‍💻'` → `''`; `'👩‍💻 Grace Hopper'` → `'GH'`; `'(she/her) Ada'` → `'A'`; `'3M Company'` → `'3C'`; `''`, `'   '`, `undefined`, `null`, `42` → `''`.                                |
| AC-6.AVU2 | unit  | Given `normalizeInitials`: `' ab '` → `'ab'` (kept as written, not upper-cased); `'abcd'` → `'abc'`; `'+12'` → `'+12'`; `'👩‍💻👩‍💻👩‍💻👩‍💻'` → three whole emoji sequences; `''`, `'  '`, `7` → `''`. With `Intl.Segmenter` removed from the global scope (restored after), `deriveInitials('Ada Lovelace')` is still `'AL'` (code-point fallback).                                                                                                 |
| AC-6.AVU3 | unit  | (`avatar-constants.unit.ts`.) Given the constants module, Then `AVATAR_SIZE` holds exactly `extraSmall`, `small`, `medium`, `large`, `extraLarge`, `AVATAR_SHAPE` exactly `circle`, `square`, `AVATAR_LOADING` exactly `lazy`, `eager`, `AVATAR_DEFAULT_ICON` is `'user-round'` and is one of the values of `ICONS.outline`, `AVATAR_MAX_INITIALS` is `3`, and each guard accepts every value and rejects `''`, `'Medium'` and `undefined`. |
| AC-6.AVU4 | unit  | (`avatar-imports.unit.ts`.) Given every `.ts` / `.tsx` file under `src/components/data-display/au-avatar/` except `tests/` and `stories/`, Then every import specifier is `@stencil/core`, a relative path inside that directory, or a relative path resolving to `src/shared/warn-once.ts` or `src/foundations/icons/`. None imports `src/foundations/constants`.                                                                          |

### Component spec (`src/components/data-display/au-avatar/tests/au-avatar.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.AV1 | spec  | Given `<au-avatar label="Ada Lovelace">`, Then the host reflects `size="medium"` and `shape="circle"` and has no `image-state` and no `decorative`. `[part=base]` has `role="img"` and `aria-label="Ada Lovelace"` and no `aria-hidden`. `[part=initials]` has `aria-hidden="true"` and text `AL`. There is no `img` and no `au-icon`.                                                                                |
| AC-6.AV2 | spec  | Given `label="Ada Lovelace" initials="X"`, Then the initials read `X`. With `initials="  "`, Then they read `AL`. Given `label="👩‍💻"` and no initials, Then there is no `[part=initials]` and there is an `au-icon[part=icon]` with `icon="user-round"` and `decorative`; with `icon="bot"`, Then its `icon` is `bot`. In each case the base keeps `role="img"` and `aria-label` equal to the label.                   |
| AC-6.AV3 | spec  | Given `decorative` and `label="Ada Lovelace"`, Then the base has no `role` and no `aria-label` and has `aria-hidden="true"`, and the initials still read `AL`. Given no `label` (and `decorative`), Then the base has no `role` and the icon is shown.                                                                                                                                                                |
| AC-6.AV4 | spec  | Given `label="Ada" src="/a.png"`, Then an `img[part=image]` has `alt=""`, `src="/a.png"`, `loading="lazy"`, `decoding="async"`; the host has `image-state="loading"`; the initials are rendered too. When `load` is dispatched on the `img` (with `naturalWidth` defined as 32), Then `image-state` is `loaded`. Given `loading="eager"`, Then the `img` has `loading="eager"`; given `loading="soon"`, Then `lazy`.  |
| AC-6.AV5 | spec  | Given `src="/a.png"`, When `error` is dispatched on the `img`, Then `image-state` is `error`, no `img` is rendered and the initials remain. When `src` changes to `/b.png`, Then `image-state` is `loading` and an `img` with `src="/b.png"` is rendered. When `src` is set to `'  '`, Then there is no `img` and no `image-state`.                                                                                   |
| AC-6.AV6 | spec  | Given `HTMLImageElement.prototype` patched (in this test only, restored after) so `complete` is `true` and `naturalWidth` is `0`, When `<au-avatar label="A" src="/x.png">` renders and loads, Then `image-state` is `error` without any `error` event. With `naturalWidth` `16`, Then `loaded`. When a host whose image errored is removed and re-attached, Then it renders with `image-state="error"` and no `img`. |
| AC-6.AV7 | spec  | Given a `dispatchEvent` spy on the host, When the image loads and when it fails, Then the host dispatched no event.                                                                                                                                                                                                                                                                                                   |

### Component spec, warnings (`tests/au-avatar.warnings.spec.tsx`)

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.AV8 | spec  | Given two avatars with no `label` and no `decorative`, Then exactly one `console.warn` names `au-avatar` and `label`, and both bases have no `role`. Given an avatar with `decorative` and no label, Then nothing is logged. Given two with `size="huge"`, Then one warning names `size` and both reflect `size="huge"` but render the 40px preset class; two with `shape="hexagon"` give one warning naming `shape`. |

### E2E (`tests/e2e/avatar.spec.ts`, Chromium)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.AV9  | e2e   | Given a module fixture with `label="Ada Lovelace"` and a `src` routed to a 404, Then `image-state` becomes `error` (polled), the initials `AL` are visible, and the CDP node of the base is `image` named `Ada Lovelace`. The full AX subtree under it has no other non-ignored node.                                                                                                                                                   |
| AC-6.AV10 | e2e   | Given a `src` routed to a 1×1 PNG, Then `image-state` becomes `loaded`, the `img` is visible with `object-fit: cover` and fills the base's **padding box** (the base's size minus twice its border width, so the 1px border stays a visible ring; amended 2026-11-28, DD-26), the initials compute `visibility: hidden`, and the CDP node is still one `image` named by the label. Given a decorative avatar, Then its base is ignored. |
| AC-6.AV11 | e2e   | Given one avatar per size, Then the hosts are 24, 32, 40, 48 and 64px square (±0.5). Given `--aurora-avatar-size: 72px` on a `small` avatar, Then it is 72px. Given `shape="square"`, Then the base's border radius equals `--aurora-radius-md`; `circle` computes `50%`. The initials' font size is 40% of the size (±0.5px).                                                                                                          |
| AC-6.AV12 | e2e   | Given a fixture with `src` routed to a request that never completes, Then the host has `image-state="loading"` and the initials are visible (no empty circle).                                                                                                                                                                                                                                                                          |
| AC-6.AV19 | e2e   | Given a module fixture with a 100 000px spacer and, below it, `<au-avatar label="Ada" src>` routed to a 1×1 PNG (request count recorded), Then after load plus two animation frames the host has `image-state="loading"` and no image request was made (AS5). When the avatar is scrolled into view, Then `image-state` becomes `loaded` (polled) after exactly one request.                                                            |
| AC-6.AV13 | e2e   | Given the `Variants` story in each of the six `THEMES`, Then (after asserting avatars are present) axe reports no serious or critical violation, the avatar background's alpha is 1, and the initials reach 4.5:1 against it.                                                                                                                                                                                                           |
| AC-6.AV14 | e2e   | Given `forcedColors: 'active'`, Then an initials avatar and an icon avatar have a base border width of at least 1px with the color `CanvasText` (probed), and the initials color is `CanvasText`.                                                                                                                                                                                                                                       |
| AC-6.AV15 | e2e   | Given `reducedMotion: 'reduce'`, Then the `img`'s `transition-duration` is `0s`. Given `'no-preference'`, Then it is greater than `0s` and at most `0.12s`. No shadow element has an `animation-name` other than `none`.                                                                                                                                                                                                                |
| AC-6.AV16 | e2e   | Given the `Usage` story's `group-recipe` section and the same markup under `dir="rtl"`, Then in LTR each avatar's left edge is greater than the previous one's and they overlap (the next left edge is less than the previous right edge); in RTL each right edge is less than the previous one's. The overflow avatar's CDP node is `image` named `3 more people`.                                                                     |
| AC-6.AV17 | e2e   | Given a module fixture whose page imports **only** `/dist/components/au-avatar.js`, Then `au-avatar` and `au-icon` are defined and an icon-fallback avatar renders an SVG inside its `au-icon`.                                                                                                                                                                                                                                         |
| AC-6.AV18 | e2e   | Given Storybook, Then `listStoryNames(request, 'Data Display/Avatar')` equals the sorted `['Playground', 'Usage', 'Variants']`. The `Usage` story has the sections `image`, `initials`, `icon`, `sizes`, `shape`, `decorative`, `fallback`, `group-recipe`, `rtl` and `theming`, each found by `[data-section]`, and its controls are disabled.                                                                                         |

## B.6 Non-goals (avatar)

`au-avatar-group` (AV-D10), a status or presence dot (AV-D9), color hashing from the name (a contrast risk; consumers set `--aurora-avatar-background`), interactive avatars (wrap in a link or `au-button`), `crossorigin` / `referrerpolicy` (Q-AV3), `srcset` / `sizes` (Q-AV4).

## B.7 README outline (`src/components/data-display/au-avatar/README.md`)

1. Purpose, import lines (component and constants).
2. API tables: properties, owned `image-state`, parts, custom properties.
3. Fallback chain and initials rules (with the unit-tested examples).
4. Named versus decorative, the warning, and when to pick each.
5. Group recipe (stack, ring, "+N" with a localized label, list markup, RTL) and why there is no group component yet.
6. Accessibility, forced colors, reduced motion.
7. Known limits and Phase 6 checks.

---

# Part C. Shared sections

## C.1 Files

**Create:**

- `src/components/layout/au-divider/au-divider.tsx`, `au-divider.scss`, `au-divider.constants.ts`, `au-divider.types.ts`, `index.ts`, `README.md`
- `src/components/layout/au-divider/tests/au-divider.spec.tsx`, `au-divider.warnings.spec.tsx`
- `src/components/layout/au-divider/stories/au-divider.stories.ts` (exactly `Playground`, `Variants`, `Usage`; title `Layout/Divider`), `au-divider.stories.scss`
- `src/components/data-display/au-avatar/au-avatar.tsx`, `au-avatar.scss`, `au-avatar.constants.ts`, `au-avatar.types.ts`, `index.ts`, `README.md`, `internal/initials.ts`
- `src/components/data-display/au-avatar/tests/au-avatar.spec.tsx`, `au-avatar.warnings.spec.tsx`
- `src/components/data-display/au-avatar/stories/au-avatar.stories.ts` (exactly the three; title `Data Display/Avatar`), `au-avatar.stories.scss`, and a tiny inline image (data URL) for the stories, never imported from `src/` outside `stories/`
- `tests/layout/divider-constants.unit.ts`, `divider-imports.unit.ts`
- `tests/data-display/avatar-initials.unit.ts`, `avatar-constants.unit.ts`, `avatar-imports.unit.ts`
- `tests/e2e/divider.spec.ts`, `tests/e2e/avatar.spec.ts`

**Change:**

- `package.json` exports: `./layout/au-divider`, `./data-display/au-avatar` (filled by `generate-component-exports.mjs`), `./layout/au-divider/constants`, `./data-display/au-avatar/constants`.
- `scripts/generate-component-exports.mjs`: add `['layout/au-divider/constants', 'au-divider.constants']` and `['data-display/au-avatar/constants', 'au-avatar.constants']` to `publicConstantEntries`.
- `scripts/check-component-outputs.mjs`: add both to `publicConstantExports`: divider imports `DIVIDER_ORIENTATION`, `DIVIDER_INSET`, `DIVIDER_ALIGN`, types `DividerOrientation`, `DividerInset`, `DividerAlign`; avatar imports `AVATAR_SIZE`, `AVATAR_SHAPE`, `AVATAR_LOADING`, `AVATAR_DEFAULT_ICON`, types `AvatarSize`, `AvatarShape`, `AvatarLoading`.
- `.storybook/register-components.mjs` (regenerated by `npm run storybook:registration`) and `src/components.d.ts` (by Stencil). Never hand-edited.
- **Unchanged:** `src/domains/dependencies.json`. The divider imports nothing from another component; the avatar renders `au-icon`, a primitive, which `check-architecture.mjs` exempts (precedent: `au-code-block` D1, `au-alert`). `scripts/check-architecture.mjs`, `scripts/check-storybook.mjs`.

**Docs:** `src/components/layout/README.md` and `src/domains/layout/README.md` list `au-divider`; `src/components/data-display/README.md` and `src/domains/data-display/README.md` list `au-avatar`; `docs/COMPONENT_CATALOG.md` gets "implemented" paragraphs under layout and data display; `docs/ACCESSIBILITY.md` gets sections for both; `docs/TESTING.md` notes the `HTMLImageElement.prototype` patch of AC-6.AV6.

## C.2 Tasks for the executer (in order; each green before the next)

1. **Divider constants and guard.** Write AC-6.DVU1 and DVU2, watch them fail, implement `au-divider.constants.ts` / `.types.ts`. **Done when:** green.
2. **Divider component.** Write AC-6.DV1 to DV7, watch them fail, implement the component and wire the exports and both scripts. **Done when:** green, and `npm run check:architecture` and `npm run check:package` pass (clear `node_modules/.vitest-cache` if specs time out).
3. **Divider styles, stories, e2e.** Write the stylesheet (A.4) and the three stories, then AC-6.DV8 to DV15, watch them fail, fix. **Done when:** green in Chromium.
4. **Avatar helpers.** Write AC-6.AVU1 to AVU4, watch them fail, implement `internal/initials.ts` and the constants. **Done when:** green.
5. **Avatar component.** Write AC-6.AV1 to AV8, watch them fail, implement the component and wire exports. **Done when:** green and the package checks pass.
6. **Avatar styles, stories, e2e.** Write the stylesheet (B.4), the three stories (with the group recipe), then AC-6.AV9 to AV19. **Done when:** green in Chromium.
7. **Docs.** C.1 docs, then `npm run check`. **Done when:** it passes.

## C.3 Open questions

- **Q-DV1.** Does a screen reader read a labelled separator's text twice (DS3: Chromium keeps the `StaticText`)? Fallback if it does: mark the label span `aria-hidden="true"` (the `aria-labelledby` name still resolves from hidden content). Decide after Phase 6.
- **Q-DV2.** Should a plain horizontal divider render a native `<hr>` instead of `role="separator"`? v1: no (DV-D1); revisit only if a screen reader treats them differently.
- **Q-AV1.** Should `label` be required on non-decorative avatars by throwing in development? v1: a warning.
- **Q-AV2.** Locale-aware upper-casing (Turkish dotted i) via `lang`? v1: `toUpperCase()`; the explicit `initials` prop is the escape hatch.
- **Q-AV3 / Q-AV4.** `crossorigin`, `referrerpolicy`, `srcset` / `sizes`: additive if a consumer needs them.
- **Q-AV5.** `au-avatar-group` (AV-D10): build when a second consumer needs max and overflow logic.

## C.4 Roadmap items to add (not done in this step)

- **Phase 6:** screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) that a separator is announced, that a labelled one is read once (Q-DV1), that a vertical one reports its orientation; that a named avatar is one image with its name and a decorative one is silent.
- **Phase 6:** measure separator naming and the avatar `image` node in Firefox and WebKit; the `Intl.Segmenter` fallback on engines without it.
- **Step 8 (prerender/hydration):** confirm the avatar's `complete` check (AV-D5) on a hydrated image that failed before hydration.
- **Later:** `au-avatar-group` (Q-AV5).

## C.5 Deviations from the request

1. **The divider renders `role="separator"` on a `div`, not `<hr>`** (DV-D1). The roadmap allows either; the labelled case cannot use the void `<hr>`.
2. **The divider lives in `layout`**, as the catalogue's domain map says, not `data-display`.
3. **No `au-avatar-group`** (AV-D10; roadmap: "group"). A documented recipe, pinned by AC-6.AV16, covers the stack and the "+N".
4. **No status dot** (AV-D9), as the request allowed.

## C.6 Record of the advisor review

The advisor was consulted before the contracts were fixed. Adopted for this spec:

1. The divider is the candidate most at risk under admission: a plain horizontal `<hr>` is a CSS rule, so the labelled and vertical cases carry the argument (A.1, criterion 2 marked "partly fails").
2. Lines are borders, never backgrounds, because forced colors erase backgrounds (DV-D7, AC-6.DV13).
3. ARIA treats separator children as presentational but Chromium keeps the text: a Phase 6 item (Q-DV1).
4. The avatar checks `img.complete && naturalWidth === 0` at load, and a `src` change resets the error state (AV-D5, AC-6.AV5, AV6).
5. Initials: the explicit prop wins; derivation is pure, grapheme-safe (`Intl.Segmenter`) and unit-tested with single names, CJK and emoji (AV-D4, AC-6.AVU1, AVU2).
6. No label means decorative, never a nameless `role="img"` (AV-D2).
7. If a group were in scope, "+N" would need a localizable name: the deferred recipe uses `label` on the overflow avatar for that (AV-D10).
8. Forced colors keep a border on initials and icon fallbacks (AC-6.AV14).
9. Use literals, never the generated `COLOR`/`SIZE` constants (AV-D6, AC-6.AVU4), and test the six `THEMES`.

A second review of the written spec found these, all fixed: the `complete` rule was checked against lazy loading (spike AS5: a deferred lazy image is not `complete`; AC-6.AV19 pins it), and `inset="none"` is now stated to warn like any unsupported value (AC-6.DV5).
