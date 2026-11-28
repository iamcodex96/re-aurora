export interface StatAnnouncementParts {
  label?: string | undefined;
  value?: string | undefined;
  unit?: string | undefined;
  /** The direction word (`Up`, `Down`, `Unchanged`), already localized. Empty when there is no trend. */
  trendWord?: string | undefined;
  delta?: string | undefined;
  /** Spoken in place of a blank value. */
  emptyLabel?: string | undefined;
}

const clean = (value: string | undefined): string =>
  typeof value === 'string' ? value.trim() : '';

/**
 * The text the announcer speaks for a stat (ST-D10): the non-blank parts joined with `, `, namely
 * the label, the value with its unit (or the empty label), and the direction word with the delta.
 * Pure, so it can be unit-tested.
 */
export function composeStatAnnouncement(parts: StatAnnouncementParts): string {
  const value = clean(parts.value);
  const unit = clean(parts.unit);
  const measured = value === '' ? clean(parts.emptyLabel) : [value, unit].filter(Boolean).join(' ');
  const change = [clean(parts.trendWord), clean(parts.delta)].filter(Boolean).join(' ');
  return [clean(parts.label), measured, change].filter(Boolean).join(', ');
}
