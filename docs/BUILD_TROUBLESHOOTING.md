# Build troubleshooting

## Stencil reports `transpile finished in less than 1 ms` and emits no custom elements

Check the root `tsconfig.json`. It is consumed by Stencil and must not set `compilerOptions.noEmit: true`.
Stencil's compiler needs to transpile the `.tsx` component sources before generating `dist-custom-elements`.
Keep no-emit behavior on the TypeScript CLI instead:

```bash
tsc --noEmit -p tsconfig.json
```

The `typecheck` script already passes `--noEmit` to each TypeScript invocation, so removing `noEmit` from the root config does not cause typecheck to emit build files.

Run:

```bash
npm run clean:stencil
npm run check:architecture
npm run typecheck
npm run build:lib
```

A successful library build must produce one JavaScript custom-element module and one declaration file for each component subpath. The package output checker validates the generated files rather than assuming that the compiler succeeded merely because it exited with code zero.

## Storybook config repair

The `typecheck`, `storybook:serve`, and `build-storybook` scripts regenerate the hidden `.storybook` configuration automatically. There is no longer a manual `npm run repair:storybook-config` prerequisite for those workflows. The repair command remains available for local recovery.
