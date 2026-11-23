# Navigation helper (internal)

Pure logic for components that render or wrap a link: `au-button` in link mode, `au-nav-link`, and later `au-link`, `au-breadcrumb`, `au-toc` and `au-sidebar-nav`. It is **internal**: it has no package export. The contract (who writes `aria-current`, `href`, `target`, `rel`, the new-tab indicator, unavailable links, router integration and focus) lives in [`docs/COMPONENT_CONVENTIONS.md`](../../../docs/COMPONENT_CONVENTIONS.md), section "Navigation API"; this helper only normalizes values.

## Exports

| Export                        | Purpose                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ARIA_CURRENT`, `AriaCurrent` | The six `aria-current` tokens: `page`, `step`, `location`, `date`, `time`, `true`.                                                                                                                                                                                                                                                       |
| `normalizeAriaCurrent(value)` | Trims and lowercases. `{ value, invalid }`: `value` is null when the input is unset, empty, `false` or invalid; `invalid` is true only for the last.                                                                                                                                                                                     |
| `isNewTabTarget(target)`      | True when `target` trims and lowercases to `_blank`.                                                                                                                                                                                                                                                                                     |
| `resolveLinkRel(rel, target)` | Consumer tokens (lowercased, deduplicated, in first-seen order) plus `noopener noreferrer` for a new tab. Never removes a token. Null when empty.                                                                                                                                                                                        |
| `NEW_TAB_DEFAULT_LABEL`       | `'(opens in a new tab)'`, the default visually hidden new-tab text.                                                                                                                                                                                                                                                                      |
| `resolveLinkState(input)`     | The one implementation of the link rules for `au-button` link mode, `au-nav-link` and `au-breadcrumb-item`: `{ isLink, attributes, opensNewTab, newTabText, ariaLabel }`. `attributes` is `{ href, target?, rel? }` for an available link and `{ role: 'link', 'aria-disabled': 'true' }` otherwise; `opensNewTab` ignores availability. |
| `NEW_TAB_ICON_PATHS`          | The three `d` values of the 24x24 new-tab icon, so `src/shared` need not import Stencil's `h`.                                                                                                                                                                                                                                           |

## Invariants

- The functions are pure and DOM-free. Warnings (`warnOncePerDocument`) are the caller's job.
- An explicit `opener` token suppresses the added `noopener`.
- `shared` must not import from `components`.

Unit tests live in `tests/shared/navigation/`.
