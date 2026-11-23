import {
  Component,
  Element,
  Event,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import {
  TABS_ACTIVATIONS,
  TABS_ORIENTATIONS,
  isTabsActivation,
  isTabsOrientation,
  type TabsActivation,
  type TabsOrientation,
} from './au-tabs.constants';
import type { AuTabChangeDetail } from './au-tabs.types';
import { indicatorGeometry } from './internal/indicator-geometry';
import { createControlId, omitUndefinedAttributes } from '../../../shared/form-control';
import { ITEM_UPDATE_EVENT, initialTabStop, rovingTargetIndex } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';

const TAB_TAG = 'au-tab';
const PANEL_TAG = 'au-tab-panel';

/** The part of an `au-tab` the parent reads and writes. */
type TabItem = HTMLElement & { value?: string; disabled: boolean; selected: boolean };
/** The part of an `au-tab-panel` the parent reads and writes. */
type PanelItem = HTMLElement & { value?: string; active: boolean; noTabStop: boolean };

@Component({
  tag: 'au-tabs',
  styleUrl: 'au-tabs.scss',
  shadow: true,
})
export class AuTabs {
  @Element() host!: HTMLElement;

  /**
   * Value of the selected tab. Resolved on every sync: the first tab with this value (even a
   * disabled one), else the first enabled tab. A non-blank value that matches no tab is kept. When
   * blank, the component writes the resolved tab's value. Updated when the user selects a tab.
   */
  @Prop({ mutable: true, reflect: true }) selected?: string;

  /** Changes the arrow keys, the layout and `aria-orientation`. Unsupported values fall back to `horizontal`. */
  @Prop({ reflect: true }) orientation: TabsOrientation = TABS_ORIENTATIONS.horizontal;

  /** `manual`: arrows move focus, Enter or Space selects. `automatic`: focus selects. Unsupported values fall back to `manual`. */
  @Prop({ reflect: true }) activation: TabsActivation = TABS_ACTIVATIONS.manual;

  /** Accessible name of the tab list. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  /**
   * Dispatched when the user changes the selection (click, Enter or Space in manual mode, arrows,
   * Home or End in automatic mode). Programmatic changes dispatch nothing. Not cancelable.
   */
  @Event({ eventName: 'au-tab-change', bubbles: true, composed: true, cancelable: false })
  auTabChange!: EventEmitter<AuTabChangeDetail>;

  /** Whether `[part=nav]` has no effective tab to point the indicator at. */
  @State() private noIndicator = true;
  /** Enabled after the first non-zero measurement, so the indicator never slides in from zero. */
  @State() private animated = false;

  private navElement: HTMLElement | undefined;
  private tabSlot: HTMLSlotElement | undefined;
  private panelSlot: HTMLSlotElement | undefined;
  private tabs: TabItem[] = [];
  private panels: PanelItem[] = [];
  /** Trimmed value of every tab, in the same order as `tabs`. */
  private values: string[] = [];
  /** Tabs the keyboard and the pointer skip: disabled, blank or duplicate. */
  private skipped: boolean[] = [];
  private effectiveIndex = -1;
  private tabStopIndex = -1;
  /** The `selected` value the parent last wrote to each tab, to tell a consumer write from a sync. */
  private readonly knownSelected = new WeakMap<TabItem, boolean>();
  /** True while the parent writes item state; `au-item-update` is ignored meanwhile. */
  private syncing = false;
  /** True while the parent writes its own `selected`; the watcher skips its re-sync meanwhile. */
  private writingSelected = false;
  private loaded = false;
  private measuredOnce = false;
  private resizeObserver: ResizeObserver | undefined;

  connectedCallback(): void {
    // A reconnected host re-reads its items and re-observes them.
    if (this.loaded) this.discoverItems();
  }

  disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
  }

  componentDidLoad(): void {
    this.discoverItems();
  }

  componentDidRender(): void {
    // Orientation and layout changes move the tab without a size change.
    if (this.loaded) this.measure();
  }

  /** Focuses the tab stop (the selected tab, else the first enabled one). */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.tabs[this.tabStopIndex]?.focus(options);
  }

  @Watch('selected')
  protected handleSelectedChange(): void {
    if (!this.writingSelected) this.refresh();
  }

  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(event: Event): void {
    if (this.syncing) return;
    const target = event.target as HTMLElement;
    const index = this.tabs.indexOf(target as TabItem);
    if (index !== -1) {
      const tab = this.tabs[index] as TabItem;
      // A changed `selected` is a consumer write: `true` selects through the parent, `false` is
      // reverted by the sync. A changed `value` or `disabled` only needs the sync.
      if (tab.selected && !(this.knownSelected.get(tab) ?? false) && !this.skipped[index]) {
        this.setSelected(this.values[index] as string);
      }
      this.refresh();
    } else if (this.panels.includes(target as PanelItem)) {
      this.refresh();
    }
  }

  @Listen('keydown')
  protected handleKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = this.tabs.indexOf(event.target as TabItem);
    if (index === -1 || this.skipped[index]) return;

    if (event.key === 'Enter' || event.key === ' ') {
      // Space must not scroll the page. Selecting the selected tab does nothing.
      event.preventDefault();
      this.selectByUser(index);
      return;
    }

    const target = rovingTargetIndex({
      key: event.key,
      current: index,
      count: this.tabs.length,
      orientation: this.safeOrientation,
      rtl: getComputedStyle(this.host).direction === 'rtl',
      loop: true,
      homeEnd: true,
      isSkipped: (candidate) => this.skipped[candidate] === true,
    });
    if (target === null) return;
    event.preventDefault();
    if (target === index) return;
    this.tabs[target]?.focus();
    if (this.safeActivation === TABS_ACTIVATIONS.automatic) this.selectByUser(target);
  }

  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    const item = (event.target as Element).closest?.(TAB_TAG) as TabItem | null | undefined;
    const index = item ? this.tabs.indexOf(item) : -1;
    if (!item || index === -1 || this.skipped[index]) return;
    item.focus();
    this.selectByUser(index);
  }

  private handleSlotChange = (): void => {
    this.discoverItems();
  };

  private get safeOrientation(): TabsOrientation {
    return isTabsOrientation(this.orientation) ? this.orientation : TABS_ORIENTATIONS.horizontal;
  }

  private get safeActivation(): TabsActivation {
    return isTabsActivation(this.activation) ? this.activation : TABS_ACTIVATIONS.manual;
  }

  /** Reads the assigned tabs and panels, and warns about items in the wrong slot. */
  private discoverItems(): void {
    const tabNodes = this.tabSlot?.assignedElements({ flatten: true }) ?? [];
    const panelNodes = this.panelSlot?.assignedElements({ flatten: true }) ?? [];
    this.tabs = tabNodes.filter((element) => element.localName === TAB_TAG) as TabItem[];
    this.panels = panelNodes.filter((element) => element.localName === PANEL_TAG) as PanelItem[];

    // The tab slot is checked first, so the one warning names the first misplaced item found.
    for (const element of tabNodes) {
      if (element.localName === PANEL_TAG) this.warnWrongSlot(element, 'tab');
    }
    for (const element of panelNodes) {
      if (element.localName === TAB_TAG) this.warnWrongSlot(element, 'default');
    }

    this.loaded = true;
    this.observeGeometry();
    this.refresh();
  }

  /** Writes every owned attribute from the current facts, then measures the indicator. */
  private refresh(): void {
    this.resolve();
    this.syncItems();
    this.measure();
  }

  /** Resolves values, skipped tabs, the effective selection and the tab stop. */
  private resolve(): void {
    const { tabs } = this;
    const seen = new Set<string>();
    this.values = tabs.map((tab) => (tab.value ?? '').trim());
    this.skipped = tabs.map((tab, index) => {
      const value = this.values[index] as string;
      if (value === '') {
        this.warn('blank-value', `<${TAB_TAG} value="">`, 'has a blank value and is skipped');
        return true;
      }
      if (seen.has(value)) {
        this.warn(
          'duplicate-value',
          `<${TAB_TAG} value="${value}">`,
          'repeats an earlier tab value and is skipped',
        );
        return true;
      }
      seen.add(value);
      return tab.disabled === true;
    });

    const requested = (this.selected ?? '').trim();
    let effective = -1;
    if (requested !== '') {
      // The first tab with the requested value wins, even a disabled one.
      effective = this.values.findIndex(
        (value, index) => value === requested && this.isFirst(index),
      );
    }
    if (effective === -1) effective = this.skipped.findIndex((skipped) => !skipped);
    this.effectiveIndex = effective;

    if (requested === '' && effective !== -1) this.setSelected(this.values[effective] as string);

    this.tabStopIndex = initialTabStop({
      count: tabs.length,
      selected: effective,
      isSkipped: (index) => this.skipped[index] === true,
    });
  }

  /** True when no earlier tab has the same non-blank value. */
  private isFirst(index: number): boolean {
    const value = this.values[index];
    return value !== '' && this.values.indexOf(value as string) === index;
  }

  private syncItems(): void {
    const { tabs, panels, values } = this;
    const firstPanel = new Map<string, PanelItem>();
    for (const panel of panels) {
      const value = (panel.value ?? '').trim();
      if (value !== '' && !firstPanel.has(value)) firstPanel.set(value, panel);
    }

    // Tabs that take part in pairing are the first of their value, blank values excluded.
    const paired = tabs.map((_tab, index) =>
      this.isFirst(index) ? firstPanel.get(values[index] as string) : undefined,
    );
    const pairedPanels = new Set(paired.filter((panel): panel is PanelItem => panel !== undefined));
    const activePanel = this.effectiveIndex === -1 ? undefined : paired[this.effectiveIndex];

    this.syncing = true;
    try {
      for (const element of [...tabs, ...panels]) {
        if (!element.id)
          element.id = createControlId(element.localName === TAB_TAG ? 'tab' : 'tab-panel');
      }

      tabs.forEach((tab, index) => {
        const selected = index === this.effectiveIndex;
        this.knownSelected.set(tab, selected);
        if (tab.selected !== selected) tab.selected = selected;
        const skipped = this.skipped[index] === true;
        setAttribute(tab, 'aria-disabled', skipped ? 'true' : null);
        setAttribute(tab, 'tabindex', skipped ? null : index === this.tabStopIndex ? '0' : '-1');
        setAttribute(tab, 'aria-controls', paired[index]?.id ?? null);
        if (this.isFirst(index) && !paired[index]) {
          this.warn('missing-panel', `<${TAB_TAG} value="${values[index]}">`, 'has no panel');
        }
      });

      panels.forEach((panel) => {
        const active = panel === activePanel;
        if (panel.active !== active) panel.active = active;
        const tabIndex = paired.indexOf(panel);
        setAttribute(
          panel,
          'aria-labelledby',
          tabIndex === -1 ? null : (tabs[tabIndex]?.id ?? null),
        );
        setAttribute(panel, 'tabindex', active && !panel.noTabStop ? '0' : null);
        if (!pairedPanels.has(panel)) {
          this.warn(
            'orphan-panel',
            `<${PANEL_TAG} value="${panel.value ?? ''}">`,
            'has no tab, or repeats a panel value, and stays hidden',
          );
        }
      });
    } finally {
      this.syncing = false;
    }
  }

  /** Writes the four `--aurora-tabs-active-*` outputs on `[part=nav]` from the effective tab. */
  private measure(): void {
    const nav = this.navElement;
    if (!nav) return;
    const tab = this.tabs[this.effectiveIndex];
    this.noIndicator = !tab;
    const geometry = tab
      ? indicatorGeometry({
          container: nav.getBoundingClientRect(),
          scroll: { left: nav.scrollLeft, top: nav.scrollTop },
          rtl: getComputedStyle(this.host).direction === 'rtl',
          tab: tab.getBoundingClientRect(),
        })
      : { inlineStart: 0, blockStart: 0, inlineSize: 0, blockSize: 0 };

    nav.style.setProperty('--aurora-tabs-active-inline-start', `${geometry.inlineStart}px`);
    nav.style.setProperty('--aurora-tabs-active-block-start', `${geometry.blockStart}px`);
    nav.style.setProperty('--aurora-tabs-active-inline-size', `${geometry.inlineSize}px`);
    nav.style.setProperty('--aurora-tabs-active-block-size', `${geometry.blockSize}px`);

    // Transitions start two frames after the first measurement that has a size, so the indicator
    // is already in place (also for a nested set that was hidden) and never slides in from zero.
    if (!this.measuredOnce && geometry.inlineSize > 0 && geometry.blockSize > 0) {
      this.measuredOnce = true;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          this.animated = true;
        }),
      );
    }
  }

  private observeGeometry(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    if (typeof ResizeObserver === 'undefined' || !this.navElement) return;
    const observer = new ResizeObserver(() => this.measure());
    observer.observe(this.navElement);
    for (const tab of this.tabs) observer.observe(tab);
    this.resizeObserver = observer;
  }

  /** Writes `selected` without re-triggering the sync that is already running. */
  private setSelected(value: string): void {
    this.writingSelected = true;
    try {
      this.selected = value;
    } finally {
      this.writingSelected = false;
    }
  }

  /** Selects a tab for the user: sets the selection, syncs, then dispatches `au-tab-change`. */
  private selectByUser(index: number): void {
    if (!this.tabs[index] || this.skipped[index] || index === this.effectiveIndex) return;
    const previousValue =
      this.effectiveIndex === -1 ? null : (this.values[this.effectiveIndex] as string);
    const value = this.values[index] as string;
    this.setSelected(value);
    // Properties and the indicator are current before listeners run.
    this.refresh();
    this.auTabChange.emit({ value, previousValue });
  }

  private warn(key: string, subject: string, message: string): void {
    warnOncePerDocument(
      this.host.ownerDocument,
      `au-tabs:${key}`,
      `au-tabs: ${subject} ${message}.`,
    );
  }

  private warnWrongSlot(element: Element, slot: 'tab' | 'default'): void {
    const tag = element.localName;
    const value = element.getAttribute('value') ?? '';
    const where = slot === 'tab' ? 'the "tab" slot' : 'the default slot';
    this.warn('wrong-slot', `<${tag} value="${value}">`, `is in ${where} and is ignored`);
  }

  render() {
    const vertical = this.safeOrientation === TABS_ORIENTATIONS.vertical;
    const manual = this.safeActivation === TABS_ACTIVATIONS.manual;
    const tablistAttributes = omitUndefinedAttributes({
      'aria-label': this.ariaLabel?.trim() || undefined,
      'aria-orientation': vertical ? 'vertical' : undefined,
    });

    return (
      <Host>
        <div
          part="base"
          class={{
            tabs: true,
            'tabs--horizontal': !vertical,
            'tabs--vertical': vertical,
            'tabs--manual': manual,
            'tabs--automatic': !manual,
          }}
        >
          <div
            part="nav"
            class={{
              tabs__nav: true,
              'tabs__nav--animated': this.animated,
              'tabs--no-indicator': this.noIndicator,
            }}
            ref={(element) => {
              this.navElement = element;
            }}
          >
            <div part="tablist" class="tabs__tablist" role="tablist" {...tablistAttributes}>
              <slot
                name="tab"
                ref={(element) => {
                  this.tabSlot = element;
                }}
                onSlotchange={this.handleSlotChange}
              ></slot>
            </div>
            <slot name="indicator">
              <span part="indicator" class="tabs__indicator" aria-hidden="true"></span>
            </slot>
          </div>
          <div part="panels" class="tabs__panels">
            <slot
              ref={(element) => {
                this.panelSlot = element;
              }}
              onSlotchange={this.handleSlotChange}
            ></slot>
          </div>
        </div>
      </Host>
    );
  }
}

/** Sets an attribute, or removes it when `value` is null, touching the DOM only on change. */
function setAttribute(element: Element, name: string, value: string | null): void {
  if (element.getAttribute(name) === value) return;
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}
