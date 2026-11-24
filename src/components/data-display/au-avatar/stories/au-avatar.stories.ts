import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { AVATAR_LOADING, AVATAR_SHAPE, AVATAR_SIZE } from '../au-avatar.constants';
import './au-avatar.stories.scss';

interface AvatarStoryArgs {
  label: string;
  src: string;
  initials: string;
  icon: string;
  size: (typeof AVATAR_SIZE)[keyof typeof AVATAR_SIZE];
  shape: (typeof AVATAR_SHAPE)[keyof typeof AVATAR_SHAPE];
  loading: (typeof AVATAR_LOADING)[keyof typeof AVATAR_LOADING];
  decorative: boolean;
}

/** A tiny inline picture (a data URL), so the stories need no network and no asset import. */
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d8bd6"/><stop offset="1" stop-color="#2f4f8f"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="25" r="11" fill="#f1f4fb"/><path d="M10 64c2-15 12-23 22-23s20 8 22 23z" fill="#f1f4fb"/></svg>',
)}`;

/** An address that does not exist, so the image fails and the initials show. */
const MISSING = '/__aurora-missing-avatar.png';

const meta = {
  title: 'Data Display/Avatar',
  argTypes: {
    label: { control: 'text' },
    src: { control: 'text' },
    initials: { control: 'text' },
    icon: { control: 'select', options: ['user-round', 'bot', 'users', 'building'] },
    size: { control: 'inline-radio', options: Object.values(AVATAR_SIZE) },
    shape: { control: 'inline-radio', options: Object.values(AVATAR_SHAPE) },
    loading: { control: 'inline-radio', options: Object.values(AVATAR_LOADING) },
    decorative: { control: 'boolean' },
  },
  args: {
    label: 'Ada Lovelace',
    src: PICTURE,
    initials: '',
    icon: 'user-round',
    size: AVATAR_SIZE.large,
    shape: AVATAR_SHAPE.circle,
    loading: AVATAR_LOADING.eager,
    decorative: false,
  },
  render: (args: AvatarStoryArgs) => html`
    <div class="avatar-story-stage">
      <au-avatar
        .label=${args.label}
        .src=${args.src}
        .initials=${args.initials}
        .icon=${args.icon}
        .size=${args.size}
        .shape=${args.shape}
        .loading=${args.loading}
        .decorative=${args.decorative}
      ></au-avatar>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A person or entity picture with a fallback chain (image, initials, icon). A named avatar is one image with the label as its name; a decorative one is hidden. There is no avatar-group component: the Usage story shows the stack recipe.',
      },
    },
  },
} satisfies Meta<AvatarStoryArgs>;

export default meta;
type Story = StoryObj<AvatarStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="avatar-story-grid">
      <section class="avatar-story-cell" data-variant="image">
        <p class="avatar-story__caption">Image</p>
        <au-avatar label="Ada Lovelace" src=${PICTURE} loading="eager"></au-avatar>
      </section>
      <section class="avatar-story-cell" data-variant="initials">
        <p class="avatar-story__caption">Initials from the label</p>
        <au-avatar label="Grace Hopper"></au-avatar>
      </section>
      <section class="avatar-story-cell" data-variant="explicit-initials">
        <p class="avatar-story__caption">Explicit initials</p>
        <au-avatar initials="+3" label="3 more people"></au-avatar>
      </section>
      <section class="avatar-story-cell" data-variant="icon">
        <p class="avatar-story__caption">Icon fallback</p>
        <div class="avatar-story-row">
          <au-avatar decorative></au-avatar>
          <au-avatar decorative icon="bot"></au-avatar>
        </div>
      </section>
      <section class="avatar-story-cell" data-variant="sizes">
        <p class="avatar-story__caption">Sizes</p>
        <div class="avatar-story-row">
          <au-avatar label="Ada Lovelace" size="extraSmall"></au-avatar>
          <au-avatar label="Ada Lovelace" size="small"></au-avatar>
          <au-avatar label="Ada Lovelace" size="medium"></au-avatar>
          <au-avatar label="Ada Lovelace" size="large"></au-avatar>
          <au-avatar label="Ada Lovelace" size="extraLarge"></au-avatar>
        </div>
      </section>
      <section class="avatar-story-cell" data-variant="shapes">
        <p class="avatar-story__caption">Shapes</p>
        <div class="avatar-story-row">
          <au-avatar label="Aurora Labs" shape="circle"></au-avatar>
          <au-avatar label="Aurora Labs" shape="square"></au-avatar>
        </div>
      </section>
      <section class="avatar-story-cell" data-variant="broken-image">
        <p class="avatar-story__caption">Image that fails: the initials stay</p>
        <au-avatar label="Alan Turing" src=${MISSING} loading="eager"></au-avatar>
      </section>
      <section class="avatar-story-cell" data-variant="decorative">
        <p class="avatar-story__caption">Decorative (hidden from assistive technology)</p>
        <au-avatar decorative label="Katherine Johnson"></au-avatar>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="avatar-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

/** The stack recipe: a list in a flex row, faces overlapping toward the inline start, "+N" as a named avatar. */
const groupRecipe = () => html`
  <ul class="avatar-usage__group" data-recipe>
    <li><au-avatar label="Ada Lovelace"></au-avatar></li>
    <li><au-avatar label="Grace Hopper"></au-avatar></li>
    <li><au-avatar label="Alan Turing"></au-avatar></li>
    <li><au-avatar initials="+3" label="3 more people"></au-avatar></li>
  </ul>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="avatar-usage">
      <header class="avatar-usage__intro">
        <p class="avatar-usage__eyebrow">DATA DISPLAY / AVATAR</p>
        <h1>Using avatars</h1>
        <p>
          <code>au-avatar</code> shows who or what something belongs to: an image, else initials,
          else an icon. The <code>label</code> is the name; with <code>decorative</code> the avatar
          is hidden from assistive technology.
        </p>
      </header>

      <section class="avatar-usage__section" data-section="image">
        ${usageHeading(
          '01 / IMAGE',
          'Image',
          html`<code>src</code> loads a picture over the fallback. The image always has
            <code>alt=""</code>: the avatar is one image named by <code>label</code>.
            <code>image-state</code> on the host reports <code>loading</code>,
            <code>loaded</code> or <code>error</code>.`,
        )}
        <div class="avatar-usage__sample">
          <au-avatar label="Ada Lovelace" size="large" src=${PICTURE} loading="eager"></au-avatar>
          <code>label="Ada Lovelace" src="…"</code>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="initials">
        ${usageHeading(
          '02 / INITIALS',
          'Initials',
          html`Without an image, initials come from <code>initials</code> (kept as written, at most
            three characters) or are derived from <code>label</code>: the first letter of the first
            and last word. A single word gives one letter.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace"></au-avatar><code>label="Ada Lovelace" → AL</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Plato"></au-avatar><code>label="Plato" → P</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace" initials="X"></au-avatar><code>initials="X"</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="icon">
        ${usageHeading(
          '03 / ICON',
          'Icon fallback',
          html`With neither an image nor initials, the <code>icon</code> shows (default
            <code>user-round</code>). Add <code>decorative</code> or a label whose first letters are
            not letters or numbers.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar decorative></au-avatar><code>decorative</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar decorative icon="bot"></au-avatar><code>icon="bot"</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="sizes">
        ${usageHeading(
          '04 / SIZES',
          'Sizes',
          html`Five presets: 24, 32, 40 (default), 48 and 64 px.
            <code>--aurora-avatar-size</code> overrides any of them.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace" size="extraSmall"></au-avatar><code>extraSmall 24</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace" size="small"></au-avatar><code>small 32</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace"></au-avatar><code>medium 40</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace" size="large"></au-avatar><code>large 48</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace" size="extraLarge"></au-avatar><code>extraLarge 64</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar
              label="Ada Lovelace"
              size="small"
              style="--aurora-avatar-size: 72px"
            ></au-avatar
            ><code>--aurora-avatar-size: 72px</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="shape">
        ${usageHeading(
          '05 / SHAPE',
          'Circle or square',
          html`<code>circle</code> (default) suits people; <code>square</code> uses
            <code>--aurora-avatar-radius</code> (default <code>--aurora-radius-md</code>) and suits
            organizations and bots.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar label="Aurora Labs"></au-avatar><code>shape="circle"</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar label="Aurora Labs" shape="square"></au-avatar><code>shape="square"</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="decorative">
        ${usageHeading(
          '06 / NAMED OR DECORATIVE',
          'Named or decorative',
          html`A named avatar is one <code>image</code> with the label as its name. Beside a visible
            name, set <code>decorative</code> so the name is not read twice. An avatar with no label
            and no <code>decorative</code> is hidden too and logs one warning.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar label="Ada Lovelace"></au-avatar><code>label="Ada Lovelace"</code>
          </div>
          <div class="avatar-usage__sample avatar-usage__byline">
            <div class="avatar-usage__byline-row">
              <au-avatar decorative label="Ada Lovelace"></au-avatar> <span>Ada Lovelace</span>
            </div>
            <code>decorative, next to the visible name</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="fallback">
        ${usageHeading(
          '07 / FALLBACK CHAIN',
          'What shows, in order',
          html`The loaded image, else the initials, else the icon. The fallback is drawn underneath
          while the image loads, so there is never an empty circle. A failed image leaves the
          initials in place.`,
        )}
        <div class="avatar-usage__row">
          <div class="avatar-usage__sample">
            <au-avatar label="Alan Turing" src=${MISSING} loading="eager"></au-avatar
            ><code>src fails → initials</code>
          </div>
          <div class="avatar-usage__sample">
            <au-avatar decorative src=${MISSING} loading="eager"></au-avatar
            ><code>src fails, no initials → icon</code>
          </div>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="group-recipe">
        ${usageHeading(
          '08 / GROUP RECIPE',
          'Stack, ring and "+N"',
          html`There is no avatar-group component yet. A list in a flex row with a negative
            <code>margin-inline-start</code> stacks the faces (toward the inline start, so it
            mirrors in right-to-left), <code>--aurora-avatar-ring-width</code> and
            <code>--aurora-avatar-ring-color</code> separate them, and the overflow is an avatar
            with <code>initials="+3"</code> and a localizable <code>label</code>.`,
        )}
        <div class="avatar-usage__sample">
          ${groupRecipe()}
          <code>ul &gt; li + li { margin-inline-start: -0.75rem }</code>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="rtl">
        ${usageHeading(
          '09 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`Initials are text and are not reordered. The group overlaps toward the inline start,
          which is the right in a right-to-left page.`,
        )}
        <div class="avatar-usage__sample">
          <div dir="rtl" class="avatar-usage__rtl">
            <ul class="avatar-usage__group">
              <li><au-avatar label="Ada Lovelace"></au-avatar></li>
              <li><au-avatar label="Grace Hopper"></au-avatar></li>
              <li><au-avatar initials="+3" label="3 more people"></au-avatar></li>
            </ul>
          </div>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="avatar-usage__section" data-section="theming">
        ${usageHeading(
          '10 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-avatar-*</code> property with a fallback to a
            semantic token. The default background is the opaque canvas, so initials keep their
            contrast.`,
        )}
        <div class="avatar-usage__sample">
          <au-avatar label="Ada Lovelace" size="large" class="avatar-usage__themed"></au-avatar>
          <code
            >--aurora-avatar-background, --aurora-avatar-color, --aurora-avatar-border-color</code
          >
        </div>
      </section>
    </main>
  `,
};
