# Phase 5, Step 5: `au-link` verdict

Status: **DEFERRED. Not built in this step.** This document records the evaluation, the guidance that replaces the component for now, and the conditions to revisit it. Scope: the `au-link` box of "Step 5 — Navigation" in `docs/ROADMAP.md` ("only if visual variants justify a component over a utility class").

The shared decisions (N1 to N10 and the spikes) are in `phase5-step5-navbar.md`, Part 0.

Evidence: `re;Flux` docs frontend, wishlist row A.1 #21 (P1): "external links with `rel` and an icon (GitHub etc.)", "external indicator and sr-only text, router-agnostic (`href` or slotted)". The wishlist gives **no call-site count** for links and **no visual variants**.

---

## 1. Alternatives compared

| Need                                                                                  | Already covered by                                                                                           | Gap                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A link that looks like a button (call to action, "Get started", "GitHub" in a header) | `au-button href` (link mode: `target`, `rel` union, new-tab text and icon, unavailable links, router cancel) | None.                                                                                                                                                                                                                                                                    |
| A link inside site navigation (header, sidebar) with a current state                  | `au-nav-link` (this step, `phase5-step5-navbar.md`, Part 1), using the same resolver                         | None.                                                                                                                                                                                                                                                                    |
| A link inside running text (prose, footers, table cells)                              | A native `<a>` styled by the consumer's typography                                                           | The new-tab text and icon must be written by hand, and **Aurora has no visually hidden utility class** (only `au-button`'s private `.button__visually-hidden`). Browsers already apply `noopener` to `target="_blank"` by default. Only `noreferrer` is an extra choice. |

## 2. Admission criteria (`docs/COMPONENT_CATALOG.md`)

| #   | Criterion         | Finding for an inline `au-link`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Recurring need    | Plausible (external links in docs), but **unquantified**: the wishlist has no count, unlike the other P0 and P1 rows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2   | Composition first | Partly **fails in the other direction.** Button-styled and navigation links are already covered by components (section 1). For prose, the behavior to duplicate is small (a hidden text span, a decorative icon, optional `noreferrer`). But a utility class cannot inject the hidden text, and the utility that would make the hand-written pattern short does not exist yet. That is a foundations gap, not a component gap.                                                                                                                                                                                  |
| 3   | Distinct contract | **No.** Its props would be `au-nav-link`'s minus `aria-current` and `disabled`. There is no state model, no event, and no keyboard behavior beyond a native link. The roadmap condition ("visual variants") has **no evidence**: no variant was requested.                                                                                                                                                                                                                                                                                                                                                      |
| 4   | Accessibility     | It can be specified, but the two possible shapes are both weak for prose. **Shadow `<a>` from `href`:** before upgrade (and under prerendering until the Step 8 hydration item) the text renders with **no link**, which is worse in running text than in a header (crawlers, reader modes, copied HTML). **Slotted consumer `<a>`:** the new-tab text in the shadow root is **not part of the slotted anchor's accessible name**, because a link's name comes from its own subtree. Adding it would mean writing into the consumer's element (a child span or `aria-label`), which breaks the one-writer rule. |
| 5   | Theming           | Possible, but prose link color and underline are typography, which consumers already theme with the semantic tokens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 6   | Modularity        | Fine.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 7   | Maintenance value | **Low.** It would be a fourth renderer of the link contract (after `au-button`, `au-nav-link` and `au-breadcrumb-item`) without a behavior of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Verdict: DEFERRED.** `au-link` does not clearly beat `au-button` link mode, `au-nav-link`, or a native `<a>` with a utility class. The only real gap it would close (a short, correct new-tab pattern in prose) is closed more cheaply by a foundations utility and a documented pattern, without the pre-upgrade cost of a shadow link in running text.

## 3. Guidance until then (for the READMEs and `docs/ACCESSIBILITY.md`)

- Use `au-button href` for button-styled links and `au-nav-link` inside `au-navbar` and `au-sidebar-nav`.
- For a prose link that opens a new tab, write the pattern the components render:

  ```html
  <a href="https://github.com/…" target="_blank" rel="noopener noreferrer"
    >GitHub<span class="aurora-visually-hidden"> (opens in a new tab)</span
    ><svg aria-hidden="true" focusable="false" width="1em" height="1em" …></svg
  ></a>
  ```

  `.aurora-visually-hidden` is the utility proposed in section 5. Until it exists, use the consumer's own visually hidden class.

- Router integration for prose links is the router's own link component, or the native `click` cancel (Navigation API, rule 7).

## 4. Revisit conditions (gates, not tests)

Reopen `au-link` as its own spec when **any** of these holds, with evidence recorded in `docs/ROADMAP.md`:

- **G1.** Two or more consumers (or the docs frontend with a call-site count) need **visual link variants** beyond prose typography, for example `standalone`, `subtle` or `muted`, or a leading-icon layout that is not a button and not navigation.
- **G2.** The Step 8 prerender/hydration item lands, so a shadow-DOM link renders as a real `<a>` in static HTML, **and** the docs frontend shows the new-tab pattern hand-written in more than about ten places after the utility below exists.
- **G3.** A link needs component-owned behavior that a native `<a>` cannot express (for example a validated `download` or a copy-link affordance), and it is not navigation.

## 5. Roadmap wording to apply when Step 5 closes (docs only; no code, no tests, no executer tasks)

- Replace the Step 5 `au-link` line with: "- [ ] `au-link`: **Deferred, not built:** `au-button` link mode, `au-nav-link` and a native `<a>` cover the cases; no visual variants were requested. Verdict and revisit gates G1 to G3: `docs/specs/phase5-step5-link.md`." Leave the box unchecked, as for `au-spinner` and `au-progress` in Step 3.
- Add under Phase 2 "Next foundations increments": "- [ ] Add a `visually-hidden` utility class (`.aurora-visually-hidden`, and a Sass mixin that components reuse instead of private copies such as `.button__visually-hidden`), documented with the new-tab link pattern from `docs/specs/phase5-step5-link.md`."

## 6. Open questions

- **Q1.** Should prose link styling (color, underline offset, visited, hover) ship as an optional typography utility (for example `.aurora-link` or a `prose` scope)? That would be a Phase 2 utilities decision, not a component.
- **Q2.** If G1 is met, should `au-link` be a light-DOM-rendered component (an option the conventions allow when native semantics require it), so the anchor exists before upgrade? That would answer the criterion 4 weakness and should be the first design question of a future spec.
