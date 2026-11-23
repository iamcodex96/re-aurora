import { AttachInternals, Component, Element, Prop, State, h } from '@stencil/core';
import { resolveSize } from '../../../foundations/constants';
import {
  NEW_TAB_DEFAULT_LABEL,
  isNewTabTarget,
  normalizeAriaCurrent,
  resolveLinkRel,
} from '../../../shared/navigation';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  BUTTON_SIZES,
  BUTTON_TYPES,
  BUTTON_VARIANTS,
  isButtonType,
  isButtonVariant,
  normalizeAriaExpanded,
  normalizeAriaHasPopup,
  normalizeAriaPressed,
} from './au-button.constants';

type ButtonVariant = (typeof BUTTON_VARIANTS)[keyof typeof BUTTON_VARIANTS];
type ButtonSize = (typeof BUTTON_SIZES)[keyof typeof BUTTON_SIZES];
type ButtonType = (typeof BUTTON_TYPES)[keyof typeof BUTTON_TYPES];

/** The inner control (`<button>` or `<a>`) with the element-reference properties that are forwarded. */
type ForwardedControl = HTMLElement & {
  popoverTargetElement?: Element | null;
  ariaDescribedByElements?: Element[] | null;
  ariaControlsElements?: Element[] | null;
};

const idList = (value: string | undefined): string[] => (value ?? '').split(/\s+/).filter(Boolean);

const sameElements = (current: Element[] | null, next: Element[] | null): boolean =>
  current === next ||
  (current !== null &&
    next !== null &&
    current.length === next.length &&
    current.every((element, index) => element === next[index]));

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
   * `popoverTargetElement`, resolved in the host's root node. Ignored unless the type is `button`,
   * and in link mode. Never reflected: the host attribute stays where the consumer wrote it.
   */
  @Prop({ attribute: 'popovertarget' }) popoverTarget?: string;

  /**
   * Space-separated ids that describe this button. Forwarded to the inner control as
   * `ariaDescribedByElements`, resolved in the host's root node, so a description in the light DOM
   * reaches the native control inside the shadow root. Never reflected.
   */
  @Prop({ attribute: 'aria-describedby' }) ariaDescribedBy?: string;

  /**
   * Toggle state: `true`, `false` or `mixed`. Button mode only. Forwarded to the inner button,
   * never reflected, and never written by the component.
   */
  @Prop({ attribute: 'aria-pressed' }) ariaPressed?: string;

  /**
   * Disclosure state: `true` or `false`. Not forwarded while `popovertarget` is in effect, because
   * the platform owns the expanded state of a popover invoker. Never reflected.
   */
  @Prop({ attribute: 'aria-expanded' }) ariaExpanded?: string;

  /**
   * Popup kind: `true`, `menu`, `listbox`, `tree`, `grid` or `dialog`. `false` is omitted.
   * Forwarded to the inner control. Never reflected.
   */
  @Prop({ attribute: 'aria-haspopup' }) ariaHasPopup?: string;

  /**
   * Space-separated ids of the elements this button controls. Forwarded to the inner control as
   * `ariaControlsElements`, resolved in the host's root node. Never reflected.
   */
  @Prop({ attribute: 'aria-controls' }) ariaControls?: string;

  /**
   * The current item of a set: `page`, `step`, `location`, `date`, `time` or `true`. `false` is
   * omitted. Forwarded to the inner control. Never reflected.
   */
  @Prop({ attribute: 'aria-current' }) ariaCurrent?: string;

  /** A non-blank value renders a link (`<a>`) instead of a `<button>`. Rendered as written. */
  @Prop() href?: string;

  /** Link target. `_blank` adds `rel` tokens and the new-tab indicator. Link mode only. */
  @Prop() target?: string;

  /** Link `rel` tokens. Merged with `noopener noreferrer` for `_blank`. Link mode only. */
  @Prop() rel?: string;

  /** Visually hidden text that tells a screen reader a link opens a new tab. Localizable. */
  @Prop({ attribute: 'new-tab-label' }) newTabLabel?: string;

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

  private controlElement: HTMLElement | undefined;

  componentWillRender(): void {
    this.warnAboutValues();
  }

  componentDidRender(): void {
    this.resolveForwardedReferences();
  }

  /** One warning per document and key for values that are not rendered or do not apply. */
  private warnAboutValues(): void {
    const doc = this.host.ownerDocument;
    const warn = (key: string, message: string): void => {
      warnOncePerDocument(doc, `au-button:${key}`, `au-button: ${message}`);
    };
    const pressed = normalizeAriaPressed(this.ariaPressed);
    const expanded = normalizeAriaExpanded(this.ariaExpanded);
    const hasPopup = normalizeAriaHasPopup(this.ariaHasPopup);
    const current = normalizeAriaCurrent(this.ariaCurrent);

    if (!this.isLink && pressed.invalid) {
      warn(
        'aria-pressed',
        `aria-pressed="${this.ariaPressed}" is not supported and was not rendered. Use true, false or mixed.`,
      );
    }
    if (expanded.invalid) {
      warn(
        'aria-expanded',
        `aria-expanded="${this.ariaExpanded}" is not supported and was not rendered. Use true or false.`,
      );
    }
    if (hasPopup.invalid) {
      warn(
        'aria-haspopup',
        `aria-haspopup="${this.ariaHasPopup}" is not supported and was not rendered. Use true, menu, listbox, tree, grid or dialog.`,
      );
    }
    if (current.invalid) {
      warn(
        'aria-current',
        `aria-current="${this.ariaCurrent}" is not supported and was not rendered. Use page, step, location, date, time or true.`,
      );
    }

    if (!this.isLink) return;
    if (this.safeType !== BUTTON_TYPES.button) {
      warn(
        'href-type',
        `href is set, so type="${this.safeType}" is ignored: a link never submits or resets a form.`,
      );
    }
    if (this.popoverTarget?.trim()) {
      warn(
        'link-popovertarget',
        'popovertarget is ignored when href is set: a link cannot invoke a popover.',
      );
    }
    if (pressed.value !== null || pressed.invalid) {
      warn(
        'link-aria-pressed',
        'aria-pressed is ignored when href is set: it is not allowed on a link.',
      );
    }
  }

  /**
   * Resolve the id references into element references on the inner control. Ids are looked up in
   * the host's root node, so the targets may be added or replaced after the button rendered: it runs
   * after every render, when the inner control takes focus, and before a click's native activation
   * behavior. One table drives every forward (`aria-describedby`, `aria-controls`, `popovertarget`).
   */
  private resolveForwardedReferences = (): void => {
    const control = this.controlElement as ForwardedControl | undefined;
    if (!control) return;
    const root = this.host.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
    const find = (id: string): Element | null =>
      typeof root.getElementById === 'function' ? root.getElementById(id) : null;
    const resolveList = (value: string | undefined): Element[] | null => {
      const elements = idList(value)
        .map(find)
        .filter((element): element is Element => element !== null);
      return elements.length > 0 ? elements : null;
    };

    const forwardList = (
      property: 'ariaDescribedByElements' | 'ariaControlsElements',
      value: string | undefined,
    ): void => {
      const next = resolveList(value);
      if (!sameElements(control[property] ?? null, next)) control[property] = next;
    };
    forwardList('ariaDescribedByElements', this.ariaDescribedBy);
    forwardList('ariaControlsElements', this.ariaControls);

    // A link cannot invoke a popover: the property is never touched in link mode.
    if (this.isLink) return;
    const targetId = this.popoverTarget?.trim();
    const target = targetId && this.safeType === BUTTON_TYPES.button ? find(targetId) : null;
    if ((control.popoverTargetElement ?? null) !== target) control.popoverTargetElement = target;
  };

  private readonly handleClick = (event: MouseEvent): void => {
    this.resolveForwardedReferences();

    if (this.isLink) {
      // An <a> without href still fires click, unlike a disabled <button>: stop it here.
      if (this.isUnavailable) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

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

  /** Link mode: `href` is a string that is not blank. */
  private get isLink(): boolean {
    return typeof this.href === 'string' && this.href.trim() !== '';
  }

  private get isUnavailable(): boolean {
    return this.disabled || this.loading || this.formDisabled;
  }

  private renderContent(opensNewTab: boolean) {
    const newTabLabel = this.newTabLabel?.trim() || NEW_TAB_DEFAULT_LABEL;
    return [
      this.loading ? <span class="button__spinner" part="spinner" aria-hidden="true" /> : null,
      <span class="button__content" part="content">
        <slot />
      </span>,
      opensNewTab ? <span class="button__visually-hidden">{newTabLabel}</span> : null,
      opensNewTab ? (
        <svg
          class="button__new-tab-icon"
          part="new-tab-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M15 3h6v6" />
          <path d="M10 14 21 3" />
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      ) : null,
    ];
  }

  render() {
    const isLink = this.isLink;
    const isUnavailable = this.isUnavailable;
    const classes = {
      button: true,
      [`button--${this.safeVariant}`]: true,
      [`button--${this.safeSize}`]: true,
      'button--loading': this.loading,
    };

    const pressed = normalizeAriaPressed(this.ariaPressed).value;
    const hasPopup = normalizeAriaHasPopup(this.ariaHasPopup).value;
    const current = normalizeAriaCurrent(this.ariaCurrent).value;
    // The platform owns the expanded state of a popover invoker (B4).
    const popoverInEffect =
      !isLink && !!this.popoverTarget?.trim() && this.safeType === BUTTON_TYPES.button;
    const expanded = popoverInEffect ? null : normalizeAriaExpanded(this.ariaExpanded).value;
    const label = this.ariaLabel?.trim() || undefined;

    if (isLink) {
      const opensNewTab = isNewTabTarget(this.target);
      const newTabLabel = this.newTabLabel?.trim() || NEW_TAB_DEFAULT_LABEL;
      const target = this.target?.trim();
      const rel = resolveLinkRel(this.rel, this.target);
      const accessibleName = label && opensNewTab ? `${label} ${newTabLabel}` : label;
      // An unavailable link has no href, target, rel or tabindex: it is not focusable (L5).
      const linkAttributes = isUnavailable
        ? { role: 'link', 'aria-disabled': 'true' }
        : {
            href: this.href ?? '',
            ...(target ? { target } : {}),
            ...(rel ? { rel } : {}),
          };

      return (
        <a
          class={classes}
          part="control"
          {...linkAttributes}
          aria-busy={this.loading ? 'true' : undefined}
          aria-label={accessibleName}
          aria-expanded={expanded ?? undefined}
          aria-haspopup={hasPopup ?? undefined}
          aria-current={current ?? undefined}
          ref={(element) => {
            this.controlElement = element;
          }}
          onClick={this.handleClick}
          onFocus={this.resolveForwardedReferences}
        >
          {this.renderContent(opensNewTab)}
        </a>
      );
    }

    return (
      <button
        class={classes}
        part="control"
        type={this.safeType}
        disabled={isUnavailable}
        ref={(element) => {
          this.controlElement = element;
        }}
        onClick={this.handleClick}
        onFocus={this.resolveForwardedReferences}
        aria-busy={this.loading ? 'true' : undefined}
        aria-label={label}
        aria-pressed={pressed ?? undefined}
        aria-expanded={expanded ?? undefined}
        aria-haspopup={hasPopup ?? undefined}
        aria-current={current ?? undefined}
      >
        {this.renderContent(false)}
      </button>
    );
  }
}
