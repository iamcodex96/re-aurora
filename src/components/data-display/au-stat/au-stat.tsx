import { Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import { announce, cancelAnnouncement } from '../../../shared/live-announcer';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  STAT_DEFAULT_LABELS,
  STAT_INTENT,
  STAT_LIVE,
  STAT_SIZE,
  STAT_TREND_ICON,
  isStatIntent,
  isStatLive,
  isStatSize,
  isStatTrend,
} from './au-stat.constants';
import type { StatIntent, StatLive, StatSize, StatTrend } from './au-stat.types';
import { composeStatAnnouncement } from './internal/announcement';

const EMPTY_DASH = '\u2014';

/** One announcer key per instance, so a stat replaces its own pending text and no other. */
let nextInstance = 0;

const text = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value).trim();

/**
 * A metric: a label, a value with an optional unit, and an optional change (delta) with a
 * direction. One native description list per stat, no ARIA. The direction (`trend`) and the
 * good-or-bad color (`intent`) are independent; the component never infers one from the other.
 *
 * @slot start - A decorative leading icon, inside the label (mark it `decorative`).
 * @slot description - A secondary line. Never announced.
 */
@Component({
  tag: 'au-stat',
  styleUrl: 'au-stat.scss',
  shadow: true,
})
export class AuStat {
  @Element() host!: HTMLElement;

  /** The term of the description list. Trimmed. A blank label warns once. */
  @Prop() label = '';

  /** The value, rendered as written (`String()` for a number). Blank shows the empty state. */
  @Prop() value: string | number = '';

  /** The unit, shown after the value. Omitted when blank. */
  @Prop() unit = '';

  /** The change, rendered as written, sign included (`+3.2 %`). */
  @Prop() delta = '';

  /** Direction of the change. Adds a decorative icon and a visually hidden direction word. Unsupported values render no direction and warn once. */
  @Prop({ reflect: true }) trend?: StatTrend;

  /** Color of the delta row only, independent of `trend`. Unsupported values render `neutral` and warn once. */
  @Prop({ reflect: true }) intent: StatIntent = STAT_INTENT.neutral;

  /** `polite` announces changes through the document announcer. Unsupported values render `off` and warn once. */
  @Prop({ reflect: true }) live: StatLive = STAT_LIVE.off;

  /** Size of the value. Unsupported values render `medium` and warn once. */
  @Prop({ reflect: true }) size: StatSize = STAT_SIZE.medium;

  /** Hidden direction word for `trend="up"`. Blank falls back to `Up`. */
  @Prop() upLabel: string = STAT_DEFAULT_LABELS.up;

  /** Hidden direction word for `trend="down"`. Blank falls back to `Down`. */
  @Prop() downLabel: string = STAT_DEFAULT_LABELS.down;

  /** Hidden direction word for `trend="flat"`. Blank falls back to `Unchanged`. */
  @Prop() flatLabel: string = STAT_DEFAULT_LABELS.flat;

  /** Hidden text (and announcement) for a blank value. Blank falls back to `No data`. */
  @Prop() emptyLabel: string = STAT_DEFAULT_LABELS.empty;

  /** True while the `description` slot has an assigned element. */
  @State() private described = false;

  /** The announcement text last seen (ST-D9). Undefined until the first load completes. */
  private baseline: string | undefined;

  private readonly announcerKey = `au-stat:${(nextInstance += 1)}`;

  componentWillLoad(): void {
    this.measureDescription();
  }

  componentDidLoad(): void {
    this.baseline = this.announcementText();
  }

  connectedCallback(): void {
    // A moved or re-attached stat takes its current text as the baseline (changes while detached are silent).
    if (this.baseline !== undefined) this.baseline = this.announcementText();
  }

  disconnectedCallback(): void {
    cancelAnnouncement(this.announcerKey, this.host.ownerDocument);
  }

  @Watch('label')
  @Watch('value')
  @Watch('unit')
  @Watch('delta')
  @Watch('trend')
  @Watch('upLabel')
  @Watch('downLabel')
  @Watch('flatLabel')
  @Watch('emptyLabel')
  protected contentChanged(): void {
    if (this.baseline === undefined) return;
    const next = this.announcementText();
    if (next === this.baseline) return;
    this.baseline = next;
    if (this.live === STAT_LIVE.polite && this.canAnnounce()) {
      announce(next, { politeness: 'polite', key: this.announcerKey }, this.host.ownerDocument);
    }
  }

  @Watch('live')
  protected liveChanged(): void {
    if (this.baseline === undefined) return;
    this.baseline = this.announcementText();
    if (this.live !== STAT_LIVE.polite) {
      cancelAnnouncement(this.announcerKey, this.host.ownerDocument);
    }
  }

  /** A hidden host (a closed popover or dock) or a detached one stays silent (ST-D9). */
  private canAnnounce(): boolean {
    return this.host.isConnected && this.host.getClientRects().length > 0;
  }

  private announcementText(): string {
    const trend = this.safeTrend;
    return composeStatAnnouncement({
      label: this.label,
      value: text(this.value),
      unit: this.unit,
      trendWord: trend === undefined ? '' : this.directionWord(trend),
      delta: this.delta,
      emptyLabel: this.emptyText,
    });
  }

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  private get safeSize(): StatSize {
    return isStatSize(this.size) ? this.size : STAT_SIZE.medium;
  }

  private get safeIntent(): StatIntent {
    return isStatIntent(this.intent) ? this.intent : STAT_INTENT.neutral;
  }

  private get safeTrend(): StatTrend | undefined {
    return isStatTrend(this.trend) ? this.trend : undefined;
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-stat:${key}`, `[au-stat] ${message}`);
  }

  private warnAboutProperties(): void {
    if (text(this.label) === '') {
      this.warn(
        'missing-label',
        'Missing label: the term of the description list is empty. Set the label attribute.',
      );
    }
    if (!isStatSize(this.size)) {
      this.warn(
        'size',
        `Unsupported size ${JSON.stringify(this.size)}; it renders "medium". Use "small", "medium" or "large".`,
      );
    }
    if (this.isSet(this.trend) && !isStatTrend(this.trend)) {
      this.warn(
        'trend',
        `Unsupported trend ${JSON.stringify(this.trend)}; no direction is rendered. Use "up", "down" or "flat".`,
      );
    }
    if (!isStatIntent(this.intent)) {
      this.warn(
        'intent',
        `Unsupported intent ${JSON.stringify(this.intent)}; it renders "neutral". Use "neutral", "success" or "danger".`,
      );
    }
    if (!isStatLive(this.live)) {
      this.warn(
        'live',
        `Unsupported live ${JSON.stringify(this.live)}; it renders "off", so nothing is announced. Use "off" or "polite".`,
      );
    }
  }

  /** A trend of `undefined`, `null` or a blank string means "no direction", not a mistake. */
  private isSet(value: unknown): boolean {
    return value !== undefined && value !== null && text(value) !== '';
  }

  /** The visually hidden direction word, with the default when the label is blank. */
  private directionWord(trend: StatTrend): string {
    const labels = {
      up: [this.upLabel, STAT_DEFAULT_LABELS.up],
      down: [this.downLabel, STAT_DEFAULT_LABELS.down],
      flat: [this.flatLabel, STAT_DEFAULT_LABELS.flat],
    } as const;
    const [custom, fallback] = labels[trend];
    return text(custom) || fallback;
  }

  private get emptyText(): string {
    return text(this.emptyLabel) || STAT_DEFAULT_LABELS.empty;
  }

  /** An element assigned to `description`. Text cannot be assigned to a named slot. */
  private measureDescription(): void {
    this.described = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'description',
    );
  }

  private handleDescriptionChange = (): void => {
    this.measureDescription();
  };

  private renderValue(value: string, unit: string) {
    if (value === '') {
      return (
        <dd part="value" class="stat__value">
          <span part="number" class="stat__number" aria-hidden="true">
            {EMPTY_DASH}
          </span>
          <span class="stat__visually-hidden">{this.emptyText}</span>
        </dd>
      );
    }
    return (
      <dd part="value" class="stat__value">
        <span part="number" class="stat__number">
          {value}
        </span>
        {unit !== '' && ' '}
        {unit !== '' && (
          <span part="unit" class="stat__unit">
            {unit}
          </span>
        )}
      </dd>
    );
  }

  private renderDelta(trend: StatTrend | undefined, delta: string) {
    if (delta === '' && trend === undefined) return null;
    return (
      <dd part="delta" class="stat__delta">
        {trend !== undefined && (
          <au-icon
            part="trend-icon"
            class="stat__trend-icon"
            icon={STAT_TREND_ICON[trend]}
            decorative
          />
        )}
        {trend !== undefined && (
          <span part="trend-label" class="stat__visually-hidden">
            {this.directionWord(trend)}
          </span>
        )}
        {trend !== undefined && delta !== '' && ' '}
        {delta !== '' && (
          <span part="delta-text" class="stat__delta-text">
            {delta}
          </span>
        )}
      </dd>
    );
  }

  render() {
    const trend = this.safeTrend;
    const description = <slot name="description" onSlotchange={this.handleDescriptionChange} />;

    return (
      <Host>
        <dl part="base" class={`stat stat--${this.safeSize} stat--intent-${this.safeIntent}`}>
          <div part="group" class="stat__group">
            <dt part="label" class="stat__label">
              <span part="start" class="stat__start">
                <slot name="start" />
              </span>
              {text(this.label)}
            </dt>
            {this.renderValue(text(this.value), text(this.unit))}
            {this.renderDelta(trend, text(this.delta))}
            {this.described && (
              <dd part="description" class="stat__description">
                {description}
              </dd>
            )}
          </div>
        </dl>
        {!this.described && <span hidden>{description}</span>}
      </Host>
    );
  }
}
