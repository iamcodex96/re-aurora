import {
  Component,
  Element,
  Event,
  Host,
  Listen,
  Prop,
  State,
  Watch,
  h,
  type EventEmitter,
} from '@stencil/core';
import { observeMutations, observeSize, type Unobserve } from '../../../shared/observers';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  TABLE_SIZE,
  TABLE_SORT_ATTRIBUTE,
  TABLE_SORT_DIRECTION,
  isTableSize,
  isTableSortDirection,
} from './au-table.constants';
import type { AuSortDetail, TableSize, TableSortDirection } from './au-table.types';
import { resolveScrollerLabel } from './internal/scroller-label';
import { nextSort } from './internal/sort';

/**
 * An enhancer for a consumer-written native `<table>` (spec phase5-step9-table, TB-D1). The shadow
 * root is only a scroller around the default slot, so the table stays one light-DOM subtree and the
 * component never creates, moves or removes a node in it. The only attribute it writes there is
 * `aria-sort` on the sortable headers (TB-D6). It never reorders rows: the consumer sorts in the
 * `au-sort` handler (TB-D8).
 *
 * @slot - One `<table>`.
 * @part scroller - The scroll container around the table. It is a named, focusable group only while it overflows.
 */
@Component({
  tag: 'au-table',
  styleUrl: 'au-table.scss',
  shadow: true,
})
export class AuTable {
  @Element() host!: HTMLElement;

  /** Key of the sorted column (the `data-table-sort` value of its header). Unset: no column is sorted. */
  @Prop({ mutable: true, reflect: true, attribute: 'sort-key' }) sortKey: string | undefined =
    undefined;

  /** Direction of the sorted column. An unsupported value is ascending and warns once. */
  @Prop({ mutable: true, reflect: true, attribute: 'sort-direction' })
  sortDirection: TableSortDirection = TABLE_SORT_DIRECTION.ascending;

  /** Keeps the header row visible while the table scrolls inside a scroller with a bounded block size. */
  @Prop({ reflect: true, attribute: 'sticky-header' }) stickyHeader = false;

  /** Gives every other body row a stripe background. */
  @Prop({ reflect: true }) striped = false;

  /** Cell density: `small` or `medium`. Unsupported values render `medium` and warn once. */
  @Prop({ mutable: true, reflect: true }) size: TableSize = TABLE_SIZE.medium;

  /** Name of the scroll region while it overflows. Blank falls back to the caption text, then to `Table`. */
  @Prop() label: string | undefined = undefined;

  /**
   * A user activation of a sortable header changed the sort. `detail` is the new state, already
   * written to `sortKey` and `sortDirection`. Programmatic writes of those properties are silent.
   * The component never reorders the rows: sort the data or the DOM in the handler.
   */
  @Event({ eventName: 'au-sort', bubbles: true, composed: true, cancelable: false })
  auSort!: EventEmitter<AuSortDetail>;

  /** True while the scroller overflows (or still has focus after it stopped): it is then a focusable group. */
  @State() private scrollable = false;

  /** The caption text, re-read on every table mutation: it names the scroller. */
  @State() private captionText = '';

  private loaded = false;
  private table: HTMLTableElement | undefined;
  private slotElement: HTMLSlotElement | undefined;
  private scroller: HTMLElement | undefined;
  private scrollerFocused = false;
  private stopMutations: Unobserve | undefined;
  private stopSize: Unobserve | undefined;
  private observedTable: HTMLTableElement | undefined;
  private observedScroller: HTMLElement | undefined;

  @Watch('size')
  protected sizeChanged(): void {
    this.normalizeSize();
  }

  @Watch('sortDirection')
  protected sortDirectionChanged(): void {
    this.normalizeDirection();
    this.syncSort();
  }

  @Watch('sortKey')
  protected sortKeyChanged(): void {
    this.syncSort();
  }

  @Watch('stickyHeader')
  protected stickyHeaderChanged(): void {
    this.checkStickyHeader();
  }

  connectedCallback(): void {
    // The host subtree covers the table and survives a replaced table (`slotchange` may not fire
    // for a new table written by a framework in the same task).
    this.stopMutations ??= observeMutations(
      this.host,
      () => {
        if (this.loaded) this.refresh();
      },
      {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: [TABLE_SORT_ATTRIBUTE, 'aria-sort'],
      },
    );
    if (this.loaded) this.refresh();
  }

  disconnectedCallback(): void {
    this.stopMutations?.();
    this.stopMutations = undefined;
    this.stopSize?.();
    this.stopSize = undefined;
    this.observedTable = undefined;
    this.observedScroller = undefined;
  }

  componentWillLoad(): void {
    this.normalizeSize();
    this.normalizeDirection();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.refresh();
    this.checkStickyHeader();
  }

  componentDidRender(): void {
    this.measure();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-table:${key}`, `au-table:${key}: ${message}`);
  }

  /** An unsupported size renders `medium` (also on the reflected attribute) and warns once. */
  private normalizeSize(): void {
    if (isTableSize(this.size)) return;
    this.warn(
      'size',
      `size=${JSON.stringify(this.size)} is not supported and renders "medium". Use "small" or "medium".`,
    );
    this.size = TABLE_SIZE.medium;
  }

  /** An unsupported direction is ascending (also on the reflected attribute) and warns once. */
  private normalizeDirection(): void {
    if (isTableSortDirection(this.sortDirection)) return;
    this.warn(
      'sort-direction',
      `sort-direction=${JSON.stringify(this.sortDirection)} is not supported and behaves as "ascending". Use "ascending" or "descending".`,
    );
    this.sortDirection = TABLE_SORT_DIRECTION.ascending;
  }

  /** The table is the first `table` among the slot's assigned elements (TB-D1). */
  private discoverTable(): HTMLTableElement | undefined {
    const assigned =
      this.slotElement?.assignedElements({ flatten: true }) ?? Array.from(this.host.children);
    const tables = assigned.filter((element) => element.localName === 'table');
    if (tables.length === 0) {
      this.warn('no-table', 'the default slot holds no <table>, so there is nothing to enhance.');
    } else if (tables.length > 1) {
      this.warn(
        'multiple-tables',
        'the default slot holds more than one <table>. The first one is used.',
      );
    }
    return tables[0] as HTMLTableElement | undefined;
  }

  /** Everything that follows the table: discovery, `aria-sort`, the caption name and the overflow. */
  private refresh(): void {
    this.table = this.discoverTable();
    this.bindSize();
    this.syncSort();
    this.syncCaption();
    this.measure();
  }

  private readonly handleSlotChange = (): void => {
    if (this.loaded) this.refresh();
  };

  /** The direct `thead` of the slotted table, found by name: `table.tHead` is not reliable everywhere. */
  private headOf(table: HTMLTableElement): Element | undefined {
    return Array.from(table.children).find((child) => child.localName === 'thead');
  }

  /**
   * The sortable headers of the slotted table: `th[data-table-sort]` in its own `thead`, not in a
   * nested table. A blank key makes the header unsortable (TB-D4).
   */
  private sortableHeaders(): Array<{ header: Element; key: string }> {
    const table = this.table;
    const head = table ? this.headOf(table) : undefined;
    if (!table || !head) return [];
    const found: Array<{ header: Element; key: string }> = [];
    for (const header of Array.from(head.querySelectorAll('th'))) {
      const raw = header.getAttribute(TABLE_SORT_ATTRIBUTE);
      if (raw === null || header.closest('table') !== table) continue;
      const key = raw.trim();
      if (key === '') {
        this.warn(
          'sort-key',
          `a header has a blank ${TABLE_SORT_ATTRIBUTE}, so it is not sortable. Give it a key.`,
        );
        continue;
      }
      if (!header.querySelector('button')) {
        this.warn(
          'sort-button',
          `the header of "${key}" has no <button>, so nothing activates it. Write <button type="button"> inside the th.`,
        );
      }
      found.push({ header, key });
    }
    return found;
  }

  /** `aria-sort` is component-owned on every sortable header (TB-D6). Writes only when the value differs. */
  private syncSort(): void {
    for (const { header, key } of this.sortableHeaders()) {
      const wanted = key === this.sortKey ? this.sortDirection : null;
      const current = header.getAttribute('aria-sort');
      if (wanted === null) {
        if (current !== null) header.removeAttribute('aria-sort');
      } else if (current !== wanted) {
        header.setAttribute('aria-sort', wanted);
      }
    }
  }

  private syncCaption(): void {
    const table = this.table;
    const caption = table
      ? Array.from(table.children).find((child) => child.localName === 'caption')
      : undefined;
    const text = caption?.textContent ?? '';
    if (text !== this.captionText) this.captionText = text;
  }

  /** Activation is delegated on the host (TB-D7): one listener, no keys of its own. */
  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    if (event.defaultPrevented) return;
    const target = event.target as Element | null;
    if (typeof target?.closest !== 'function') return;
    const button = target.closest('button');
    const header = button?.closest('th[data-table-sort]');
    const table = this.table;
    if (!button || !header || !table) return;
    if (header.closest('table') !== table || header.closest('thead')?.parentElement !== table) {
      return;
    }
    const key = (header.getAttribute(TABLE_SORT_ATTRIBUTE) ?? '').trim();
    if (key === '') return;

    const next = nextSort({ key: this.sortKey, direction: this.sortDirection }, key);
    // The state is final before the event, so a listener reads `sortKey` and `aria-sort` as updated.
    this.sortKey = next.key;
    this.sortDirection = next.direction;
    this.syncSort();
    this.auSort.emit({ key, direction: next.direction });
  }

  /** Watches the scroller and the table: a cell that grows overflows without resizing the scroller. */
  private bindSize(): void {
    if (
      this.stopSize &&
      this.observedTable === this.table &&
      this.observedScroller === this.scroller
    ) {
      return;
    }
    this.stopSize?.();
    this.stopSize = undefined;
    this.observedTable = this.table;
    this.observedScroller = this.scroller;
    const targets = [this.scroller, this.table].filter(
      (element): element is HTMLElement => element !== undefined,
    );
    if (targets.length > 0) this.stopSize = observeSize(targets, this.measure);
  }

  /** The scroller is a focusable group only while it overflows; it keeps the attributes while focused. */
  private measure = (): void => {
    const scroller = this.scroller;
    if (!scroller) return;
    const overflows =
      scroller.scrollWidth > scroller.clientWidth || scroller.scrollHeight > scroller.clientHeight;
    if (!overflows && this.scrollerFocused) return;
    if (this.scrollable !== overflows) this.scrollable = overflows;
  };

  private handleScrollerFocus = (): void => {
    this.scrollerFocused = true;
  };

  private handleScrollerBlur = (): void => {
    this.scrollerFocused = false;
    this.measure();
  };

  /** A sticky header needs a bounded scroller (TB-D10, TS5). Silent where there is no layout. */
  private checkStickyHeader(): void {
    if (!this.stickyHeader || !this.scroller) return;
    const view = this.host.ownerDocument.defaultView;
    if (view?.getComputedStyle(this.scroller).maxBlockSize !== 'none') return;
    this.warn(
      'sticky-header',
      'sticky-header needs a bounded block size: set --aurora-table-max-block-size (for example 24rem), or ::part(scroller) { max-block-size }. Without it the header scrolls with the page.',
    );
  }

  render() {
    return (
      <Host {...(this.scrollable ? { scrollable: '' } : {})}>
        <div
          part="scroller"
          ref={(element) => {
            this.scroller = element;
          }}
          onFocus={this.handleScrollerFocus}
          onBlur={this.handleScrollerBlur}
          {...(this.scrollable
            ? {
                tabindex: '0',
                role: 'group',
                'aria-label': resolveScrollerLabel({
                  label: this.label,
                  captionText: this.captionText,
                }),
              }
            : {})}
        >
          <slot
            onSlotchange={this.handleSlotChange}
            ref={(element) => {
              this.slotElement = element;
            }}
          />
        </div>
      </Host>
    );
  }
}
