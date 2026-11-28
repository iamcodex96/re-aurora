# Phase 5, Step 9: `au-link` re-verdict

Status: **STILL DEFERRED. Not built** (2026-11-28). This file re-runs the revisit gates G1 to G3 of [`phase5-step5-link.md`](phase5-step5-link.md), section 4, against the `re;Flux` docs frontend evidence, records what was found and updates the revisit conditions. The Step 5 file stays the reference for the alternatives (section 1), the admission table (section 2) and the guidance (section 3); none of them changed. No criteria, tests or executer tasks.

Companion specs: [`phase5-step9-skeleton.md`](phase5-step9-skeleton.md), [`phase5-step9-progress-spinner.md`](phase5-step9-progress-spinner.md).

## 1. Evidence (measured 2026-11-28, `re-flux/apps/docs/src`, read-only)

Request: wishlist row A.1 #21 (P1): "`au-kbd`, `au-link` … external links with `rel` and an icon (GitHub etc.). Link: external indicator and sr-only text, router-agnostic (`href` or slotted)." The row still gives **no call-site count and no visual variants**.

`target="_blank"` sites (`grep -F 'target="_blank"'`): **9 in source**, 11 rendered (one is a `v-for` over 3 engines).

| File                          | Line(s)       | Pattern                                                                          | Kind                                              |
| ----------------------------- | ------------- | -------------------------------------------------------------------------------- | ------------------------------------------------- |
| `App.vue`                     | 75            | Icon-only GitHub link with `aria-label` and `title`, `rel="noreferrer noopener"` | Header action: `au-button href` (icon-only)       |
| `App.vue`                     | 125, 126, 127 | Footer text links with `<span aria-hidden="true">↗</span>`                       | Prose / footer: native `<a>`                      |
| `views/BrowserBenchmarks.vue` | 362           | `v-for` engine links (3 rendered)                                                | Prose / list: native `<a>`                        |
| `views/VisualLabOverview.vue` | 456, 457      | "Open in CodeSandbox / StackBlitz" with `↗`                                      | Call to action: `au-button href` or native `<a>`  |
| `views/Docs.vue`              | 72            | Sidebar utility link with a leading GitHub icon (`docs-sidebar__utility-link`)   | **Navigation**: `au-nav-link` in `au-sidebar-nav` |
| `views/Docs.vue`              | 134           | "Edit or improve docs" with a trailing `mdi-open-in-new` icon                    | Prose: native `<a>`                               |

Findings:

- **None** of the 9 sites has a visually hidden "(opens in a new tab)" text. The `↗` and the icon are `aria-hidden` or unnamed, so a screen-reader user is never told. That is an accessibility gap **in the docs app**, which the documented pattern (Step 5 section 3) closes; it is not a component gap.
- **No visual variant** is used or requested: the prose links share one style, and the only leading-icon link is navigation (`au-nav-link` has a `start` treatment through its slot), the icon-only one is a header action (`au-button`).
- **No component-owned behavior:** no `download` link and no copy-link affordance among the links. `VisualLabOverview.vue:17,305` has a "downloaded" state, but it is a button that writes a file, not a link with `download`.
- **`.aurora-visually-hidden` still does not exist** (no match in `src/foundations`, `src/styles` or `src/scss`). Private copies now exist in **four** components: `au-button` (`.button__visually-hidden`), `au-navbar`, `au-nav-link` and `au-breadcrumb-item`.
- **Prerender/hydration** (Step 8 Part B, "Prerender/hydration story") is still unchecked.

## 2. Gates

| Gate | Condition (Step 5)                                                                                                                                                                                                             | Evidence                                                                                                                                                                                   | Met?   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| G1   | Two or more consumers (or the docs frontend with a call-site count) need **visual link variants** beyond prose typography (`standalone`, `subtle`, `muted`, or a leading-icon layout that is neither a button nor navigation). | One consumer; 9 sites; one prose style; the leading-icon link is navigation, the icon-only link is a header action.                                                                        | **No** |
| G2   | Prerender/hydration has landed **and** the docs frontend writes the new-tab pattern by hand in more than about ten places **after** the utility exists.                                                                        | Both preconditions are false: hydration is open (Step 8 Part B), the utility does not exist. The count (9 source sites) is also under the threshold, and none writes the full pattern yet. | **No** |
| G3   | A link needs component-owned behavior a native `<a>` cannot express (validated `download`, copy-link) and it is not navigation.                                                                                                | No `download` link, no copy-link affordance among the link sites.                                                                                                                          | **No** |

**Verdict: STILL DEFERRED.** The Step 5 admission table stands. The new evidence strengthens the case for the **foundations utility**, not for a component: the docs app's real defect (no new-tab text at any of the 9 sites; the icon-only link's `aria-label` is "re;Flux on GitHub", `locales/en.json:1920`) is fixed by `.aurora-visually-hidden` plus the documented pattern, which also gives G2 its precondition.

## 3. Updated revisit conditions

Reopen `au-link` as its own spec when **any** of these holds, with the evidence recorded in `docs/ROADMAP.md`:

- **G1 (unchanged).** Two or more consumers need visual link variants beyond prose typography, or a leading-icon link that is neither a button nor navigation.
- **G2 (clarified).** The prerender/hydration item has landed, `.aurora-visually-hidden` exists, **and** a consumer writes the full new-tab pattern by hand at more than about ten sites. Counting rule: source sites, not rendered instances (a `v-for` counts once). The `re;Flux` docs stand at 9 today, with 0 complete patterns.
- **G3 (unchanged).** Component-owned link behavior that is not navigation (validated `download`, copy-link).
- **Q2 of Step 5 still leads a future spec:** a light-DOM-rendered `au-link`, so the anchor exists before upgrade.

## 4. Recommendation for the `re;Flux` adoption (guidance, not Aurora work)

- `App.vue:75` icon-only GitHub link → `au-button href target="_blank"` with an icon and `aria-label`, which appends the new-tab text (Navigation API rule 5).
- `Docs.vue:72` → `au-nav-link` inside the docs `au-sidebar-nav`.
- The 7 prose and footer sites → native `<a target="_blank" rel="noopener noreferrer">` with the Step 5 section 3 pattern once `.aurora-visually-hidden` exists (until then, the docs app's own `.visually-hidden` class in `styles/base/_accessibility.scss`).

## 5. Roadmap wording to apply (docs only)

- Step 5, the `au-link` line: append "Re-run in Step 9 with the `re;Flux` evidence (9 `target="_blank"` sites, no variants, no component behavior): still deferred, G1 to G3 not met. `docs/specs/phase5-step9-link-verdict.md`." Leave the box unchecked.
- Phase 2, the visually hidden utility item: append "Evidence (Step 9): private copies in `au-button`, `au-navbar`, `au-nav-link` and `au-breadcrumb-item`; the `re;Flux` docs have 9 new-tab link sites without hidden text; it is G2's precondition for `au-link`; the skeleton and progress READMEs reference it." Consider raising its priority: it is now the cheapest fix with the widest reach.

## 6. Open questions

- **Q1.** Should the visually hidden utility ship together with the documented new-tab pattern as an `.aurora-new-tab` recipe (hidden text plus an icon via `::after` with alternative text `content: "↗" / ""`)? That would be a Phase 2 utilities decision; a CSS `content` cannot be localized, so the hidden text stays markup.
- **Q2 (from Step 5, still open).** Prose link styling as a typography utility (`.aurora-link` or a `prose` scope).
