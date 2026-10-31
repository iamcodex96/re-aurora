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

`build:lib` generates `.storybook/register-components.mjs` from the component subpath exports in `package.json`. `check:component-outputs` intentionally validates Stencil outputs only; Storybook configuration is validated separately by `check:storybook`.

When applying a project ZIP on macOS, do not merge only visible files in Finder. `.storybook` is a hidden directory and can remain from an older version. Prefer extracting into a temporary directory and synchronizing with `rsync -a`, or run the repair command above after updating the visible project files.

## Components build but do not appear in Storybook

The Storybook dev server starts only after `build:lib` and `check:storybook` succeed. Verify that both component stories are indexed in `/index.json`, and that preview registration imports the generated modules from `dist/components`.


If TypeScript still reports `docs.autodocs` in `.storybook/main.ts`, the local checkout contains a stale hidden config file. Run `npm run repair:storybook-config` before `npm run typecheck`; this command rewrites `main.ts` and `preview.ts` for Storybook 10 + Web Components.
