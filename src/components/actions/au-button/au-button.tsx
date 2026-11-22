import { AttachInternals, Component, Element, Prop, State, h } from '@stencil/core';
import { resolveSize } from '../../../foundations/constants';
import {
  BUTTON_SIZES,
  BUTTON_TYPES,
  BUTTON_VARIANTS,
  isButtonType,
  isButtonVariant,
} from './au-button.constants';

type ButtonVariant = (typeof BUTTON_VARIANTS)[keyof typeof BUTTON_VARIANTS];
type ButtonSize = (typeof BUTTON_SIZES)[keyof typeof BUTTON_SIZES];
type ButtonType = (typeof BUTTON_TYPES)[keyof typeof BUTTON_TYPES];

@Component({
  tag: 'au-button',
  styleUrl: 'au-button.scss',
  shadow: true,
  formAssociated: true,
})
export class AuButton {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Visual intent of the button. Unknown values fall back to `primary`. */
  @Prop({ reflect: true }) variant: ButtonVariant = BUTTON_VARIANTS.primary;

  /** Density of the button. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: ButtonSize = BUTTON_SIZES.medium;

  /** Native button type. Defaults to `button` to avoid accidental form submission. */
  @Prop({ reflect: true }) type: ButtonType = BUTTON_TYPES.button;

  /** Prevents user interaction using the native disabled behavior. */
  @Prop({ reflect: true }) disabled = false;

  /** Shows an inline progress indicator while preserving the button's content and dimensions. */
  @Prop({ reflect: true }) loading = false;

  /** Accessible name for icon-only or otherwise non-textual button content. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  /**
   * Id of a popover that this button invokes. Forwarded to the inner button as
   * `popoverTargetElement`, resolved in the host's root node. Ignored unless the type is `button`.
   * Never reflected: the host attribute stays where the consumer wrote it.
   */
  @Prop({ attribute: 'popovertarget' }) popoverTarget?: string;

  /**
   * Space-separated ids that describe this button. Forwarded to the inner button as
   * `ariaDescribedByElements`, resolved in the host's root node, so a description in the light DOM
   * reaches the native button inside the shadow root. Never reflected.
   */
  @Prop({ attribute: 'aria-describedby' }) ariaDescribedBy?: string;

  /**
   * Id of the form this button belongs to, for buttons outside that form. The browser resolves
   * the form owner natively from this attribute.
   */
  @Prop({ reflect: true }) form?: string;

  /** True while a disabled ancestor fieldset or the host's own `disabled` attribute disables the host. */
  @State() private formDisabled = false;

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  private buttonElement: HTMLButtonElement | undefined;

  componentDidRender(): void {
    this.resolveOverlayReferences();
  }

  /**
   * Resolve `popovertarget` and `aria-describedby` into element references on the inner button.
   * Ids are looked up in the host's root node, so the targets may be added or replaced after the
   * button rendered: it runs after every render, when the inner button takes focus, and before a
   * click's native activation behavior.
   */
  private resolveOverlayReferences = (): void => {
    const button = this.buttonElement as
      | (HTMLButtonElement & {
          popoverTargetElement?: Element | null;
          ariaDescribedByElements?: Element[] | null;
        })
      | undefined;
    if (!button) return;
    const root = this.host.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
    const find = (id: string): Element | null =>
      typeof root.getElementById === 'function' ? root.getElementById(id) : null;

    const targetId = this.popoverTarget?.trim();
    const target = targetId && this.safeType === BUTTON_TYPES.button ? find(targetId) : null;
    if ((button.popoverTargetElement ?? null) !== target) button.popoverTargetElement = target;

    const described = (this.ariaDescribedBy ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map(find)
      .filter((element): element is Element => element !== null);
    const next = described.length > 0 ? described : null;
    const current = button.ariaDescribedByElements ?? null;
    const same =
      current === next ||
      (current !== null &&
        next !== null &&
        current.length === next.length &&
        current.every((element, index) => element === next[index]));
    if (!same) button.ariaDescribedByElements = next;
  };

  private readonly handleClick = (event: MouseEvent): void => {
    this.resolveOverlayReferences();
    const type = this.safeType;
    const form = this.internals?.form;
    if (type === BUTTON_TYPES.button || !form) return;

    // Let every ancestor click listener run first so that preventDefault() is honored and
    // state changes made by listeners (such as setting `loading`) do not cancel the action.
    setTimeout(() => {
      if (event.defaultPrevented) return;
      // requestSubmit() takes no submitter: a custom element is not a submit button.
      if (type === BUTTON_TYPES.submit) form.requestSubmit();
      else form.reset();
    }, 0);
  };

  private get safeVariant(): ButtonVariant {
    return isButtonVariant(this.variant) ? this.variant : BUTTON_VARIANTS.primary;
  }

  private get safeSize(): ButtonSize {
    return resolveSize(this.size, Object.values(BUTTON_SIZES), BUTTON_SIZES.medium);
  }

  private get safeType(): ButtonType {
    return isButtonType(this.type) ? this.type : BUTTON_TYPES.button;
  }

  render() {
    const isUnavailable = this.disabled || this.loading || this.formDisabled;

    return (
      <button
        class={{
          button: true,
          [`button--${this.safeVariant}`]: true,
          [`button--${this.safeSize}`]: true,
          'button--loading': this.loading,
        }}
        part="control"
        type={this.safeType}
        disabled={isUnavailable}
        ref={(element) => {
          this.buttonElement = element;
        }}
        onClick={this.handleClick}
        onFocus={this.resolveOverlayReferences}
        aria-busy={this.loading ? 'true' : undefined}
        aria-label={this.ariaLabel?.trim() || undefined}
      >
        {this.loading ? <span class="button__spinner" part="spinner" aria-hidden="true" /> : null}
        <span class="button__content" part="content">
          <slot />
        </span>
      </button>
    );
  }
}
