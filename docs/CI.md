# CI and deploy

Two GitHub Actions workflows live in `.github/workflows/`. Criteria and tests: `docs/specs/ci-pages-deploy.md`, `tests/ci-workflows.unit.ts` (part of `npm run check`).

## `ci.yml`: validation

Runs on every `pull_request` and on `push` to `main`. A new push to the same ref cancels the older run. Permissions: `contents: read`.

| Job     | Steps                                                                                                                                                                                     |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check` | `npm ci`, `npm run check`, `npm run build-storybook`, `npm run check:pages`                                                                                                               |
| `e2e`   | `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:e2e`; on failure it uploads `playwright-report/` and `test-results/` as the `playwright-results` artifact (7 days) |

`npm run check` does not run the browser suite, so `e2e` is a separate job and nothing runs twice. Node is `22.12` (the floor of `engines`; there is no `.nvmrc`) and npm is cached by `setup-node`. Chromium only; Firefox and WebKit stay manual (`docs/CROSS_BROWSER.md`).

## `pages.yml`: Storybook on GitHub Pages

Runs on `push` to `main` and on `workflow_dispatch`. Permissions: `contents: read`, `pages: write`, `id-token: write`. Concurrency group `pages`, without cancelling a deploy in progress.

1. `build`: `npm ci`, `actions/configure-pages`, `npm run build-storybook`, `npm run check:pages`, `actions/upload-pages-artifact` (`storybook-static/`).
2. `deploy`: `actions/deploy-pages` in the `github-pages` environment; the URL is `https://iamcodex96.github.io/re-aurora/`.

Storybook's build uses relative asset paths, so it needs no `base` setting. `scripts/check-pages-subpath.mjs` (`npm run check:pages`) copies `storybook-static` under `/re-aurora/` in a temporary directory, serves it, and fails if `index.html`, `iframe.html`, `index.json` or any asset they reference answers an error, if a reference is root-absolute, or if the `Introduction` landing story is missing from `index.json`. Set `PAGES_REPO` to test another repository name.

## Action versions

Only official `actions/*` actions, pinned to a major tag (`checkout@v4`, `setup-node@v4`, `upload-artifact@v4`, `configure-pages@v5`, `upload-pages-artifact@v3`, `deploy-pages@v4`). A major tag receives security and runner fixes without a pull request from us; a SHA pin is stricter but needs a bot to stay current. The test rejects any other action or an unpinned one. Switch to SHAs if the repository adopts Dependabot for `github-actions`.

## What the owner must do (nothing here has run on GitHub)

1. Push the branch (nothing has been pushed yet).
2. In the repository: **Settings > Pages > Build and deployment > Source: GitHub Actions**. Without it `configure-pages` and `deploy-pages` fail.
3. **Settings > Environments > github-pages**: it is created by the first deploy; by default it only allows deployments from `main`. Keep that rule.
4. If the repository is private, Pages needs a plan that supports it. Public Pages sites are public.
5. Check the first runs in the Actions tab. If `check` or `e2e` fail on Ubuntu but pass locally, read the uploaded artifact; the suite has only been run on macOS.
6. Optionally mark `check` and `e2e` as required status checks (Settings > Branches).

Not verified locally: that the workflows run, that the `--with-deps` install works on `ubuntu-latest`, and that the e2e suite passes on Linux. `actionlint` is not installed; the unit test only checks text (triggers, permissions, concurrency, pinned official actions, existing npm scripts).
