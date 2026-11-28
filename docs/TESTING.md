# Testing strategy

## Test layers

- **Unit (`*.unit.ts`):** pure functions, token generation and Sass compilation behavior. Use Vitest with Node environment.
- **Component (`*.spec.tsx`):** Stencil rendering, properties, events, slots, state and Shadow DOM behavior. Use `@stencil/vitest` with the Stencil environment.
- **Browser/E2E (`tests/e2e`):** actual browser behavior, CSS inheritance, theme switching, keyboard/focus workflows and consumer integration. Use Playwright Test.
- **Accessibility:** run `@axe-core/playwright` against meaningful rendered states, then supplement with manual keyboard and screen-reader checks.
- **Architecture:** `npm run check:architecture` enforces domain and layer boundaries.

## Naming convention

Prefer Given/When/Then structure:

```ts
describe('Given au-button', () => {
  it('When disabled, Then it cannot be activated', async () => {
    // Arrange, act, assert.
  });
});
```

For Stencil component specs, import `render`, `h` and assertions from `@stencil/vitest`; for pure unit tests, import from `vitest`. Keep tests close to the feature. Do not use snapshots as a substitute for assertions about behavior. Visual snapshots should be added only for stable, representative states.

A future component spec follows this pattern:

```tsx
import { describe, expect, h, it, render } from '@stencil/vitest';

describe('Given au-button', () => {
  it('When rendered with a label, Then it exposes the accessible name', async () => {
    const { root } = await render(<au-button>Save</au-button>);
    expect(root).toHaveTextContent('Save');
  });
});
```

## Commands

- `npm test` — unit and component projects.
- `npm run test:watch` — watch mode.
- `npm run test:e2e` — Chromium browser suite.
- `npm run test:e2e:cross-browser` — Chromium, Firefox and WebKit suite after installing all three browsers.
- `npm run check` — lint, typecheck, token generation, architecture, unit/component tests and package verification. `npm run format` and `npm run format:check` are separate formatting commands.

The browser suite validates the foundation story and the first component workflows: native button semantics and click-event propagation across Shadow DOM, disabled/loading activation suppression, component-owned loading state, CSS Custom Property overrides through Shadow DOM, native label association, inline SVG icon rendering, icon accessibility, icon composition inside `au-button`, and serious/critical axe findings. Component-specific browser coverage grows with the component catalogue.

### Storybook component registration

Storybook imports the generated `dist/components/<tag>.js` custom-element modules through `.storybook/register-components.mjs`. This intentionally registers only components with stories instead of loading the full Stencil lazy loader. The `dist-custom-elements` target uses `auto-define-custom-elements`, so importing a component module defines that custom element and its Stencil-managed dependencies. `npm run build:lib` verifies that every currently documented component has both its JS module and declarations before Storybook starts.

Component JavaScript is emitted to `dist/components/<tag>.js`; component declarations are emitted separately to `dist/types/components/<tag>/<tag>.d.ts`. Keep package export maps aligned with these distinct output directories.

## Component test DOM

Component specs use `@stencil/vitest`'s Stencil renderer for deterministic component output, reflected attributes, props, slots and Shadow DOM structure. The renderer's test nodes are not a substitute for native browser elements: do not rely on properties such as `HTMLButtonElement.disabled` being implemented on queried test nodes. Assert the rendered `disabled` attribute in component specs. Use Playwright for native browser semantics, including the actual `HTMLButtonElement.disabled` property, keyboard activation and click suppression.

Construct events through the target's owning document with `target.ownerDocument.createEvent('Event')` and instantiate from the returned event's constructor. In the Stencil/happy-dom component renderer, `defaultView.Event` can resolve through a different window wrapper than the one used internally by the target's `EventTarget`, causing `dispatchEvent()` to reject the event. Components that dispatch events from a host should use the same document-derived constructor from `host.ownerDocument`; this also keeps the event associated with the document that owns an adopted element, such as one inside an iframe.

When happy-dom does not implement an IDL property for an HTML attribute, component tests should assert the serialized attribute instead of relying on an unsupported property getter. Reserve assertions about actual browser property semantics for Playwright. For enumerated attributes such as `spellcheck`, preserve explicit `true` and `false` values as the corresponding string attribute values; they are not ordinary presence-only boolean attributes.

## Vitest configuration and native DOM assertions

Aurora keeps `vitest.config.mts` as its single canonical Vitest configuration. The `.mts` extension makes its ESM module format explicit without changing the package-wide module type.

Run `npm run repair:vitest-config` before invoking Vitest directly. The migration removes a stale `vitest.config.ts` when the canonical `.mts` file exists, or renames the legacy file when it is the only configuration. The `typecheck`, `test`, and `test:watch` scripts run this migration automatically.

Component tests use Stencil's test environment backed by `happy-dom`. Unit/component tests assert rendered attributes and component state; Playwright E2E tests remain the source of truth for browser-native behavior such as `HTMLButtonElement.disabled`, keyboard activation, and click suppression.

### Form-associated custom elements in component tests

`happy-dom` does not currently provide `HTMLElement.attachInternals()`. The component-test setup installs a minimal test-only shim before Stencil registers components decorated with `@AttachInternals`. The shim only supplies the `setFormValue()` and `setValidity()` methods needed for component initialization and render-time synchronization; it does not simulate browser form behaviour. It records the arguments of every `setFormValue()` and `setValidity()` call, and `getTestInternals(host)` (exported from `tests/helpers/form-associated-custom-elements.ts`) returns those calls as `{ setFormValue, setValidity }`, each a list of argument arrays, oldest first, so specs can assert what a component pushed into its internals. The recorder is test-only and does not validate anything. Keep form submission (`FormData`), constraint validation, reset callbacks, disabled-fieldset propagation, and state restoration in Playwright tests running in a real browser. The shim is not included in the published package and must never be imported by component runtime code.

### Static module fixtures

`tests/e2e/helpers/module-fixture.ts` (`openModuleFixture`) serves a static HTML page through `page.route` that imports only the built `/dist/components/<tag>.js` modules. Use it to prove what a consumer gets from a single component import, with no Storybook preview, no global stylesheet and no `<form>` (for example, that `au-alert` defines `au-icon` on its own). Use `openRestoreFixture` from `form-restore.ts` instead when the test needs a parsed `<form>` for browser state restoration.

Playwright's text matchers (`toContainText`, `filter({ hasText })`) and `innerText` do not include light-DOM text that is slotted into a shadow root. To assert what a live region reads, resolve its `slot.assignedNodes({ flatten: true })` in the page, as `tests/e2e/alert.spec.ts` does.

### Resolving Storybook stories in browser tests

Playwright tests resolve stories through Storybook's `/index.json` using the public pair of story title and exported story name. The resolver normalizes case, whitespace, punctuation and Unicode accents because Storybook's display name (for example, `Color Tokens`) can differ in capitalization from the authored export (`ColorTokens`). It also supports a normalized generated-ID fallback when index metadata is incomplete, while keeping generated IDs out of test fixtures. Missing-story errors list available entries to make catalogue mismatches diagnosable. Accessibility tests must assert that their expected component or story content is present before running axe, so an empty Storybook error page cannot pass an accessibility check.

### Playwright Storybook runtime

Playwright starts a fresh Storybook instance on port `6106` through `storybook:e2e`.
This intentionally avoids reusing a developer's potentially stale Storybook server on port `6006`.
The Storybook preview imports the built consumer styles (`dist/styles.css` and
`dist/themes/*.css`) so browser tests exercise the same CSS assets that the package publishes.
E2E tests should wait for their story content before reading computed styles or running axe.

Slotted component content remains in the light DOM of its owning custom-element host.
For example, an `au-icon` slotted into `au-button` must be queried as a child of the
`au-button` host, not as a descendant of the native button inside its Shadow Root.

### User activation in Playwright

Playwright's own page calls (`page.evaluate`, `locator.isVisible()`, `boundingBox()`, `expect(...).toBeVisible()`) run with a user gesture, so each one grants user activation. A test that depends on activation **not** being present, such as a second Escape on a modal `<dialog>` that Chromium must treat as non-cancelable (CloseWatcher rules), must not touch the page between the two key presses: press twice in a row, then read the recorded events afterwards. A real click or key press is what the criterion means by "activation".

### Reading the browser AX tree

Playwright's `toHaveAccessibleDescription`, `toMatchAriaSnapshot` and role-based `expanded` checks run in its own JavaScript engine. They do not see element-reflected relations (`ariaDescribedByElements`, `popoverTargetElement`) or the expanded state a popover invoker gets from the platform. Any ARIA assertion that depends on those reads Chromium's accessibility tree through the DevTools protocol instead, with `axNode(page, handle)` from `tests/e2e/helpers/ax.ts`. It resolves the element with `DOM.describeNode`, calls `Accessibility.getPartialAXTree`, detaches its session, and returns `{ role, name, description, expanded, pressed, hasPopup, disabled, controls, ignored, ignoredReasons }` (`pressed` is `'true' | 'false' | 'mixed'`, `hasPopup` a token, `disabled` a boolean and `controls` the ids from the related nodes). It works through open shadow roots, so pass the inner `<button>` of `au-button` by `evaluateHandle`. `tests/e2e/ax-helper.spec.ts` proves it on a native button, a button inside a shadow root, a popover invoker (spec `docs/specs/phase5-step4-popover-tooltip.md`, C17) and a native button with `aria-pressed`, `aria-haspopup`, `aria-controls` and `disabled`. Chromium only.

**`aria-current` is not in the CDP tree** (spec `docs/specs/phase5-step5-button-aria-link.md`, S6): the protocol has no `current` property, on a native `<button>` or on an `<a href>`, so `axNode` cannot assert it. Assert the inner element's attribute instead, and run axe.

### Reading a whole landmark of the AX tree

`axNode` reads one node. A criterion such as "no `StaticText` under this landmark is the separator" needs the subtree, so `tests/e2e/helpers/navigation.ts` has `axSubtree(page, role, name?)` and `axSubtreeFlat`, which read Chromium's full tree (`Accessibility.getFullAXTree`, through the DevTools protocol) and return the nodes under the first non-ignored node with that role and name, as `{ role, name, ignored }`. The same file holds what the navigation specs share: the six `THEMES` (default, dark, glass, minimal, glass dark, minimal dark), `applyTheme`, the `probe` of a token's computed value, `shadowStyle` (a computed style of an element in a host's shadow root, optionally of a pseudo-element), `focusChain`, `frames` and the axe helpers. Chromium only.

### Toasts under a modal

`axNode` also returns `ignored` and `ignoredReasons`. Chromium drops everything outside an open modal `dialog` from the AX tree with the reason `activeModalDialog`, and it makes those elements unreachable for the pointer and for script focus. **Playwright's role engine does not see this**: `getByRole('status')`, `getByRole('button', { name })`, `getByRole('region')` and `isVisible()` all report an inert region as present and visible, and `locator.click()` retries until it times out on an inert target (toast spec R16, spike S22). So a criterion of the kind "this works while a modal is open" must not use them. It asserts three things instead:

- the CDP node is **not ignored**: `(await axNode(page, handle)).ignored === false` with an empty `ignoredReasons`, and the role and text are the expected ones;
- a **deep `elementFromPoint`** at the target's centre (recursing through `shadowRoot.elementFromPoint`) returns the target itself, not the dialog;
- a **raw `page.mouse.click`** at that point has the effect (for example, the toast is removed).

`tests/e2e/helpers/overlay.ts` has `hitTestsAsItself` (the deep hit test) and `clickAtCentre` (the raw mouse click) for this, and `tests/e2e/helpers/toast.ts` has the region and toast handles. `tests/e2e/ax-helper.spec.ts` proves the `ignored` read on a button outside an open modal dialog.

### Timers and events in region specs

Faking timers for `au-toast-region` specs (`src/components/feedback/au-toast-region/tests/`) follows two rules.

- Fake only `setTimeout`, `clearTimeout` and `Date`: `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })`. This works even when it is installed **before** `render()`, which makes the region's connect time exact (the settle delay counts from it). The default set of fakes makes `render()` and `waitForChanges()` hang, because Stencil's own scheduling is faked too. The region reads time with `Date.now()`, so the faked clock covers its timers, its pause arithmetic and its announcer delays.
- happy-dom does not retarget events across shadow roots: a document listener sees the original `au-toast` as `event.target`. The criterion "outside the region the target is the `au-toast-region` host" is therefore asserted in the end-to-end suite (AC-4.N5 checks `target === 'au-toast-region'`), not in the specs.

Document listeners added by a spec outlive the test, because the document is shared by the file. Remove them in `afterEach`, or one test's cancelling listener changes the next test.

### IntersectionObserver in component specs

happy-dom has no layout, so a real `IntersectionObserver` never reports anything. `tests/helpers/intersection-observer-stub.ts` (`installIntersectionObserverStub`) installs a test-only class on the test window: it records the constructor `options` (`instances[n].options`, and every attempt in `attempts`), `observe()` and `disconnect()` calls, lets a spec run the callback with `instances[n].trigger()`, and throws `SyntaxError` for a `rootMargin` of `'bogus'`, as an engine does for an invalid margin. `remove()` deletes the global to reproduce an engine without it. The spec supplies the geometry: it overrides `getBoundingClientRect` on the heading elements and defines `window.innerHeight` (the viewport height `au-toc` reads), and restores both in `afterEach`. Spy on `window.MutationObserver.prototype.disconnect` to assert teardown. The stub never ships and must not be imported by component code. The behavior that needs real layout (the active heading while scrolling, `scrollend`, the click lock, the reveal inside a scroll container) is asserted in `tests/e2e/toc.spec.ts`.

`tests/helpers/observer-stubs.ts` (`installObserverStubs`) is the generic version for the `shared/observers` unit tests: stub `IntersectionObserver`, `ResizeObserver`, `MutationObserver` and `matchMedia` classes on the global object that record the constructor options and every `observe`, `unobserve` and `disconnect` call, and let a test run the stored callback with `deliver()` (or `dispatch()` on a media query list) to check that a callback delivered after cleanup is dropped. A `rootMargin` of `'bogus'` throws `SyntaxError`, `remove()` deletes the four APIs, and `restore()` puts them back.

### Popover API in component specs

happy-dom 21.0.4 has no `showPopover()`, no `hidePopover()` and no `ToggleEvent`, and it reads `popover="hint"` back as `manual`. `tests/helpers/popover-stub.ts` (`installPopoverStub`) installs a test-only stub on the test window: `showPopover` and `hidePopover` record their calls and dispatch `beforetoggle` and `toggle` synchronously (or hold `toggle` back in deferred mode, as a browser does), and `popover="hint"` reads back as written. Component specs run against the built `dist/` bundle, so `vi.mock` of `src/shared/anchored/popover-support.ts` cannot reach the component. A spec forces each detection result by stubbing the platform instead (`api`, `hint`, `anchor` options), and because detection and the "one warning per tag per document" rule are cached per document, each configuration lives in its own spec file (for example `au-tooltip.manual.spec.tsx` and `au-popover.no-api.spec.tsx`). Make a warning-count assertion the first render in its file.

### Clipboard service in the browser

`tests/e2e/clipboard.spec.ts` drives `copyText` from a real click (spec `docs/specs/phase5-step6-foundations.md`). The helpers are in `tests/e2e/helpers/clipboard.ts`. The fixture imports the module by its explicit path (`/dist/collection/shared/clipboard/clipboard.js`) with `openModuleFixture`, and the page's own module script binds a button whose click handler calls `copyText(text, { target: button })`, so the call has the user activation.

- **Permissions.** `context.grantPermissions(['clipboard-read', 'clipboard-write'])` lets `writeText` succeed. **`['clipboard-read']` alone** makes `writeText` reject with `NotAllowedError` (a real denial) while `navigator.clipboard.readText()` still reads the result back. Granting nothing also denies it. `permissions.query` does not predict this (spike FS3), so it is not used.
- **Init scripts.** `removeAsyncClipboard` redefines `Navigator.prototype.clipboard` as `undefined`, so the service has no async API, and keeps the original getter behind `window.__readClipboardText` so the test can still read the clipboard. `execCommandReturnsFalse` makes `document.execCommand` return `false`.
- **FS7, the silent failure.** `execCommand('copy')` on a textarea in `body` while a modal `dialog` is open returns `true` and copies **nothing**, because the textarea is inert and never gets focus. A test therefore asserts the copied text with `readText()`, never the return value, and a modal case where `body` would fail (AC-6.F13). The sealed-dialog case (AC-6.F31) asserts `failed`.
- **Modal tests** read the CDP AX tree (`axNode`) and never `getByRole`, as in "Toasts under a modal". Dialogs are opened by a click or by the page's own handler.

Unit tests (`tests/shared/clipboard/`) run `runCopy` with a stub `ClipboardEnvironment` on happy-dom. They stub `document.execCommand` as an own property and record the deep active element, the textarea's attributes and its parent at call time. happy-dom does not reset an input's selection when it is focused again, so the selection test adds a `focus` listener that does, as a browser does (FS10). Whether `removeAllRanges()` also resets an input's selection (it does in Chromium, which is why the ranges are restored first) is asserted in AC-6.F12 in the browser only.

### Selection copy and counters in the browser (`au-code-block`)

`tests/e2e/code-block.spec.ts` proves two things that only a real engine can answer (spec `docs/specs/phase5-step6-code-block.md`, spike CBS1 to CBS6). **Selection copy through a shadow range:** it selects the shadow `code` with `range.selectNodeContents(code)` plus `document.getSelection().addRange(range)` and presses `ControlOrMeta+C`, and separately drags the mouse from the first to the last character, then compares `readText()` with the source. Generated content (the line-number counters) must never be in the clipboard. **Counters in the accessibility tree:** it reads the full tree with `axSubtree(page, 'code')` and `flattenAx` from `tests/e2e/helpers/navigation.ts`, which walk the nodes depth first through `childIds` (the array of `Accessibility.getFullAXTree` is not in document order), keeps the non-ignored ones, and asserts that no `StaticText` is a number, that the `StaticText` names joined (newlines removed) equal the code, and that the only roles are `StaticText`, `InlineTextBox` and `mark`. Chromium only; Firefox and WebKit are Phase 6.

Other `au-code-block` specifics: a keyboard test reads the CDP role and name of the scroller with `axNode`; the contrast test parses both `rgb()` and `color(srgb ...)` (Chromium reports a `color-mix()` background in the latter form); spec files stub `navigator.clipboard` and `document.execCommand` as own properties, record announcements with `recordAnnouncements`, and put every warning-count criterion in `au-code-block.warnings.spec.tsx` because warnings are cached per document. happy-dom re-enters `dispatchEvent` while it propagates an event across a shadow root, so a spec that counts the events a host dispatches counts distinct event objects.

### Images and the accessibility subtree (`au-avatar`, `au-divider`)

happy-dom reports every `img` as `complete` with a natural width of 0, which `au-avatar` reads as a failed image. `au-avatar.spec.tsx` therefore patches `HTMLImageElement.prototype` (`complete` and `naturalWidth`, restored in `afterEach`) in each test: `complete: false` stands for an image whose request is still running (AC-6.AV4, AV5, AV7), `complete: true` with a natural width of 0 or 16 for one that settled before the component listened (AC-6.AV6). Events are built from the target's own document, as above.

`axSubtreeOf(page, handle)` in `tests/e2e/helpers/ax.ts` returns an element's node and everything below it from the full Chromium tree (`Accessibility.getFullAXTree`), found by backend DOM node id, with `role`, `name`, `ignored` and the CDP `properties` (for example `orientation`) per node, and `flattenAxTree` lists them. Ignored nodes are present with `ignored: true`, so a test can tell "ignored" from "absent". `divider.spec.ts` uses it for the separator roles and orientations; `avatar.spec.ts` for "one non-ignored node under the image". A pending image request holds back the page's load event, so a test that needs one adds the avatar after the fixture has opened. Storybook's dev server caches the built `dist/components/*.js` modules: restart it after a rebuild when a test reads a stale stylesheet.

### Native `<details>` in component specs (`au-accordion`)

happy-dom 21 does dispatch `toggle` itself, synchronously, whenever the `open` attribute of a `<details>` changes (and it toggles a `<details>` on a bubbling `MouseEvent` `click` on its direct `<summary>` child). A browser instead coalesces the changes of one task into one `toggle` that arrives later. `au-accordion-item.spec.tsx` therefore reproduces "closed and opened again before one toggle" (AC-6.AD4) by holding back the details' own `toggle` dispatch while it changes the attribute (`withoutNativeToggle`) and then dispatching one. Native timing, retargeting and the real disclosure are asserted in `tests/e2e/accordion.spec.ts`. `render()` of a markup whose root is a tag that is not registered waits forever, so the accordion specs wrap their markup in a `div`.

### Consumer builds (`check:package`)

`scripts/lib/consumer-build.mjs` builds a throwaway Vite consumer of the built package: Vite from the devDependencies, a temporary directory under the OS temp folder, the repository linked as `node_modules/@re-code/aurora` (so the package `exports` apply, and `dist/` is what is bundled), and a resolver plugin that rejects the specifiers it is given. It returns the emitted files with raw and gzip (level 9) sizes. `scripts/check-consumer-builds.mjs` (AC-8.FX7) imports every component subpath plus `./flux`, `./observers`, `./announcer` and `./clipboard` with `@re-code/flux*` and `rxjs` rejected, first proves with a control build that the plugin does reject Flux, then checks that no emitted file imports Flux or rxjs, and prints the sizes. The only place where emitted code may name `@re-code/flux` is the `aurora-flux:duplicate` warning text. The harness also takes a raw `entry` source instead of a list of imports (with `@lucide/icons` linked beside the package), and reports `isEntry`, `imports` and `moduleIds` per chunk. `check-consumer-builds.mjs` uses it for `AC-8.IC1` (au-icon plus the ten icons of the M12 set registered through `registerLucideIcons`: no `zodiac-virgo` or `a-arrow-down`, at most 20 JS files, entry plus static imports at most 20,000 B gzip) and `AC-8.IC2` (an `au-alert` consumer emits no sentinel, and its five icons are among the fourteen core icon chunks). Control builds (one that uses `ICONS`, one that calls `enableIconAutoload()`) prove first that the sentinels and the budgets can trip. The budgets and the measured numbers are in `docs/ICONS.md`.

### Custom Elements Manifest (`check:package`)

Stencil's `docs-custom-elements-manifest` output target writes `dist/custom-elements.json` (spec `docs/specs/phase5-step8-foundations.md`, section 6). It is generated from the decorators and never edited; it carries tags, attributes, properties, events and methods, but no slots, parts or CSS custom properties (no component has the JSDoc tags yet). `scripts/check-custom-elements.mjs` (AC-8.CE1, CE2) checks that its tag set equals the component subpath exports and the `HTMLElementTagNameMap` keys of `dist/types/components.d.ts`, that a few members were carried over, and that every attribute and event name appears in the README of its component. The last check is the pure function `findUndocumented(manifest, readmes)` in `scripts/lib/custom-elements-check.mjs`, unit tested with fixtures in `tests/foundations/custom-elements-check.unit.ts` (AC-8.CE3). A name counts as documented when it occurs as a whole token, so `fontsize` does not document `size`. When the check reports a gap, fix the README, not the manifest.

**Vue types.** `scripts/generate-vue-types.mjs` (in `build:lib`, after the Stencil build) writes `dist/types/vue.d.ts` from the manifest's tag list: a `declare module 'vue'` augmentation that maps each tag to `new () => { $props: ... }` over Stencil's `LocalJSX` interface, exported as `@re-code/aurora/vue` (types only). A consumer writes `import type {} from '@re-code/aurora/vue'` and keeps `compilerOptions.isCustomElement` for `au-`. Stencil types an event handler as `onAu-tab-change`, while a Vue template's `@au-tab-change` is read as `onAuTabChange`, so the generated file types both spellings. The check script verifies that `vue.d.ts` declares exactly the manifest's tag set, that each tag has its `LocalJSX` interface, and that the file is the generator's output (AC-8.CE5).

AC-8.CE4 is a type fixture, `tests/types/vue-global-components.ts`, compiled by `tsc -p tsconfig.vue.json` (part of `npm run typecheck`) against the `vue` stub `tests/types/vue-stub.d.ts`. It has its own tsconfig because importing Stencil's `components.d.ts` loads its global `HTMLElementTagNameMap`, which `tsconfig.test.json` (the component specs) does not have today. `npm run typecheck` first runs `node scripts/generate-vue-types.mjs --typecheck`, which writes the same file from `src/components.d.ts` into the git-ignored `tests/types/generated/`, so a cold checkout typechecks before it builds.

### Live announcer test utility

`tests/helpers/live-announcer.ts` (test-only, never imported by runtime code) has `announcerHost(doc)`, `announcerText(doc, politeness)` and `recordAnnouncements(doc, { timestamps? })`. With `{ timestamps: true }` each record also carries `at` (`Date.now()` of its batch), which the toast e2e uses to check the interval between two texts. The recorder uses a `MutationObserver` on the host's open shadow root and returns the non-empty texts written, in order, with their politeness and the tag of the host's parent when the batch was delivered. It reads the text from the mutation records, so several writes delivered in one batch are all seen. In a unit test, `await` one microtask after the first `announce()` so the recorder can attach to the lazily created host before a timer-driven write; in the browser the writes are 350 ms after creation. `tests/e2e/helpers/live-announcer.ts` injects the same function into the page (`recordAnnouncements.toString()`), so one implementation serves both levels.

Announcer unit specs fake only `setTimeout`, `clearTimeout` and `Date`, import the timings from `src/shared/live-announcer/announce-timing.ts` (never literal numbers), and call `disposeAnnouncer(document)` in `afterEach`. An announcer e2e asserts the modal case through the CDP node (`ignored` false, `ignoredReasons` empty), as the toast does.

### Utilities and the link card

`tests/foundations/scss.unit.ts` (`AC-8.UT1` to `AC-8.UT4`) compiles `generate-utilities` with Dart Sass and splits the expanded CSS into top-level rules, so a selection is compared with the full output rule by rule (byte-identical, in order). A rule inside `@media` is indented one level more than the same rule compiled alone, so the comparison unindents it first. `tests/foundations/utility-checks.unit.ts` tests the pure functions of `scripts/lib/utility-checks.mjs` (the layer split, the class-name extraction and snapshot diff, the budgets); `check:styles` runs them on the built files: `AC-8.UT5` and `AC-8.UT6` in `scripts/check-styles.mjs`, `AC-8.UT7` in `scripts/check-utility-size.mjs`. The class-name snapshot is a golden file: update it only on purpose (`node scripts/check-styles.mjs --update-utility-snapshot`).

`tests/e2e/card.spec.ts` (`AC-8.CD1` to `AC-8.CD6`) opens the `link-card` section of the `Data Display/Card` `Usage` story. The hit tests need the card in the viewport (`elementFromPoint` returns `null` outside it), so the spec scrolls it into view, and it reads points 4px inside the edge midpoints, not the corners (`.card` clips them). Sequential focus starts from the section heading made focusable by the test. The mouse-click check stops the link's default action, because a fragment navigation moves focus away from the link. Chromium reports the card host's role as `none` (not `generic`) when it leaves it out of the tree, so the spec accepts both. The Storybook preview imports `dist/styles.css`, and the dev server does not reload it on a rebuild: restart the server after `build:styles` when you run Playwright against a server you started yourself.
