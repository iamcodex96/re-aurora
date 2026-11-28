# Cross-browser measurements (Phase 6)

Status: **blocked, nothing measured outside Chromium.** The Playwright cache on this machine holds
Chromium only (`chromium-1248`, `chromium-1255`, headless shell and ffmpeg). Firefox and WebKit are not
installed, and downloading them needs the owner's permission, so no Firefox or WebKit result exists yet.
Every Phase 6 "Firefox and WebKit" item in `docs/ROADMAP.md` stays unchecked.

## To unblock

```bash
npx playwright install firefox webkit
PLAYWRIGHT_CROSS_BROWSER=true npm run test:e2e:cross-browser
```

`scripts/test-cross-browser.mjs` runs the e2e files that are meant for the three engines. A failure is not a
verdict: record it below as "fails", "differs" or "passes", and leave the decision (fix, fallback, document)
to the owner.

## What to measure, by component

Fill the last column when a run exists. "Spec" points at the roadmap item that raised it.

| Component / area      | What to measure                                                                                                                                                                                              | Result |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| popover, tooltip      | Support matrix C.1 of `docs/specs/phase5-step4-popover-tooltip.md`: cross-scope anchoring (`anchor-name` / `position-anchor` across shadow roots), `position-area`, the JS fallback                          | n/a    |
| dialog                | Focus handling of `au-dialog`; the opaque surface with relative color syntax                                                                                                                                 | n/a    |
| tabs                  | Indicator geometry with the RTL scroll sign; `<template>` stamping                                                                                                                                           | n/a    |
| navbar                | `ResizeObserver` collapse boundary; sticky behavior; `backdrop-filter` on the bar and on the collapsed panel                                                                                                 | n/a    |
| toast                 | Spikes S14 to S25 (`docs/specs/phase5-step4-toast.md`), the region re-parented into a modal (R11), the top-layer re-show (R14)                                                                               | n/a    |
| button                | Spikes S1, S4, S5, S7, S8 (`docs/specs/phase5-step5-button-aria-link.md`): forwarded ARIA, `popovertarget` across the shadow boundary, link card containing block                                            | n/a    |
| combobox              | `manual` popup in a shadow root with `showPopover({ source })`, `position-area` with the script fallback, Escape in a modal dialog (CX17), `scrollIntoView` of the active option                             | n/a    |
| slider                | Vertical range through `writing-mode`; `::-moz-range-*` track and thumb                                                                                                                                      | n/a    |
| drawer                | `translate` entry with `@starting-style`, `:host(:dir(rtl))`, `dvb` units, scroll lock with `html:has()`                                                                                                     | n/a    |
| menu                  | Focus after Tab (MN13), Escape inside a modal dialog (MN15), `:focus-visible` on scripted `focus()`, `position-area` with fallback                                                                           | n/a    |
| number input / field  | Native spin buttons hidden (`appearance: textfield`, WebKit pseudo-elements), stepper keeps focus in the input, stepper RTL order                                                                            | n/a    |
| splitter              | Pointer capture and drag (touch with `touch-action: none`), zero-size grid track, forced-colors handle, `<script type="module" blocking="render">` first frame                                               | n/a    |
| theme: glass          | `backdrop-filter` with `saturate()`, relative color syntax for the overlay alpha, nested backdrop filters (navbar panel)                                                                                     | n/a    |
| code block, clipboard | Shadow selection copy, `navigator.clipboard` activation, the fallback after rejection, inside a modal, cross-origin iframe, unfocused-document rejection                                                     | n/a    |
| other observers       | `findScrollContainer` across slots, `toggle` sync (sidebar nav), `scrollend`, click lock and fragment focus (toc), `Intl.Segmenter` fallback (avatar), `aria-labelledby` across a slot (chip), 24px hit area | n/a    |
