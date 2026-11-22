# Storybook troubleshooting

## Symptoms: `docs.autodocs` TypeScript error or missing `register-components.mjs`

These errors indicate a stale/partially copied `.storybook` directory. Storybook 10 enables Autodocs with `tags: ['autodocs']` in `preview.ts`, not `docs.autodocs` in `main.ts`.

First update `package.json` and the `scripts/` directory from the current project archive, then run the repair command. On macOS, copying only visible files in Finder can leave `.storybook/` untouched because it is a hidden directory. To synchronize the hidden config explicitly, extract the archive to a temporary directory and copy `.storybook` with `cp -R` or use `rsync -a` for the complete project (excluding `.git` and `node_modules`).

Run:

```bash
npm run repair:storybook-config
npm run clean:stencil
npm run typecheck
npm run build:lib
npm run check:storybook
npm run storybook
```

`build:lib` generates `.storybook/register-components.mjs` from the component subpath exports in `package.json`. `repair:storybook-config` also regenerates `.storybook/preview-head.html`, which loads the Lato and Montserrat families used by the Typography foundation stories. `check:component-outputs` intentionally validates Stencil outputs only; Storybook configuration is validated separately by `check:storybook`.

When applying a project ZIP on macOS, do not merge only visible files in Finder. `.storybook` is a hidden directory and can remain from an older version. Prefer extracting into a temporary directory and synchronizing with `rsync -a`, or run the repair command above after updating the visible project files.

## Components build but do not appear in Storybook

The Storybook dev server starts only after `build:lib` and `check:storybook` succeed. Verify that both component stories are indexed in `/index.json`, and that preview registration imports the generated modules from `dist/components`.

If TypeScript still reports `docs.autodocs` in `.storybook/main.ts`, the local checkout contains a stale hidden config file. Run `npm run repair:storybook-config` before `npm run typecheck`; this command rewrites `main.ts` and `preview.ts` for Storybook 10 + Web Components.

## Playwright reports missing controls across multiple stories

Do not hardcode generated IDs such as `actions-button-playground` in browser tests. Storybook 10 generates IDs from the story title and exported story name (for example, `Actions/Button` + `Playground` can become `actions-button--playground`). These IDs can change when titles or naming conventions change.

Aurora's E2E helper resolves a story through `/index.json` using its public title and exported story name. If a story is renamed, the helper fails with the missing title/name rather than silently navigating to a Storybook not-found page. Accessibility tests also assert that the expected component is present before running axe, preventing empty error pages from passing accessibility checks.

## Playwright uses a dedicated preview server

`npm run test:e2e` starts a fresh Storybook process on `127.0.0.1:6106`.
The normal interactive Storybook server remains on port `6006`. This prevents E2E tests
from silently reusing an old interactive server with stale preview assets or component builds.

Storybook imports the built package styles (`dist/styles.css`, `dist/utilities.css` and the built optional themes). Its repair script also recreates `preview-head.html` with the Lato and Montserrat font links before the server starts.
The `check:storybook` command verifies these assets exist before the preview starts.

## Foundation token checks fail in Playwright

Storybook and consumer applications must load the same public stylesheet: `dist/styles.css`, exported as `@re-code/aurora/styles.css`. The library build generates it from `src/styles/global.scss`. `npm run check:storybook` verifies that the compiled asset contains the default semantic tokens and the reduced-motion/forced-colors overrides. Do not import a Stencil-internal global CSS path or compile a separate preview-only copy.

## Foundations E2E tests cannot resolve the design-token story

Storybook derives the display name `Color Tokens` from the `ColorTokens` export. The Playwright resolver compares normalized public title/name labels (case- and punctuation-insensitive) and can fall back to the normalized index ID. Keep tests expressed in terms of the public title and story name, not generated IDs. If resolution fails, the helper prints the available indexed stories.
