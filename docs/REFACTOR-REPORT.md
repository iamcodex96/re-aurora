# Architecture refactor report

**Status:** architecture and foundation decisions updated; full dependency-backed validation remains pending.

## Scope completed

- Established Aurora as a neutral, themeable, framework-agnostic Web Components library; glass and minimal remain optional themes.
- Clarified Semantic UI as a north-star reference for breadth and problem coverage only, not a cloning blueprint, parity target, or fixed component checklist.
- Defined component admission criteria that prioritize recurring UI needs, composition, distinct behavior/API, accessibility, theming, modularity, and maintenance value.
- Replaced the broad `inputs` domain with responsibility-based `actions` and `forms`, alongside `layout`, `navigation`, `data-display`, `feedback`, and `overlays`.
- Defined a per-component directory convention that colocates implementation, tests, stories, documentation, and public entrypoint.
- Specified component-owned visual/behavioral states: `loading`, `disabled`, and similar states stay in the component by default. A reusable skeleton is a separate component only when it has an independent use case and API.
- Added/updated domain boundary documentation and the architecture checker for seven domains and future per-component directory conventions.
- Kept `foundations`, `shared`, and optional `integrations/basics` / `integrations/flux` areas. No product components or ecosystem adapters were implemented.
- Retained `tokens.json` as the canonical source for spacing/sizing, radii, typography, shadows, motion, breakpoints, and z-index values.
- Retained generation of Sass maps, TypeScript constants/types, and package-level token modules.
- Retained opt-in Sass utility mixins and CSS Custom Property runtime overrides.
- Retained neutral/default, dark, glass, and minimal theme foundations, with glass/minimal opt-in.
- Retained Vitest + `@stencil/vitest`, Playwright E2E, axe checks, architecture checks, token-generation checks, package-content validation, and Stencil `dist` / `dist-custom-elements` output preparation.
- Updated README, architecture, roadmap, contributing guidance, component catalogue, component conventions, and domain documentation.

## Checks completed for this update

- `node scripts/generate-tokens.mjs --check` — passed.
- `node scripts/check-architecture.mjs` — passed (seven domains, zero product component directories, 36 source files).
- `node --check` for all `scripts/*.mjs` — passed.
- `package.json` and `.prettierrc.json` JSON parsing — passed.
- Stale domain references checked; the old `inputs` domain is no longer used by the source architecture.

## Checks not completed

There is still no generated `package-lock.json`; the earlier dependency installation could not complete in the execution environment. Therefore full TypeScript/ESLint, Sass compilation, Vitest, Stencil, Storybook, Playwright/axe, `npm pack`, and clean-consumer import validation remain unverified.

Do not interpret the configured commands or test files as evidence that those commands pass. In a network-enabled environment, run `npm install`, review the generated lockfile, switch CI to `npm ci`, then run `npm run check`, `npm run build-storybook`, and `npm run test:e2e`.

## Explicitly not done

- No product UI components were created.
- No `@re-code/basics` or `@re-code/flux` runtime dependency was added.
- No code was migrated from `re;Flux`; its extraction audit remains pending.
- No one-to-one Semantic UI component reproduction was attempted.
- No license was selected and no repository metadata was invented.
- No commit, remote repository, push, or npm publication was performed.
