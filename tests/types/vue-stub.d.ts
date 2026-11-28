// A local stand-in for the `vue` module, which is not a dependency. It is an ambient declaration (this
// file has no import or export) that `@re-code/aurora/vue` augments, as it does Vue's own interface.
declare module 'vue' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Vue's own interface starts empty and is augmented.
  interface GlobalComponents {}
}
