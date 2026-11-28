# Component structure and conventions

## One directory per public component

Each public custom element lives inside its responsibility domain. Its implementation, tests, Storybook stories, documentation, and public entrypoint stay together.

```text
src/components/actions/au-button/
├── au-button.tsx
├── au-button.scss
├── au-button.types.ts
├── au-button.constants.ts
├── tests/
│   └── au-button.spec.tsx
├── stories/
│   └── au-button.stories.ts
├── README.md
└── index.ts
```

This is the standard layout, not a requirement to create empty files. A small component only keeps files it actually needs. Add `internal/` when the component has non-public helpers or subcomponents whose complexity justifies the separation. Do not expose internal implementation through the component's `index.ts`.

## Keep component states together

A component owns its own visual and behavioral states. For example, `loading`, `disabled`, `pressed`, and `invalid` belong in the component contract and implementation when they describe that component's state.

A button's loading state should render within `au-button` and be styled in its component stylesheet. It does not need a second `loading/`, `skeleton/`, or `views/` implementation. Preserve the component's semantic identity, dimensions, and accessible name while changing its state presentation where appropriate. Similarly, `au-input` owns its disabled, read-only, focused, and invalid states.

A reusable placeholder such as a general content skeleton may become its own public component only when it has independent, recurring use cases and a stable API. It is not a second implementation of every component that can load.

## Composition and dependency graph

Components are independently reusable, but they do not have to be dependency-free. Composite and complex components may compose simpler public components when that relationship is semantically appropriate and provides real reuse.

- Foundations never depend on domains.
- A component may use another component only through its public `index.ts`; never import another component's private implementation files, `internal/`, tests, or stories.
- Cross-domain dependencies must be declared in `src/domains/dependencies.json`.
- The declared domain graph must remain acyclic.
- Dependencies should point from higher-level compositions toward simpler primitives. A primitive must not depend on a composite that already uses it.
- Do not add a dependency merely to share markup. Use native HTML or a private fragment when no independent component contract is needed.

`au-input` owns its native `<label>` and `<input>` relationship inside one Shadow Root. It does not nest `au-label`, because a label in `au-label`'s separate tree scope cannot target the input. `au-label` remains useful for standalone light-DOM association with native controls in the same tree scope.

## Naming and contracts

- Public custom element tags and component directories use the `au-` prefix (e.g. `au-button`, `au-label`).
- CSS custom properties retain the `--aurora-` prefix.
- Keep component-specific constants namespaced, e.g. `BUTTON_VARIANTS`, `BUTTON_SIZES`, and `LABEL_SIZES`; derive TypeScript union types from those constants.
- Shared design tokens such as `SIZES`, `PADDING`, `MARGIN`, and `MOTION_DURATIONS` remain in foundations and are not duplicated as component constants.
- Component props backed by shared spacing presets must accept the shared `PaddingToken` / `MarginToken` types. Use `PADDING.small` and `MARGIN.medium` in TypeScript, JSX, Lit and framework templates instead of repeating string literals. For component-specific variants, use that component's exported constants such as `CARD_VARIANT.surface` or `BADGE_COLOR.success`.
- Keep serialized HTML attribute values documented too: plain HTML consumers can write `padding="small"`, while framework templates should bind the shared constant (`:padding="PADDING.small"` in Vue) so TypeScript tooling can catch typos.
- Prefer semantic properties (`variant`, `size`, `disabled`, `loading`, `type`) over collections of unrelated boolean flags.
- Validate public attribute values at runtime; TypeScript declarations cannot constrain arbitrary markup or JavaScript callers.
- Document properties, reflected attributes, defaults, events, slots, CSS custom properties, CSS parts, keyboard behavior, and accessibility semantics. Do not document CSS parts for components that intentionally render in light DOM.

## Shadow DOM and semantic labels

Shadow DOM is the default for components that own interactive controls. A component that intentionally needs native light-DOM semantics may opt into scoped light-DOM rendering and must document the reason.

`au-label` uses scoped light-DOM rendering so `for` can associate with a native control in the same tree scope. Without `for`, it renders an inline label fragment suitable for composition inside a parent's native `<label>`. Composite controls must create the actual label/input relationship inside their own tree scope.

## Native element refs and strict optional properties

Stencil JSX `ref` callbacks accept an optional element. Keep the callback parameter contextually typed by Stencil instead of narrowing it to a required element type, and handle the absent value before accessing the element. When a component stores a ref, declare the field as an explicit union such as `private inputElement: HTMLInputElement | undefined;` rather than an optional class property (`inputElement?: HTMLInputElement`). With `exactOptionalPropertyTypes`, an optional property may be omitted but cannot be assigned `undefined`; an explicit union can represent the ref lifecycle directly.

```tsx
private inputElement: HTMLInputElement | undefined;

// In render():
<input
  ref={(element) => {
    this.inputElement = element;
    if (!element) return;
    // Work with the mounted native element here.
  }}
/>
```

Apply the same pattern to other native refs (`HTMLButtonElement`, `HTMLTextAreaElement`, SVG elements, and so on). Do not weaken `exactOptionalPropertyTypes` to work around a ref mismatch.

### Optional native attributes

With `exactOptionalPropertyTypes`, do not pass `string | undefined`, `boolean | undefined`, or similar values directly to optional native JSX attributes. Omit unset attributes instead. For a small number of attributes, use conditional object spreads; for a larger attribute set, a component-scoped helper may remove only `undefined` values before spreading the object into JSX. Such a helper must preserve meaningful falsy values (`false`, `0`, and `''`) rather than filtering by truthiness. Keep one-off helpers inside their owning component; promote them to shared foundations only after multiple domains have a demonstrated need.

```tsx
const nativeAttributes = omitUndefinedAttributes({
  autoComplete: this.autocomplete,
  spellcheck: this.spellcheck,
  min: this.min,
});

<input {...nativeAttributes} />;
```

Do not silence these errors with type assertions, broaden Stencil's intrinsic element types, or disable `exactOptionalPropertyTypes`.

## Tests and stories

Tests follow Given/When/Then naming and are written before implementation. Cover pure logic, Stencil behavior, accessible semantics, keyboard interaction, state transitions, and browser-only behavior at the appropriate layer. Storybook demonstrates representative states and themes; it is not a substitute for tests.

**Every component has exactly three stories, named `Playground`, `Variants` and `Usage`.** This applies to components only; the Foundations stories (`stories/Foundations/`) document the rules components follow and keep their own structure, with no `Playground` or `Variants`:

- `Playground`: one interactive instance driven by Storybook controls, including the header/footer/slot composition when the component has any.
- `Variants`: every visual treatment or state (variant, color, state) side by side.
- `Usage`: the documentation page with every way to use the component, laid out like a Foundations page (eyebrow, title, intro, numbered sections with the exact attribute or class beside each sample). Cover the size or spacing scale, shape options, slot composition, form association, nesting, placements, RTL and in-context examples, each as its own numbered section. Each section carries a `data-section` attribute so tests can target it. Controls are disabled on this story.

Do not add further stories (`States`, `Composition`, `FormAssociated`, `Nested`, `Placements`, `RTL`...): that material becomes a section of `Usage`. Unit and Playwright tests cover the behavior and target one of the three stories (usually `Playground`) or set up their own fixture. A Playwright spec per component pins the exact story set with `listStoryNames`.

`npm run check` enforces this: `check:stories` (`scripts/check-story-convention.mjs`) fails when any `src/components/**/stories/*.stories.ts` file exports a story other than the three, or lacks one. Foundations stories and child elements with no story file (an empty `stories/` folder) are exempt.

## Stencil source discovery and runtime entrypoints

Stencil discovers and compiles component implementations from `src/components` under `srcDir: 'src'`. Keep DDD ownership as the first directory below that compiler-owned root, for example `src/components/forms/au-label` and `src/components/actions/au-button`. The parallel `src/domains/<domain>` directories hold domain boundaries, dependency declarations, and domain-level documentation; they are not the decorated-component source root.

The package root `src/index.ts` is reserved for shared runtime utilities, tokens, constants, and data structures. **Never export decorated Stencil components from this file or from domain barrels imported by it.** Stencil's `dist-custom-elements` output target emits one module per component; public package subpaths point directly at those generated modules. This keeps the component graph under Stencil's compiler and preserves granular imports.

Component implementation and component-specific constants remain normal TypeScript/TSX. Stencil transpiles them as part of its component source graph, so type aliases, `import type`, and `export type` are valid there. The generated token runtime remains `.mjs` with `.d.mts` declarations because the package root utility entrypoint re-exports that JavaScript ESM module. Do not hand-edit generated token outputs; use the token generator.

## Stencil and Storybook compiler boundaries

- Decorated component TSX lives under `src/components/<domain>/<component>/`; the component directory itself is the implementation boundary, with tests and stories colocated. `src/domains/` is for DDD metadata/documentation only.
- `stencil.config.ts` sets `srcDir: 'src'`. Keep the component tree under `src/components` so Stencil can discover and transpile decorated component files before Rollup bundles them.
- The Storybook framework is `@storybook/web-components-vite`, and stories use Lit templates in `.stories.ts`. A React Storybook configuration is not applicable: Stencil TSX is not React JSX and does not imply a React runtime.

### Storybook registration

Storybook registration is generated by `scripts/generate-storybook-registration.mjs` from the component subpath exports in `package.json`. Do not edit `.storybook/register-components.mjs` manually or import the full lazy loader in Storybook: granular registration mirrors the package's per-component consumption model. Keep story IDs stable because Playwright smoke tests navigate to them.

Component JavaScript is emitted to `dist/components/<tag>.js`; component declarations are emitted separately to `dist/types/components/<tag>/<tag>.d.ts`. Keep package export maps aligned with these distinct output directories.

## Event contracts

- Prefer native DOM events when the component wraps a native control and the native event already expresses the interaction. Do not re-emit `click`, `focus`, `blur`, or other equivalent native events as duplicate custom events.
- Test that native events bubble and cross the Shadow DOM boundary when the public API relies on them. Native UI events such as `click` are composed; the observed `event.target` is retargeted to the custom-element host outside the shadow tree.
- Use Stencil `@Event()` / `EventEmitter<T>` for semantic component events that do not have an equivalent native event or need a stable typed payload. Give each event a documented name, detail type, `bubbles`, `composed`, and `cancelable` policy. Set `bubbles: true` and `composed: true` when consumers must listen outside the component's Shadow DOM.
- Keep event names and listener examples framework-neutral in component documentation. Follow the shared [event conventions](EVENTS.md): `addEventListener` is the platform baseline; framework listener syntax is only an adapter.
- Disabled and loading controls must not dispatch activation events when the underlying native control is disabled.

## Focus delegation

A component whose shadow root holds **exactly one** focusable element, its control, attaches the shadow root with `shadow: { delegatesFocus: true }`. In v1 that is `au-button` (the inner `button`, or the `a` in link mode), `au-input` (the inner `input`) and `au-list-item` (the inner `a` in link mode; a static item has no focusable element in its shadow root and takes no focus). Then `host.focus()`, the `autofocus` attribute (including the first-focus step of `au-dialog`, D6) and a click on the host's own box reach the control, for every consumer and not only for `au-dialog`.

- The host gets no `tabindex`, so the Tab order is unchanged: one stop, on the control.
- A disabled or unavailable control takes no focus, so `host.focus()` does nothing.
- Do **not** delegate in a host with several focusable elements (`au-chip`, `au-number-input` with its steppers, `au-code-block`, `au-dialog`), or for grouped items under roving focus (the parent moves focus with `item.focus()`, see below).
- Evaluate any other single-control component on its own before adding it. A test per delegating component asserts `shadowRoot.delegatesFocus` and the focused inner element (`tests/e2e/focus-delegation.spec.ts`, spec `phase5-step4-overlays.md`, B.11).

## Grouped components: parent/child contract and roving focus

This applies to every parent element that owns a set of child items with one keyboard tab stop. That means `au-radio-group` / `au-radio` (Step 2) and `au-tabs` / `au-tab` / `au-tab-panel` (Step 5), plus any later listbox or toolbar. Changing it later breaks public markup, so new grouped components must follow it. If they cannot, they document the deviation.

**Tree scopes.** Items are light-DOM children of the parent host. The parent renders a `<slot>` (named slots when it owns several item kinds, for example tabs and panels).

**Item discovery.**

- The parent's items are `slot.assignedElements({ flatten: true })` filtered by the item tag, in DOM order.
- The parent recomputes them on `slotchange`, and once in `componentDidLoad`.
- Do not use `host.querySelectorAll(tag)`: it picks up items of nested groups, for example a radio group inside a tab panel.
- Items must be direct (or slot-forwarded) children. Layout wrappers around items are not supported.

**Item semantics live on the item host.**

- An item does not wrap a native control that has its own grouping, such as `<input type="radio">`. Each item has its own shadow root, which is a separate tree scope, so native name-grouping, arrow keys and position-in-set ("1 of N") break.
- The item host carries `role` (`radio`, `tab`) and its own state attribute (`aria-checked`, `aria-selected`), rendered from its props through `<Host>`. Its content (shadow and slotted) gives its accessible name.

**The group role lives inside the parent's shadow root.** The parent wraps its slot in an element with the composite role, for example `<div role="radiogroup" aria-labelledby aria-describedby><slot></slot></div>`, or `role="tablist"`. This keeps label, hint and error IDREFs in one tree scope. Slotted items still sit under that element in the accessibility tree.

**Attribute ownership.** Each attribute has exactly one writer.

| Written by | On the item host                                                                                                                  | Notes                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Item       | `role`, `aria-checked` / `aria-selected`, its reflected props (`value`, `disabled`, ...)                                          | Rendered through `<Host>`.                                                            |
| Parent     | `tabindex`, `aria-disabled`, the `checked` / `selected` prop, IDs and `aria-controls` / `aria-labelledby` between tabs and panels | The item never renders these attributes, so Stencil's vdom does not fight the parent. |

**IDs.** The parent writes an item's `id` (and a panel's) **only when the item has none**; a consumer `id` is never overwritten, and once the parent has generated one it owns it. The parent never writes a consumer-owned prop. Group-level `disabled`, or a disabled ancestor fieldset (`formDisabled`), reaches items only through `aria-disabled`, which is computed as `item.disabled || groupDisabled`. Item styles key off `:host([aria-disabled='true'])` and `:host([aria-checked='true'])` (or `[aria-selected='true']`), not off their own props alone.

**Child to parent.**

- User interaction uses delegation. The parent listens for `click` and `keydown` on its own host and resolves the item with `(event.target as Element).closest(itemTag)`. It ignores items that are not in its own item list, which is how nested groups stay independent.
- When an item prop the parent depends on (`value`, `disabled`, `checked` / `selected`) changes, the item dispatches the internal event `au-item-update` from a `@Watch`, using `dispatchItemUpdate(host)`. The event is `bubbles: true`, `composed: false`, not cancelable and has no detail. It is internal and is not part of the public contract. The parent re-syncs on it.
- Prop changes do not fire `slotchange`, and the parent never polls.

**Parent to child.** The parent writes the props and attributes it owns (see the table above) and moves focus with a synchronous `item.focus()`. It does not use the async `setFocus()` method and does not use `delegatesFocus`.

**Roving tabindex.**

- The tab stop is the selected, non-skipped item, or else the first non-skipped item. That item has `tabindex="0"`. Other non-skipped items have `tabindex="-1"`. Skipped items, which are disabled by default, have **no** `tabindex`, so a click cannot focus them.
- When the whole group is disabled, no item has `tabindex`.
- Keys are resolved by the pure helper `src/shared/roving-focus/`, described below.
- The caller ignores `keydown` when Alt, Ctrl or Meta is held. It calls `preventDefault()` only when the helper returns an index.
- RTL is read at keydown time with `getComputedStyle(host).direction === 'rtl'`. RTL swaps only the horizontal arrows.

**Activation is a caller policy, not a helper policy.**

| Component          | Orientation                                                             | Wrap | Home/End                          | Activation                                                                                                    |
| ------------------ | ----------------------------------------------------------------------- | ---- | --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `au-radio-group`   | `both` (all four arrows, as native radios), regardless of visual layout | yes  | no (not in the APG radio pattern) | Selection follows focus. Space checks the focused item.                                                       |
| `au-tabs` (Step 5) | `horizontal` by default, `vertical` when `orientation="vertical"`       | yes  | yes                               | Manual by default: arrows move focus, Enter or Space selects. Disabled tabs are skipped (Step 2 Q6 answered). |

**Shared helper API** (`src/shared/roving-focus/`, internal, no package export, unit-tested in `tests/shared/roving-focus/`):

```ts
export type RovingOrientation = 'horizontal' | 'vertical' | 'both';

export interface RovingKeyInput {
  key: string; // KeyboardEvent.key
  current: number; // index of the focused item, -1 when none
  count: number;
  orientation: RovingOrientation;
  rtl: boolean;
  loop: boolean;
  homeEnd: boolean;
  isSkipped: (index: number) => boolean;
}

/** Target index, or `null` when the key is not handled or no item is eligible. May equal `current`. */
export function rovingTargetIndex(input: RovingKeyInput): number | null;

/** The selected index when it is not skipped, else the first non-skipped index, else -1. */
export function initialTabStop(input: {
  count: number;
  selected: number; // -1 when nothing is selected
  isSkipped: (index: number) => boolean;
}): number;

export const ITEM_UPDATE_EVENT = 'au-item-update';
/** Dispatches the internal, bubbling, non-composed item-update event (document-derived constructor). */
export function dispatchItemUpdate(host: HTMLElement): void;
```

Key map:

- `vertical`: ArrowDown moves to the next item, ArrowUp to the previous one.
- `horizontal`: ArrowRight moves to the next item and ArrowLeft to the previous one. In RTL they are swapped.
- `both`: both maps apply.
- With `homeEnd`, Home and End move to the first and last eligible items.
- "Next" from `current = -1` is the first eligible item, and "previous" from `-1` is the last.
- Without `loop`, the movement stops at the ends and returns `current`.

**`au-accordion` follows discovery, `au-item-update` and ownership, but not roving focus (documented deviation).** Its items are discovered through the default slot, an item dispatches `au-item-update` after `open` or `disabled` change, and `open` is shared state: the consumer, the user (native `toggle`) and the parent (single mode, `false` only) write it. Each summary is its own tab stop, as in the APG accordion, so there is no `tabindex` management, no arrow keys and no `src/shared/roving-focus` key handling; the item imports only `dispatchItemUpdate` from it. The single-mode rules copy the native `<details name>` group (spec `docs/specs/phase5-step6-accordion.md`, D3).

**`au-menu` follows discovery, `au-item-update` and the ownership table, but not the group role placement or the default skip (two documented deviations).**

1. **The composite role sits on the host (MN-D1).** `au-menu` is its own `popover="auto"` host and carries `role="menu"` on the host element, not on a wrapper in its shadow root. The popover must sit in the trigger's tree scope for `popovertarget`, the invoker `details` relation and `aria-labelledby` to the trigger to stay valid, and a menu has no label, hint or error IDREFs that need to stay inside one shadow root. The shadow root holds only the default `<slot>` and styles. Items stay light-DOM children, so `menu > menuitem` holds in the accessibility tree. The component is the only writer of `role` and `popover` on its host (a consumer value is overwritten), and the consumer writes the name (`aria-labelledby` or `aria-label`).
2. **Disabled items stay focusable (MN-D9).** The convention's default skips a disabled item, which then has no `tabindex`. A menu follows the APG instead ("disabled menu items are focusable but cannot be activated"): a disabled item gets `aria-disabled="true"` and `tabindex="-1"` from the parent, takes part in arrows and typeahead (`isSkipped` returns `false` for every index, as Step 2 Q6 allows), and does not activate. There is also no resting tab stop: every item has `tabindex="-1"`, the menu moves focus into an item when it opens, and Tab closes the menu.

The menu uses the shared `rovingTargetIndex` with `orientation: 'vertical'`, `loop: true` and `homeEnd: true`, and a menu-local typeahead helper (`overlays/internal/typeahead.ts`). Activation is one path (`click`): Enter and Space call `item.click()`, and the menu dispatches `au-menu-select` and closes. Its popover lifecycle is shared with `au-popover` through `overlays/internal/popover-controller.ts`. Spec: `docs/specs/phase5-step7-form-action.md`, section 3.

## Navigation API

This is the contract reused by `au-button` in link mode and by `au-nav-link`, `au-link`, `au-breadcrumb`, `au-toc` and `au-sidebar-nav` (Step 5). Later navigation components **must** follow it or document the deviation in their spec. The spec is `docs/specs/phase5-step5-button-aria-link.md`, section 4.

**Helper:** `src/shared/navigation/`. It is internal and has no package export. `actions` (`au-button`) and `navigation` both consume it. It exports:

```ts
export const ARIA_CURRENT = {
  page: 'page',
  step: 'step',
  location: 'location',
  date: 'date',
  time: 'time',
  true: 'true',
} as const;
export type AriaCurrent = (typeof ARIA_CURRENT)[keyof typeof ARIA_CURRENT];

/** Trim + lowercase. `value` is null when unset, empty, 'false' or invalid; `invalid` is true only for the last case. */
export function normalizeAriaCurrent(value: unknown): {
  value: AriaCurrent | null;
  invalid: boolean;
};

/** True when `target` trims and lowercases to '_blank'. */
export function isNewTabTarget(target: unknown): boolean;

/** Normalized consumer tokens, plus `noopener` and `noreferrer` for a new tab (no `noopener` when `opener` is present). Null when empty. */
export function resolveLinkRel(rel: unknown, target: unknown): string | null;

export const NEW_TAB_DEFAULT_LABEL = '(opens in a new tab)';

/**
 * The one implementation of rules 3 to 6 for every component that renders a link (`au-button` link
 * mode, `au-nav-link`, later `au-breadcrumb-item`). Pure and DOM-free; the caller renders the result
 * and logs warnings. `attributes` is `{ href, target?, rel? }` for an available link and
 * `{ role: 'link', 'aria-disabled': 'true' }` otherwise. `opensNewTab` is independent of availability.
 */
export function resolveLinkState(input: {
  href: unknown;
  target: unknown;
  rel: unknown;
  newTabLabel: unknown;
  ariaLabel?: unknown;
  unavailable: boolean;
}): {
  isLink: boolean;
  attributes: Record<string, string>;
  opensNewTab: boolean;
  newTabText: string | null;
  ariaLabel: string | null;
};

/** The three `d` values of the new-tab icon (24x24 viewBox) that every link component renders. */
export const NEW_TAB_ICON_PATHS: readonly [string, string, string];
```

**Rules:**

1. **`aria-current` token set** is `ARIA_CURRENT`. The values `false`, empty and unset are omitted, and an invalid value is omitted with one warning per document. The attribute lives on the focusable element that carries the link (the inner `<a>`), never only on a host.
2. **Who writes `aria-current`** (one writer per attribute):

   | Component                             | Writer                                                        | Typical value |
   | ------------------------------------- | ------------------------------------------------------------- | ------------- |
   | `au-button`, `au-link`, `au-nav-link` | The consumer or router, via the host `aria-current` attribute | `page`        |
   | `au-sidebar-nav` items                | The consumer or router, on each item                          | `page`        |
   | `au-breadcrumb`                       | The component, on its **last** item only (see rule 2a)        | `page`        |
   | `au-toc`                              | The component, from the observed heading (see rule 2a)        | `location`    |
   | `au-tabs`                             | Never. Tabs use `aria-selected`.                              | —             |

   **No component infers "current" from `location` or the URL in v1.** Inferring it would be router-specific and not stable under SSR.

   **2a. Parent-owned `aria-current`.** When a parent writes `aria-current` (`au-breadcrumb`, `au-toc`), the attribute on its items is **parent-owned**, as `aria-disabled` and `tabindex` are in the grouped-components ownership table. Consumers must not write it on those items. The item never renders it from its own props, so there is exactly one writer. Each parent's spec documents this in its ownership table.

3. **`href`**: a non-blank string turns on link semantics. It is rendered as written and never sanitized.
4. **`target` and `rel`**: through `isNewTabTarget` and `resolveLinkRel`. The union adds tokens and never removes them.
5. **New-tab indicator**: tied to `_blank` only, never to cross-origin detection. It is a visually hidden localizable text (`new-tab-label`, default `NEW_TAB_DEFAULT_LABEL`) plus an `aria-hidden` inline icon (`part="new-tab-icon"`). An `aria-label` gets the text appended.
6. **Unavailable links**: `role="link"`, `aria-disabled="true"`, no `href`, not focusable, and the click is canceled and stopped at the inner `<a>`. A disabled ancestor fieldset counts as unavailable.
7. **Router integration**: cancel the native composed `click`. There is no router property and no custom navigate event (see [event conventions](EVENTS.md)).
8. **Focus**: one tab stop and one focus ring, on the element that carries `href`. The host is never focusable.

**`au-list-item` takes `current` as a prop (documented deviation from rule 2).** Its host is a `listitem`, so a consumer `aria-current` on the host would double the state with the link's. The item reads the non-ARIA `current` prop (`normalizeAriaCurrent`), renders `aria-current` on the inner `<a>` in link mode and on its own host when it is static, and removes a consumer `aria-current` from the host with one warning (`au-list-item:aria-current`). Spec: `docs/specs/phase5-step9-list.md`, LS-D7.

**Navigation is not a composite widget (documented deviation from "Grouped components").** Site navigation (`au-navbar`, `au-sidebar-nav`, `au-breadcrumb`, `au-toc`) keeps every link in the normal Tab order: item discovery, the ownership table and roving focus do not apply, there are no arrow keys and no `menu`, `menubar` or `tree` role (APG "Disclosure navigation"). Parents write no attribute and no prop on an `au-nav-link`; they style it through private inherited `--_aurora-nav-link-*` properties.

**Landmark naming (`label`).** A navigation component that owns a `<nav>` names it from a non-ARIA `label` prop with a localizable default (`au-navbar` `Main`, `au-sidebar-nav` `Sidebar`, `au-breadcrumb` `Breadcrumb`, `au-toc` `On this page`). A blank `label` falls back to the default. A host `aria-label` is **not forwarded**, because it would create a role-less `generic` node around the landmark. `aria-labelledby` is not supported in v1.

## Shared primitives

`src/components/primitives/` is a reusable lower-level component layer, not an eighth product domain. Product-domain components may depend on primitives through public component entrypoints. Primitives must not depend on product domains. The first primitive is `au-icon`; see [Icons](ICONS.md) for its Lucide names-only constants, core icon chunks, opt-in autoload, deprecated `name` compatibility and custom registration API. A component that renders an icon writes its name as a literal typed `'x' satisfies BuiltInIconName`, never imports the runtime `ICONS`, `normalizeIconName` or `isBuiltInIconName` (`AC-8.IC8`), and adds the icon to `primitives/au-icon/core-icons.ts` (`AC-8.IC6` pins the two together), so it renders with no consumer setup.

## Stencil component module exports

A source module decorated with `@Component()` must export only its decorated component class. Keep component constants, type aliases, validators, and helpers in sibling modules (for example `au-badge.constants.ts` and `au-badge.types.ts`). Publish reusable component constants through the dedicated `.../constants` package subpath; do not add extra exports to the decorated `.tsx` module because Stencil rejects them during bundling. The package-output checker enforces this rule for every component.
