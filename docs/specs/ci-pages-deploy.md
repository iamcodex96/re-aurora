# CI and GitHub Pages deploy: acceptance criteria

Phase 6 item. Workflows live in `.github/workflows/`. They cannot run here, so each criterion is checked by the unit test `tests/ci-workflows.unit.ts` (text checks on the YAML, no YAML parser is installed) and by a local build of the Pages subpath.

## `ci.yml`

- **AC-CI1** Given `ci.yml`, When read, Then it runs on `pull_request` and on `push` to `main` only (no unrestricted `push`).
- **AC-CI2** Then `permissions` is exactly `contents: read` at the top level and no job widens it.
- **AC-CI3** Then it has a `concurrency` group keyed by workflow and ref with `cancel-in-progress: true`.
- **AC-CI4** Then Node comes from the `engines` floor (`22.12`+; `node-version-file` is not usable, there is no `.nvmrc`), npm is cached (`cache: npm`) and install is `npm ci`.
- **AC-CI5** Then it runs `npm run check` and `npm run test:e2e`, after `npx playwright install --with-deps chromium`. `check` does not include e2e (it runs lint, format, typecheck, tokens, architecture, stories, unit/component tests and `check:package`), so nothing is duplicated.
- **AC-CI6** Then on failure it uploads `playwright-report` and `test-results` as artifacts.
- **AC-CI7** Then every `npm run <script>` it uses exists in `package.json`.

## `pages.yml`

- **AC-PG1** Given `pages.yml`, When read, Then it runs on `push` to `main` and on `workflow_dispatch`.
- **AC-PG2** Then top-level `permissions` are `contents: read`, `pages: write` and `id-token: write`.
- **AC-PG3** Then the deploy job uses `environment: github-pages` and a `concurrency` group `pages` with `cancel-in-progress: false`.
- **AC-PG4** Then it builds with `npm run build-storybook` and uploads `storybook-static` with `actions/upload-pages-artifact`, then `actions/configure-pages` and `actions/deploy-pages` are used.
- **AC-PG5** Then every `uses:` is an official `actions/*` action pinned to a major version, and no step contains a literal token or secret.
- **AC-PG6** Given the Storybook output, When served under the prefix `/re-aurora/`, Then `index.html`, `iframe.html`, `index.json` and the assets referenced by them resolve (script `scripts/check-pages-subpath.mjs`, run by `npm run check:pages` after a Storybook build, in both workflows; not part of `npm run check`, which does not build Storybook).

## Manual (not verifiable here)

Pages enabled with source "GitHub Actions"; first run on GitHub; repo permissions.
