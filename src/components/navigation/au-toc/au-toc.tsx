import { Component, Element, Host, Method, Prop, State, Watch, h } from '@stencil/core';
import { observeMutations, observeVisibility, type Unobserve } from '../../../shared/observers';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { revealInScrollContainer } from '../internal/reveal';
import {
  TOC_DEFAULT_LABEL,
  TOC_DEFAULT_ROOT_MARGIN,
  TOC_DEFAULT_SELECTOR,
} from './au-toc.constants';
import {
  activationLine,
  activeHeadingIndex,
  buildTocTree,
  headingLevel,
  tocLabel,
  type TocEntry,
  type TocNode,
} from './internal/toc-model';

/** How long a click keeps the tracking suspended where `scrollend` does not exist (TC8). */
const LOCK_FALLBACK_MS = 1000;
/** A backstop where `scrollend` exists, so a click that does not scroll cannot suspend tracking. */
const LOCK_BACKSTOP_MS = 3000;
/** Attributes of the container's subtree that change what is listed (TC4). */
const OBSERVED_ATTRIBUTES = ['id', 'data-toc-label', 'data-toc-ignore', 'aria-level'];

interface Discovery {
  container: ParentNode | null;
  headings: HTMLElement[];
  entries: TocEntry[];
}

@Component({
  tag: 'au-toc',
  styleUrl: 'au-toc.scss',
  shadow: true,
})
export class AuToc {
  @Element() host!: HTMLElement;

  /**
   * Id of the element that holds the headings, looked up in the host's root node. Without it: the
   * first `main`, else the whole root node. Reflected as `for`.
   */
  @Prop({ attribute: 'for', reflect: true }) htmlFor?: string;

  /** CSS selector of the headings to list. Reflected. */
  @Prop({ reflect: true }) selector: string = TOC_DEFAULT_SELECTOR;

  /**
   * `IntersectionObserver` margin. Its bottom value (px, or % of the viewport height) is the
   * activation line. Reflected.
   */
  @Prop({ attribute: 'root-margin', reflect: true }) rootMargin: string = TOC_DEFAULT_ROOT_MARGIN;

  /**
   * Accessible name of the `<nav>` landmark. A blank value falls back to `On this page`. Use this,
   * not a host `aria-label`, which is not forwarded. Not reflected.
   */
  @Prop() label?: string;

  /** Re-reads the headings on demand, for example after a route change replaced the container. */
  @Method()
  async refresh(): Promise<void> {
    this.discover(true);
  }

  @State() private tree: TocNode[] = [];
  @State() private currentId: string | null = null;

  private loaded = false;
  private headings: HTMLElement[] = [];
  private entries: TocEntry[] = [];
  private signature = '';
  /** Stops the visibility observation of the current discovery. */
  private stopVisibility: Unobserve | undefined;
  /** True while a visibility observation exists, so the active heading is tracked (TC7). */
  private tracking = false;
  /** The margin the observer was really built with (the default after an invalid value). */
  private usedMargin = TOC_DEFAULT_ROOT_MARGIN;
  private stopMutations: Unobserve | undefined;
  private observedContainer: ParentNode | null = null;
  /** Identifies the pending re-discovery frame, so teardown can cancel it. */
  private discoverToken: object | null = null;
  private locked = false;
  private lockTimer: ReturnType<typeof setTimeout> | undefined;
  private scrollEndView: Window | undefined;
  private scrollEndSupported = false;
  /** True when the current link changed and has to be brought into view after the render. */
  private revealPending = false;

  componentDidLoad(): void {
    this.loaded = true;
    this.start();
  }

  connectedCallback(): void {
    // A reconnected host starts again; the first start is componentDidLoad (client only, TC12).
    if (this.loaded) this.start();
  }

  disconnectedCallback(): void {
    this.stop();
  }

  componentDidRender(): void {
    if (!this.revealPending) return;
    this.revealPending = false;
    const link = this.host.shadowRoot?.querySelector('a[aria-current]');
    if (link) revealInScrollContainer(link);
  }

  @Watch('htmlFor')
  @Watch('selector')
  protected handleSourceChange(): void {
    if (this.loaded) this.discover(true);
  }

  @Watch('rootMargin')
  protected handleMarginChange(): void {
    // Every discovery builds its own observation, with the new margin.
    if (this.loaded) this.discover(true);
  }

  private start(): void {
    this.stop();
    this.listenForScrollEnd();
    this.discover(false);
  }

  private stop(): void {
    this.stopVisibility?.();
    this.stopVisibility = undefined;
    this.tracking = false;
    this.stopMutations?.();
    this.stopMutations = undefined;
    this.observedContainer = null;
    this.scrollEndView?.removeEventListener('scrollend', this.handleScrollEnd);
    this.scrollEndView = undefined;
    this.discoverToken = null;
    this.releaseLockState();
  }

  /**
   * The visibility observation is a trigger only: it recomputes from fresh geometry (TC6). Each
   * discovery replaces the previous observation with one new `observeVisibility` call. An invalid
   * margin throws from it (OB-D5), so the default is used and the problem is warned once.
   */
  private observeHeadings(headings: HTMLElement[]): void {
    this.stopVisibility?.();
    this.stopVisibility = undefined;
    this.tracking = typeof IntersectionObserver !== 'undefined';
    const observe = (rootMargin: string): Unobserve =>
      observeVisibility(headings, () => this.recompute(), {
        root: null,
        rootMargin,
        threshold: [0, 1],
      });
    const requested = this.rootMargin?.trim() || TOC_DEFAULT_ROOT_MARGIN;
    try {
      this.stopVisibility = observe(requested);
      this.usedMargin = requested;
    } catch {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-toc:root-margin',
        `au-toc: root-margin "${requested}" is invalid, so the default margin is used.`,
      );
      this.usedMargin = TOC_DEFAULT_ROOT_MARGIN;
      this.stopVisibility = observe(TOC_DEFAULT_ROOT_MARGIN);
    }
  }

  private listenForScrollEnd(): void {
    const view = this.host.ownerDocument.defaultView;
    this.scrollEndSupported = view !== null && 'onscrollend' in view;
    if (!view || !this.scrollEndSupported) return;
    view.addEventListener('scrollend', this.handleScrollEnd, { passive: true });
    this.scrollEndView = view;
  }

  private readonly handleScrollEnd = (): void => {
    if (this.locked) this.releaseLock();
    else this.recompute();
  };

  /** Resolves the container and reads the headings (TC3). */
  private resolve(): Discovery {
    const doc = this.host.ownerDocument;
    const root = this.host.getRootNode() as Document | ShadowRoot;
    const forId = this.htmlFor?.trim();
    let container: ParentNode | null;
    if (forId) {
      container = this.findById(root, forId);
      if (!container) {
        warnOncePerDocument(
          doc,
          'au-toc:missing-container',
          `au-toc: for="${forId}" matches no element, so no heading is listed.`,
        );
        return { container: null, headings: [], entries: [] };
      }
    } else {
      container = root.querySelector('main') ?? root;
    }
    if (root.nodeType === 11 && 'host' in root) {
      warnOncePerDocument(
        doc,
        'au-toc:shadow-container',
        'au-toc: the container is inside a shadow root, where native fragment links do not reach. The list renders, but its links may not navigate.',
      );
    }

    const selector = this.selector?.trim() || TOC_DEFAULT_SELECTOR;
    let found: Element[];
    try {
      found = Array.from(container.querySelectorAll(selector));
    } catch {
      warnOncePerDocument(
        doc,
        'au-toc:invalid-selector',
        `au-toc: selector "${selector}" is not a valid CSS selector, so no heading is listed.`,
      );
      return { container, headings: [], entries: [] };
    }

    const headings: HTMLElement[] = [];
    const entries: TocEntry[] = [];
    for (const element of found) {
      if (this.host.contains(element) || element.closest('[data-toc-ignore]')) continue;
      const id = element.getAttribute('id') ?? '';
      if (id.trim() === '') {
        warnOncePerDocument(
          doc,
          'au-toc:missing-id',
          `au-toc: a heading matched by "${selector}" has no id and is not listed. Give it an id; au-toc never generates ids.`,
        );
        continue;
      }
      const label = tocLabel(element.textContent, element.getAttribute('data-toc-label'));
      if (label === null) continue;
      headings.push(element as HTMLElement);
      entries.push({
        id,
        level: headingLevel(
          element.tagName,
          element.getAttribute('role'),
          element.getAttribute('aria-level'),
        ),
        label,
      });
    }
    return { container, headings, entries };
  }

  private findById(root: Document | ShadowRoot, id: string): Element | null {
    if (typeof root.getElementById === 'function') return root.getElementById(id);
    return root.querySelector(`[id="${id.replace(/["\\]/g, '\\$&')}"]`);
  }

  /** Reads the headings, updates the list, and re-attaches both observers. */
  private discover(recompute: boolean): void {
    const { container, headings, entries } = this.resolve();
    this.headings = headings;
    this.entries = entries;
    const signature = JSON.stringify(entries);
    if (signature !== this.signature) {
      this.signature = signature;
      this.tree = buildTocTree(entries);
    }
    this.observeContainer(container);
    this.observeHeadings(headings);
    // The first discovery waits for the observer's own initial callback; later ones recompute.
    if (recompute) this.recompute();
  }

  /** Watches the container for changes that alter the list, at most one re-discovery per frame (TC4). */
  private observeContainer(container: ParentNode | null): void {
    if (container === this.observedContainer && this.stopMutations) return;
    this.stopMutations?.();
    this.stopMutations = undefined;
    this.observedContainer = container;
    if (!container) return;
    this.stopMutations = observeMutations(container, () => this.scheduleDiscover(), {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: OBSERVED_ATTRIBUTES,
    });
  }

  private scheduleDiscover(): void {
    if (this.discoverToken) return;
    const token = {};
    this.discoverToken = token;
    this.afterFrame(() => {
      if (this.discoverToken !== token) return;
      this.discoverToken = null;
      if (this.host.isConnected) this.discover(true);
    });
  }

  private afterFrame(callback: () => void): void {
    const view = this.host.ownerDocument.defaultView;
    if (view && typeof view.requestAnimationFrame === 'function') {
      view.requestAnimationFrame(() => callback());
    } else {
      setTimeout(callback, 16);
    }
  }

  /** Applies the pure rule (TC6) to the headings' fresh geometry. */
  private recompute(): void {
    if (this.locked || !this.tracking) return;
    const doc = this.host.ownerDocument;
    const view = doc.defaultView;
    if (!view) return;
    if (this.headings.length === 0) {
      this.setCurrent(null);
      return;
    }
    const viewportHeight = view.innerHeight;
    const line =
      activationLine(this.usedMargin, 0, viewportHeight) ??
      (activationLine(TOC_DEFAULT_ROOT_MARGIN, 0, viewportHeight) as number);
    const scroller = doc.scrollingElement ?? doc.documentElement;
    const atEnd =
      scroller.scrollHeight > scroller.clientHeight &&
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    const index = activeHeadingIndex({
      tops: this.headings.map((heading) => heading.getBoundingClientRect().top),
      line,
      atEnd,
      viewportBottom: viewportHeight,
    });
    this.setCurrent(index === -1 ? null : (this.entries[index]?.id ?? null));
  }

  private setCurrent(id: string | null): void {
    if (this.currentId === id) return;
    this.currentId = id;
    this.revealPending = id !== null;
  }

  /**
   * After a click that was not canceled, the clicked entry is current at once and tracking is
   * suspended until the scroll ends, so the current link does not flicker through the headings it
   * passes (TC8). The check runs in a queued task: a router or a listener further up may cancel the
   * click after this handler ran.
   */
  private handleLinkClick(event: MouseEvent, id: string): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    setTimeout(() => {
      if (event.defaultPrevented || !this.host.isConnected) return;
      this.setCurrent(id);
      this.lock();
    }, 0);
  }

  private lock(): void {
    this.releaseLockState();
    this.locked = true;
    this.lockTimer = setTimeout(
      () => this.releaseLock(),
      this.scrollEndSupported ? LOCK_BACKSTOP_MS : LOCK_FALLBACK_MS,
    );
  }

  private releaseLockState(): void {
    this.locked = false;
    if (this.lockTimer !== undefined) clearTimeout(this.lockTimer);
    this.lockTimer = undefined;
  }

  private releaseLock(): void {
    this.releaseLockState();
    this.recompute();
  }

  private renderList(nodes: TocNode[], nested: boolean) {
    return (
      <ol part="list" class={{ toc__list: true, 'toc__list--nested': nested }}>
        {nodes.map((node) => {
          const current = node.id === this.currentId;
          return (
            <li part="item" class="toc__item">
              <a
                part={current ? 'link link-current' : 'link'}
                class="toc__link"
                href={`#${encodeURIComponent(node.id)}`}
                aria-current={current ? 'location' : undefined}
                onClick={(event: MouseEvent) => this.handleLinkClick(event, node.id)}
              >
                {node.label}
              </a>
              {node.children.length > 0 ? this.renderList(node.children, true) : null}
            </li>
          );
        })}
      </ol>
    );
  }

  render() {
    const label = this.label?.trim() || TOC_DEFAULT_LABEL;
    const empty = this.tree.length === 0;
    return (
      <Host empty={empty}>
        {empty ? null : (
          <nav part="nav" class="toc" aria-label={label}>
            <slot name="heading" />
            {this.renderList(this.tree, false)}
          </nav>
        )}
      </Host>
    );
  }
}
