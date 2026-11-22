import { AttachInternals, Component, Prop, State, h } from '@stencil/core';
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

  private readonly handleClick = (event: MouseEvent): void => {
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
        onClick={this.handleClick}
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
