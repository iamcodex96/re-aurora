# Release policy

Status: draft for the owner's approval. Nothing here has been published.

## Licence (owner decision pending)

The repository has **no licence file and `package.json` has no `license` field**. The copyright holder and
the licence are the owner's decision and are not guessed here. Before the first publish:

1. The owner chooses the licence (for example MIT or Apache-2.0) and the name of the copyright holder.
2. Add `LICENSE` at the repository root, `"license": "<SPDX id>"` to `package.json`, and a Licence section
   to `README.md`. `files` in `package.json` does not list `LICENSE`, but npm always packs it.
3. Third-party notices: the Lucide icons are ISC licensed (the package depends on `@lucide/icons`); the MDI
   map under `./icons/mdi` lists names only. Re-check this when the icon packaging changes.

Until then the package must not be published: without a licence, consumers have no right to use it.

## Repository metadata

`package.json` carries `repository`, `bugs` and `homepage`, taken from the `origin` remote
(`https://github.com/iamcodex96/re-aurora`). The package scope is `@re-code`; if the repository moves to an
organisation of that name, update the three fields in the same commit.

## Versioning

Semantic Versioning, with pre-releases first:

- `0.1.0-beta.N` on the npm dist-tag `beta` until the public API is approved. During `0.x` a minor bump may
  contain breaking changes; they are listed under **Changed** or **Removed** in `CHANGELOG.md`.
- `1.0.0` once the component APIs, tokens, `exports` map and the accessibility reviews of Phase 6 are done.
  From then on: breaking change = major, new component or option = minor, fix = patch.
- What counts as public API: the custom element tags, props, events, slots and `part`s; the CSS custom
  properties documented in `docs/THEMING.md`; the `exports` subpaths; the `./tokens` values and names.
- The version in `package.json` is the single source. The `peerDependencies` ranges (`@re-code/flux`,
  `rxjs`) are optional and change only with a minor bump or higher.

## Release checklist

1. Branch from an up-to-date `main`; move the `Unreleased` entries of `CHANGELOG.md` under the new version
   and date.
2. Set the version in `package.json` and `package-lock.json` (`npm version <v> --no-git-tag-version`).
3. `npm run check` must exit 0. It includes `check:package`, which builds the library, checks the packed
   file list, the Custom Elements Manifest, the consumer bundles and the tarball consumer.
4. `npm pack` and look at the file list once by hand.
5. Run the manual and cross-browser items of Phase 6 that apply to the release (`docs/ROADMAP.md`,
   `docs/CROSS_BROWSER.md`, `docs/SCREEN_READER_GUIDE.md`) and record the result.
6. Commit, tag `v<version>`, push the tag. Only the owner publishes:
   `npm publish --tag beta --access public` for a beta, `npm publish` for a stable release. Use
   `--provenance` from CI when a publishing workflow exists.
7. Verify from a clean directory: `npm view @re-code/aurora dist-tags`, then install and import it.

## Deprecation

A removal is announced in the changelog one minor version before it happens (after `1.0.0`) and a warning
is logged once per document (`warnOncePerDocument`) when the removed API is still used.
