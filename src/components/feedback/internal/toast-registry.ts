/**
 * The per-document registry of the active region (R3). It lives on the document under a global
 * symbol, so duplicate bundles of Aurora (the service in `dist/collection`, the region in
 * `dist/components`) and a region that moved into a dialog inside a shadow root all agree.
 */
export const TOAST_REGION_REGISTRY = Symbol.for('@re-code/aurora/toast-region');

type Registered = { [TOAST_REGION_REGISTRY]?: HTMLElement };

/** The registered region, if it is still connected. */
export function registeredRegion(doc: Document): HTMLElement | undefined {
  const region = (doc as unknown as Registered)[TOAST_REGION_REGISTRY];
  return region?.isConnected ? region : undefined;
}

/** Registers `host` unless another connected region is registered. Returns whether it is the registered one. */
export function registerRegion(doc: Document, host: HTMLElement): boolean {
  const existing = registeredRegion(doc);
  if (existing && existing !== host) return false;
  (doc as unknown as Registered)[TOAST_REGION_REGISTRY] = host;
  return true;
}

export function unregisterRegion(doc: Document, host: HTMLElement): void {
  if ((doc as unknown as Registered)[TOAST_REGION_REGISTRY] === host) {
    Reflect.deleteProperty(doc, TOAST_REGION_REGISTRY);
  }
}
