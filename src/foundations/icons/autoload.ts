import { lucideDynamicIconImports } from '@lucide/icons/dynamic';
import { getIconAutoloadHook, setIconAutoloadHook } from './icon-autoload-hook.js';

const importers: Readonly<Record<string, (() => Promise<unknown>) | undefined>> =
  lucideDynamicIconImports;

/**
 * Opt in to loading any Lucide icon by name. It installs Lucide's dynamic import map into the shared
 * global hook that `au-icon` reads. It has a real cost (the import map is about 41 KB gzip and a
 * consumer build emits about 2000 chunks), so nothing calls it at import: only an application that wants
 * names from data (a CMS, for example) pays. Idempotent, and shared by every Aurora copy.
 */
export function enableIconAutoload(): void {
  if (getIconAutoloadHook()) return;
  setIconAutoloadHook({
    version: 1,
    resolve: (slug) =>
      Object.prototype.hasOwnProperty.call(importers, slug) ? importers[slug] : undefined,
  });
}

/** Whether any copy of Aurora has installed the autoload hook. */
export function isIconAutoloadEnabled(): boolean {
  return getIconAutoloadHook() !== undefined;
}
