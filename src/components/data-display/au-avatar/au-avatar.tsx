import { Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import type { IconName } from '../../../foundations/icons/icon.constants';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  AVATAR_DEFAULT_ICON,
  AVATAR_LOADING,
  AVATAR_SHAPE,
  AVATAR_SIZE,
  isAvatarLoading,
  isAvatarShape,
  isAvatarSize,
} from './au-avatar.constants';
import type { AvatarLoading, AvatarShape, AvatarSize } from './au-avatar.types';
import { deriveInitials, normalizeInitials } from './internal/initials';

type ImageState = 'loading' | 'loaded' | 'error';

/** The class suffix of a size (`extraLarge` is `extra-large`). */
const SIZE_CLASS: Record<AvatarSize, string> = {
  extraSmall: 'extra-small',
  small: 'small',
  medium: 'medium',
  large: 'large',
  extraLarge: 'extra-large',
};

/** A trimmed string, `''` for anything else. */
const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

@Component({
  tag: 'au-avatar',
  styleUrl: 'au-avatar.scss',
  shadow: true,
})
export class AuAvatar {
  @Element() host!: HTMLElement;

  /** Image address. Trimmed; blank means no image. */
  @Prop() src?: string;

  /** The accessible name and the source of the derived initials. Trimmed. */
  @Prop() label?: string;

  /** Explicit initials: trimmed, at most three graphemes, kept as written. Blank falls back to the label. */
  @Prop() initials?: string;

  /** Fallback icon when there is neither an image nor initials. */
  @Prop() icon: IconName = AVATAR_DEFAULT_ICON;

  /** Removes the name and hides the avatar. For an avatar beside a visible name. */
  @Prop({ reflect: true }) decorative = false;

  /** Preset size. Unsupported values render `medium` and warn once. */
  @Prop({ reflect: true }) size: AvatarSize = AVATAR_SIZE.medium;

  /** Shape. Unsupported values render `circle` and warn once. */
  @Prop({ reflect: true }) shape: AvatarShape = AVATAR_SHAPE.circle;

  /** How the image is loaded. Unsupported values render `lazy`. */
  @Prop() loading: AvatarLoading = AVATAR_LOADING.lazy;

  /** The state of the current image (the host's `image-state` attribute, with a non-blank `src`). */
  @State() private imageState: ImageState = 'loading';

  private imageElement: HTMLImageElement | undefined;
  private loaded = false;

  @Watch('src')
  onSrcChange(next: unknown, previous: unknown): void {
    if (trimmed(next) !== trimmed(previous)) this.imageState = 'loading';
  }

  connectedCallback(): void {
    if (this.loaded) this.classifySettledImage();
  }

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.classifySettledImage();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-avatar:${key}`, `[au-avatar] ${message}`);
  }

  private warnAboutProperties(): void {
    if (trimmed(this.label) === '' && !this.decorative) {
      this.warn(
        'unnamed',
        'This avatar has no "label" and is not "decorative", so it is hidden from assistive technology. Set "label" to the name, or "decorative" when the name is next to it.',
      );
    }
    if (!isAvatarSize(this.size)) {
      this.warn(
        'size',
        `Unsupported size ${JSON.stringify(this.size)}; it renders "medium". Use "extraSmall", "small", "medium", "large" or "extraLarge".`,
      );
    }
    if (!isAvatarShape(this.shape)) {
      this.warn(
        'shape',
        `Unsupported shape ${JSON.stringify(this.shape)}; it renders "circle". Use "circle" or "square".`,
      );
    }
  }

  /**
   * An image that settled before the listeners ran (prerender, hydration, a moved element) never
   * fires an event the component can see. A deferred lazy image is not `complete`, so it stays loading.
   */
  private classifySettledImage(): void {
    const image = this.imageElement;
    if (!image || this.imageState !== 'loading' || !image.complete) return;
    this.imageState = image.naturalWidth > 0 ? 'loaded' : 'error';
  }

  private handleLoad = (): void => {
    this.imageState = 'loaded';
  };

  private handleError = (): void => {
    this.imageState = 'error';
  };

  render() {
    const label = trimmed(this.label);
    const named = !this.decorative && label !== '';
    const src = trimmed(this.src);
    const showImage = src !== '' && this.imageState !== 'error';
    const initials = normalizeInitials(this.initials) || deriveInitials(label);
    const size = isAvatarSize(this.size) ? this.size : AVATAR_SIZE.medium;
    const shape = isAvatarShape(this.shape) ? this.shape : AVATAR_SHAPE.circle;
    const icon = trimmed(this.icon) === '' ? AVATAR_DEFAULT_ICON : this.icon;

    return (
      <Host {...(src !== '' ? { 'image-state': this.imageState } : {})}>
        <span
          part="base"
          class={`avatar avatar--size-${SIZE_CLASS[size]} avatar--shape-${shape}`}
          {...(named ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' })}
        >
          {initials !== '' ? (
            <span part="initials" class="avatar__initials" aria-hidden="true">
              {initials}
            </span>
          ) : (
            <au-icon part="icon" class="avatar__icon" icon={icon} decorative />
          )}
          {showImage && (
            <img
              part="image"
              class="avatar__image"
              alt=""
              src={src}
              loading={isAvatarLoading(this.loading) ? this.loading : AVATAR_LOADING.lazy}
              decoding="async"
              ref={(element) => {
                this.imageElement = element;
              }}
              onLoad={this.handleLoad}
              onError={this.handleError}
            />
          )}
        </span>
      </Host>
    );
  }
}
