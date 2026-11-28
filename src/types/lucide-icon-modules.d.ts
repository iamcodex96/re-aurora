// Internal only (spec `docs/specs/phase5-step8-foundations.md`, IC-D2). Lucide's per-icon subpath
// `@lucide/icons/icons/<slug>` ships only `.mjs`, so it has no types. This declaration types the core
// icon importers. It is not part of the public types, and consumers use the typed root entry.
declare module '@lucide/icons/icons/*' {
  const icon: import('@lucide/icons').LucideIconData;
  export default icon;
}
