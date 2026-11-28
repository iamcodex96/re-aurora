import { Component, Element, Host, State, h } from '@stencil/core';
import { createControlId } from '../../../shared/form-control';
import { warnOncePerDocument } from '../../../shared/warn-once';

/** Native elements that a `<label for>` can target. */
const LABELABLE_TAGS = new Set([
  'input',
  'select',
  'textarea',
  'button',
  'meter',
  'output',
  'progress',
]);

/** The registered constructor of a custom element tag, or `undefined` while it is not defined. */
const definition = (element: Element): { formAssociated?: boolean } | undefined =>
  element.localName.includes('-')
    ? (customElements.get(element.localName) as { formAssociated?: boolean } | undefined)
    : undefined;

/** A native labelable element, or a form-associated custom element (a label can target both). */
function isLabelable(element: Element): boolean {
  if (LABELABLE_TAGS.has(element.localName)) return true;
  return definition(element)?.formAssociated === true;
}

const isRequired = (element: Element): boolean =>
  element.hasAttribute('required') ||
  element.getAttribute('aria-required') === 'true' ||
  (element as Element & { required?: unknown }).required === true;

@Component({
  tag: 'au-field',
  styleUrl: 'au-field.scss',
  shadow: true,
})
export class AuField {
  @Element() host!: HTMLElement;

  @State() private required = false;
  @State() private hasLabel = false;
  @State() private hasHint = false;
  @State() private hasError = false;

  private readonly baseId = createControlId('field');
  private loaded = false;
  private control: Element | undefined;
  private errorElement: Element | undefined;
  /** The consumer's own `aria-describedby` tokens, captured when a control is first wired. */
  private consumerTokens: string[] = [];
  private tokensOwner: Element | undefined;
  private errorObserver: MutationObserver | undefined;
  private controlObserver: MutationObserver | undefined;

  componentWillLoad(): void {
    this.wire();
  }

  componentDidLoad(): void {
    this.loaded = true;
  }

  connectedCallback(): void {
    // A field moved in the document connects again after it loaded; its observers were dropped.
    if (this.loaded) this.wire();
  }

  disconnectedCallback(): void {
    this.errorObserver?.disconnect();
    this.controlObserver?.disconnect();
    this.errorObserver = undefined;
    this.controlObserver = undefined;
    this.errorElement = undefined;
    this.control = undefined;
  }

  private ensureId(element: Element, suffix: string): string {
    if (!element.id) element.id = `${this.baseId}-${suffix}`;
    return element.id;
  }

  /** The element of a named slot among the host's own children: the first one wins. */
  private slotted(name: string): Element | undefined {
    return Array.from(this.host.children).find((child) => child.getAttribute('slot') === name);
  }

  /**
   * Reads the slotted elements and writes the wiring (FD-D2). It is idempotent: the description is
   * rebuilt from the captured consumer tokens and the current ids, never appended to.
   */
  private wire = (): void => {
    const doc = this.host.ownerDocument;
    const controls = Array.from(this.host.children).filter((child) => !child.hasAttribute('slot'));
    const [control] = controls;
    const label = this.slotted('label');
    const hint = this.slotted('hint');
    const error = this.slotted('error');
    this.hasLabel = Boolean(label);
    this.hasHint = Boolean(hint);
    this.hasError = Boolean(error);

    if (controls.length > 1) {
      warnOncePerDocument(
        doc,
        'au-field:multiple-controls',
        '[au-field] More than one element is in the default slot (multiple-controls). Only the first one is the control and is wired.',
      );
    }

    if (!control) {
      this.observe(undefined, undefined);
      this.required = false;
      return;
    }

    if (control.localName.startsWith('au-')) {
      const ctor = definition(control);
      if (ctor === undefined) {
        // Not defined yet: decide again once it is.
        void customElements.whenDefined(control.localName).then(() => this.wire());
        this.observe(undefined, undefined);
        this.required = false;
        return;
      }
      if (ctor.formAssociated === true) {
        warnOncePerDocument(
          doc,
          'au-field:aurora-control',
          `[au-field] <${control.localName}> is an Aurora form control. It owns its label, hint and error, so au-field wires nothing. Remove the au-field wrapper, or wrap a native or third-party control.`,
        );
        this.observe(undefined, undefined);
        this.required = false;
        return;
      }
    }

    this.observe(control, error);
    this.required = isRequired(control);

    if (this.tokensOwner !== control) {
      this.tokensOwner = control;
      this.consumerTokens = (control.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter(Boolean);
    }

    if (label) {
      const labelId = this.ensureId(label, 'label');
      if (isLabelable(control) && label.localName === 'label') {
        if (!label.hasAttribute('for'))
          label.setAttribute('for', this.ensureId(control, 'control'));
      } else {
        const current = control.getAttribute('aria-labelledby');
        if (current === null || current === labelId)
          control.setAttribute('aria-labelledby', labelId);
      }
    }

    const errorText = error?.textContent?.trim() ?? '';
    const ids = [
      ...this.consumerTokens,
      hint ? this.ensureId(hint, 'hint') : undefined,
      error ? this.ensureId(error, 'error') : undefined,
    ].filter((id): id is string => Boolean(id));
    // A blank error is not described: there is nothing to read.
    const described = Array.from(
      new Set(error && !errorText ? ids.filter((id) => id !== error.id) : ids),
    );
    if (described.length > 0) control.setAttribute('aria-describedby', described.join(' '));
    else control.removeAttribute('aria-describedby');

    if (errorText) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  };

  /** Observes the error's text and the control's required state; both re-read on change. */
  private observe(control: Element | undefined, error: Element | undefined): void {
    if (this.errorElement !== error) {
      this.errorObserver?.disconnect();
      this.errorObserver = undefined;
      this.errorElement = error;
      if (error) {
        this.errorObserver = new MutationObserver(this.wire);
        this.errorObserver.observe(error, { childList: true, characterData: true, subtree: true });
      }
    }
    if (this.control !== control) {
      this.controlObserver?.disconnect();
      this.controlObserver = undefined;
      this.control = control;
      if (control) {
        this.controlObserver = new MutationObserver(() => {
          this.required = isRequired(control);
        });
        this.controlObserver.observe(control, {
          attributes: true,
          attributeFilter: ['required', 'aria-required'],
        });
      }
    }
  }

  render() {
    return (
      <Host>
        <div class="field" part="base">
          <div class={{ field__label: true, 'field__label--empty': !this.hasLabel }} part="label">
            <slot name="label" onSlotchange={this.wire} />
            {this.required ? (
              <span class="field__required" part="required" aria-hidden="true">
                *
              </span>
            ) : null}
          </div>
          <div class="field__control" part="control">
            <slot onSlotchange={this.wire} />
          </div>
          <div class={{ field__hint: true, 'field__hint--empty': !this.hasHint }} part="hint">
            <slot name="hint" onSlotchange={this.wire} />
          </div>
          <div
            class={{ field__error: true, 'field__error--empty': !this.hasError }}
            part="error"
            aria-live="polite"
          >
            <slot name="error" onSlotchange={this.wire} />
          </div>
        </div>
      </Host>
    );
  }
}
