import { warnOncePerDocument } from '../../../shared/warn-once';
import { normalizeToastOptions } from '../internal/toast-options';
import { registeredRegion } from '../internal/toast-registry';
import type { ToastHandle, ToastOptions } from '../internal/toast-types';

export type {
  AuToastBeforeDismissDetail,
  ToastAction,
  ToastDismissReason,
  ToastHandle,
  ToastLive,
  ToastOptions,
  ToastRegionPlacement,
  ToastVariant,
} from '../internal/toast-types';

/**
 * The `showToast()` service (spec D.3.2, R2 to R5, R23).
 *
 * It is a thin DOM client. The queue, the timers and the announcements live in the
 * `au-toast-region` element, because this module (in `dist/collection`) and the region (in
 * `dist/components`) are separate module instances and the DOM element is the one object they
 * share. The service buffers its calls until the region is defined and forwards them in call
 * order. It defines no custom element, and it touches `document` only inside a call.
 */

const REGION_TAG = 'au-toast-region';
const COUNTER = Symbol.for('@re-code/aurora/toast-counter');

interface RegionTransport extends HTMLElement {
  enqueue(id: string, options: ToastOptions): Promise<void>;
  dismiss(id: string): Promise<void>;
}

type Operation =
  { kind: 'enqueue'; id: string; options: ToastOptions } | { kind: 'dismiss'; id: string };

interface DocumentState {
  buffer: Operation[];
  flushing: boolean;
  waitingForBody: boolean;
}

const states = new WeakMap<Document, DocumentState>();

const stateOf = (doc: Document): DocumentState => {
  let state = states.get(doc);
  if (!state) {
    state = { buffer: [], flushing: false, waitingForBody: false };
    states.set(doc, state);
  }
  return state;
};

/** A page-wide counter, kept on the global object so duplicate bundles do not repeat ids. */
function nextId(): string {
  const holder = globalThis as unknown as { [COUNTER]?: number };
  holder[COUNTER] = (holder[COUNTER] ?? 0) + 1;
  return `au-toast-${holder[COUNTER]}`;
}

const inertHandle = (id: string): ToastHandle => ({ id, dismiss: () => undefined });

const isTransport = (element: Element | null): element is RegionTransport =>
  typeof (element as Partial<RegionTransport> | null)?.enqueue === 'function';

/** R3: the registered region, else the first one in the document, else a new one in `body`. */
function ensureRegion(doc: Document): HTMLElement | undefined {
  const found = registeredRegion(doc) ?? doc.querySelector<HTMLElement>(REGION_TAG);
  if (found) return found;
  if (!doc.body) return undefined;
  const region = doc.createElement(REGION_TAG);
  doc.body.append(region);
  return region;
}

function reportAsync(error: unknown): void {
  const report = (globalThis as { reportError?: (error: unknown) => void }).reportError;
  if (typeof report === 'function') report(error);
  else
    setTimeout(() => {
      throw error;
    });
}

async function flush(doc: Document): Promise<void> {
  const state = stateOf(doc);
  if (state.flushing) return;
  state.flushing = true;
  try {
    await doc.defaultView?.customElements.whenDefined(REGION_TAG);
    while (state.buffer.length > 0) {
      const region = ensureRegion(doc);
      if (!region) return;
      if (!isTransport(region)) doc.defaultView?.customElements.upgrade(region);
      if (!isTransport(region)) return;
      const operation = state.buffer.shift() as Operation;
      try {
        if (operation.kind === 'enqueue') await region.enqueue(operation.id, operation.options);
        else await region.dismiss(operation.id);
      } catch (error) {
        reportAsync(error);
      }
    }
  } finally {
    state.flushing = false;
  }
}

/** Forwards the buffered calls once a body exists (R3: a call from `<head>` waits for it). */
function schedule(doc: Document): void {
  const state = stateOf(doc);
  if (!doc.body) {
    if (state.waitingForBody) return;
    state.waitingForBody = true;
    doc.addEventListener(
      'DOMContentLoaded',
      () => {
        state.waitingForBody = false;
        ensureRegion(doc);
        schedule(doc);
      },
      { once: true },
    );
    return;
  }
  ensureRegion(doc);
  void flush(doc);
}

/**
 * Shows a toast and returns its handle synchronously. It never throws: invalid options log one
 * warning and give an inert handle, and a missing `document` (server rendering) gives an inert
 * handle without a warning.
 */
export function showToast(options: ToastOptions): ToastHandle {
  const key = (options as Partial<ToastOptions> | undefined)?.key;
  const id = typeof key === 'string' && key !== '' ? key : nextId();
  if (typeof document === 'undefined') return inertHandle(id);

  const normalized = normalizeToastOptions(options);
  if (!normalized.valid) {
    for (const warning of normalized.warnings) console.warn(warning);
    return inertHandle(id);
  }

  const doc = document;
  const state = stateOf(doc);
  if (!doc.defaultView?.customElements.get(REGION_TAG)) {
    warnOncePerDocument(
      doc,
      'au-toast-region:not-defined',
      `[showToast] The ${REGION_TAG} element is not defined yet. Import '@re-code/aurora/feedback/au-toast-region' so toasts can show. They are kept until it is defined.`,
    );
  }

  const operation: Operation = { kind: 'enqueue', id, options };
  state.buffer.push(operation);
  schedule(doc);

  let dismissed = false;
  return {
    id,
    dismiss: () => {
      if (dismissed) return;
      dismissed = true;
      const index = state.buffer.indexOf(operation);
      if (index >= 0) {
        state.buffer.splice(index, 1);
        return;
      }
      state.buffer.push({ kind: 'dismiss', id });
      schedule(doc);
    },
  };
}
