import type { SliderOrientation } from './au-slider.constants';

/** A decorative mark on the track: a bare value, or a value with a label. */
export type SliderMark = number | { value: number; label?: string };

/** Turns the slider value into the visible readout and the input's `aria-valuetext`. */
export type SliderFormatter = (value: number) => string;

/** Public properties supported by the au-slider custom element. */
export interface AuSliderProps {
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the slider with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible label rendered in the same shadow tree as the native range input. */
  label?: string;
  /** Current value. Sanitized to the range and step. Updated as the user moves the thumb. */
  value?: number;
  /** Reset target. */
  defaultValue?: number;
  min?: number;
  max?: number;
  /** A positive number, or `'any'` for no snapping. */
  step?: number | 'any';
  /** Layout. Unsupported values fall back to `horizontal`. */
  orientation?: SliderOrientation;
  /** Shows the visual value readout. */
  showValue?: boolean;
  /** JS only. Formats the readout and the `aria-valuetext`. */
  formatter?: SliderFormatter;
  /** JS only. Decorative marks on the track. */
  marks?: SliderMark[];
  disabled?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the invalid state. Not rendered. */
  invalidMessage?: string;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
}
