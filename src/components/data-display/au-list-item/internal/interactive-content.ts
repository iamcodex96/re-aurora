/**
 * Elements that take focus or activation of their own. Inside a link row they would sit under the
 * stretched link overlay and add a second tab stop (spec phase5-step9-list, LS-D6).
 */
const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'iframe',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
  'au-button',
  'au-chip',
  'au-nav-link',
  'au-input',
  'au-checkbox',
  'au-switch',
  'au-select',
  'au-combobox',
  'au-segmented-control',
  'au-slider',
].join(',');

/** True when an element, or one of its descendants, is interactive content. */
export function hasInteractiveContent(elements: readonly Element[]): boolean {
  return elements.some(
    (element) =>
      element.matches(INTERACTIVE_SELECTOR) || element.querySelector(INTERACTIVE_SELECTOR) !== null,
  );
}
