/**
 * The opt-in autoload hook (spec `docs/specs/phase5-step8-foundations.md`, IC-D3). It lives on a global
 * symbol so that every compiled copy of Aurora shares one hook. Reading it needs no Lucide import: only
 * `autoload.ts` installs it, and `au-icon` never imports that module.
 */
export const ICON_AUTOLOAD_KEY = Symbol.for('@re-code/aurora/icon-autoload@1');

/** Resolves a canonical Lucide slug to an importer whose module default-exports the icon data. */
export interface IconAutoloadHook {
  readonly version: 1;
  resolve(slug: string): (() => Promise<unknown>) | undefined;
}

interface AutoloadGlobal {
  [key: symbol]: IconAutoloadHook | undefined;
}

/** Read the hook at each resolution, so removing it takes effect at once. */
export function getIconAutoloadHook(): IconAutoloadHook | undefined {
  return (globalThis as typeof globalThis & AutoloadGlobal)[ICON_AUTOLOAD_KEY];
}

export function setIconAutoloadHook(hook: IconAutoloadHook): void {
  (globalThis as typeof globalThis & AutoloadGlobal)[ICON_AUTOLOAD_KEY] = hook;
}
