import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import { dispatchItemUpdate } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { MENU_ITEM_TYPE, isMenuItemType, type MenuItemType } from '../internal/menu';

const CHECK_ICON = 'check' satisfies BuiltInIconName;

const ROLES: Record<MenuItemType, string> = {
  item: 'menuitem',
  checkbox: 'menuitemcheckbox',
  radio: 'menuitemradio',
};

@Component({
  tag: 'au-menu-item',
  styleUrl: 'au-menu-item.scss',
  shadow: true,
})
export class AuMenuItem {
  @Element() host!: HTMLElement;

  /** `item` (a command), `checkbox` or `radio`. An unsupported value renders as `item`. */
  @Prop({ reflect: true }) type: MenuItemType = MENU_ITEM_TYPE.item;

  /** Value reported by `au-menu-select`. Defaults to the trimmed text of the item. */
  @Prop() value?: string;

  /** Checked state of a `checkbox` or `radio` item. The menu writes it on activation; a consumer write dispatches nothing. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  /** Radio exclusivity scope inside one menu. */
  @Prop() group: string = '';

  /** Focusable but not activatable. Owned by the consumer; the menu writes `aria-disabled` from it. */
  @Prop({ reflect: true }) disabled = false;

  componentWillLoad(): void {
    this.checkType();
  }

  // The menu re-syncs on this internal event; the item never writes tabindex or aria-disabled itself.
  @Watch('type')
  @Watch('value')
  @Watch('disabled')
  @Watch('checked')
  protected notifyMenu(): void {
    dispatchItemUpdate(this.host);
  }

  @Watch('type')
  protected handleTypeChange(): void {
    this.checkType();
  }

  private checkType(): void {
    if (isMenuItemType(this.type)) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-menu-item:type',
      `[au-menu-item] The type "${String(this.type)}" is not supported. Use "item", "checkbox" or "radio". It renders as "item".`,
    );
  }

  render() {
    const type = isMenuItemType(this.type) ? this.type : MENU_ITEM_TYPE.item;
    const checkable = type !== MENU_ITEM_TYPE.item;
    const checked = this.checked ? 'true' : 'false';

    return (
      <Host role={ROLES[type]} aria-checked={checkable ? checked : undefined}>
        {checkable ? (
          <span
            class={{ 'menu-item__check': true, 'menu-item__check--checked': this.checked }}
            part="check"
            aria-hidden="true"
          >
            {type === MENU_ITEM_TYPE.checkbox ? (
              <au-icon icon={CHECK_ICON} decorative />
            ) : (
              <span class="menu-item__dot"></span>
            )}
          </span>
        ) : null}
        <span class="menu-item__start" part="start">
          <slot name="start"></slot>
        </span>
        <span class="menu-item__label" part="label">
          <slot></slot>
        </span>
        <span class="menu-item__end" part="end">
          <slot name="end"></slot>
        </span>
      </Host>
    );
  }
}
