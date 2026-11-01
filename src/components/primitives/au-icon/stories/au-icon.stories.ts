import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ICONS, ICON_SIZES, registerIcons } from '../../../../foundations/icons/index';
import type { BuiltInIconName, IconSize } from '../../../../foundations/icons/icon.constants';
import { activity } from '../../../../foundations/icons/lucide/activity';
import { arrowDown } from '../../../../foundations/icons/lucide/arrow-down';
import { arrowLeft } from '../../../../foundations/icons/lucide/arrow-left';
import { arrowRight } from '../../../../foundations/icons/lucide/arrow-right';
import { arrowUpRight } from '../../../../foundations/icons/lucide/arrow-up-right';
import { arrowUp } from '../../../../foundations/icons/lucide/arrow-up';
import { bell } from '../../../../foundations/icons/lucide/bell';
import { bookmark } from '../../../../foundations/icons/lucide/bookmark';
import { calendarDays } from '../../../../foundations/icons/lucide/calendar-days';
import { calendar } from '../../../../foundations/icons/lucide/calendar';
import { chartNoAxesCombined } from '../../../../foundations/icons/lucide/chart-no-axes-combined';
import { check } from '../../../../foundations/icons/lucide/check';
import { chevronDown } from '../../../../foundations/icons/lucide/chevron-down';
import { chevronLeft } from '../../../../foundations/icons/lucide/chevron-left';
import { chevronRight } from '../../../../foundations/icons/lucide/chevron-right';
import { chevronUp } from '../../../../foundations/icons/lucide/chevron-up';
import { circleAlert } from '../../../../foundations/icons/lucide/circle-alert';
import { circleCheck } from '../../../../foundations/icons/lucide/circle-check';
import { circleQuestionMark } from '../../../../foundations/icons/lucide/circle-question-mark';
import { circleX } from '../../../../foundations/icons/lucide/circle-x';
import { clock } from '../../../../foundations/icons/lucide/clock';
import { close } from '../../../../foundations/icons/lucide/close';
import { copy } from '../../../../foundations/icons/lucide/copy';
import { creditCard } from '../../../../foundations/icons/lucide/credit-card';
import { download } from '../../../../foundations/icons/lucide/download';
import { edit } from '../../../../foundations/icons/lucide/edit';
import { ellipsisVertical } from '../../../../foundations/icons/lucide/ellipsis-vertical';
import { ellipsis } from '../../../../foundations/icons/lucide/ellipsis';
import { externalLink } from '../../../../foundations/icons/lucide/external-link';
import { eyeOff } from '../../../../foundations/icons/lucide/eye-off';
import { eye } from '../../../../foundations/icons/lucide/eye';
import { fileText } from '../../../../foundations/icons/lucide/file-text';
import { filter } from '../../../../foundations/icons/lucide/filter';
import { globe } from '../../../../foundations/icons/lucide/globe';
import { heart } from '../../../../foundations/icons/lucide/heart';
import { home } from '../../../../foundations/icons/lucide/home';
import { info } from '../../../../foundations/icons/lucide/info';
import { loaderCircle } from '../../../../foundations/icons/lucide/loader-circle';
import { lockOpen } from '../../../../foundations/icons/lucide/lock-open';
import { lock } from '../../../../foundations/icons/lucide/lock';
import { logOut } from '../../../../foundations/icons/lucide/log-out';
import { mail } from '../../../../foundations/icons/lucide/mail';
import { mapPin } from '../../../../foundations/icons/lucide/map-pin';
import { menu } from '../../../../foundations/icons/lucide/menu';
import { minus } from '../../../../foundations/icons/lucide/minus';
import { moon } from '../../../../foundations/icons/lucide/moon';
import { packageIcon } from '../../../../foundations/icons/lucide/package';
import { phone } from '../../../../foundations/icons/lucide/phone';
import { plus } from '../../../../foundations/icons/lucide/plus';
import { refreshCw } from '../../../../foundations/icons/lucide/refresh-cw';
import { search } from '../../../../foundations/icons/lucide/search';
import { send } from '../../../../foundations/icons/lucide/send';
import { settings } from '../../../../foundations/icons/lucide/settings';
import { shieldCheck } from '../../../../foundations/icons/lucide/shield-check';
import { star } from '../../../../foundations/icons/lucide/star';
import { sun } from '../../../../foundations/icons/lucide/sun';
import { trash } from '../../../../foundations/icons/lucide/trash';
import { upload } from '../../../../foundations/icons/lucide/upload';
import { userRound } from '../../../../foundations/icons/lucide/user-round';
import { user } from '../../../../foundations/icons/lucide/user';
import { users } from '../../../../foundations/icons/lucide/users';
import { warning } from '../../../../foundations/icons/lucide/warning';
import { zap } from '../../../../foundations/icons/lucide/zap';

const iconRegistrations = [activity, arrowDown, arrowLeft, arrowRight, arrowUpRight, arrowUp, bell, bookmark, calendarDays, calendar, chartNoAxesCombined, check, chevronDown, chevronLeft, chevronRight, chevronUp, circleAlert, circleCheck, circleQuestionMark, circleX, clock, close, copy, creditCard, download, edit, ellipsisVertical, ellipsis, externalLink, eyeOff, eye, fileText, filter, globe, heart, home, info, loaderCircle, lockOpen, lock, logOut, mail, mapPin, menu, minus, moon, packageIcon, phone, plus, refreshCw, search, send, settings, shieldCheck, star, sun, trash, upload, userRound, user, users, warning, zap];
registerIcons(...iconRegistrations);

interface IconStoryArgs {
  name: BuiltInIconName;
  size: IconSize;
  strokeWidth: number;
  decorative: boolean;
}

const meta = {
  title: 'Primitives/Icon',
  argTypes: {
    name: { control: 'select', options: Object.values(ICONS.outline) },
    size: { control: 'inline-radio', options: Object.values(ICON_SIZES) },
    strokeWidth: { control: { type: 'number', min: 0.5, max: 3, step: 0.25 } },
    decorative: { control: 'boolean' },
  },
  args: {
    name: ICONS.outline.search,
    size: ICON_SIZES.medium,
    strokeWidth: 2,
    decorative: true,
  },
  render: (args: IconStoryArgs) => html`
    <div style="display: flex; align-items: center; gap: 1rem; padding: 2rem;">
      <au-icon
        name=${args.name}
        size=${args.size}
        stroke-width=${args.strokeWidth}
        ?decorative=${args.decorative}
      ></au-icon>
      <code>${args.name}</code>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable inline SVG primitive. Import and register only the Lucide icon data an application uses. Decorative icons are hidden from assistive technology by default; meaningful standalone icons require an accessible name.',
      },
    },
  },
} satisfies Meta<IconStoryArgs>;

export default meta;
type Story = StoryObj<IconStoryArgs>;

export const Playground: Story = {};

export const Catalogue: Story = {
  render: () => html`
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 0.75rem; padding: 1.5rem;">
      ${Object.entries(ICONS.outline).map(([label, name]) => html`
        <div style="display: flex; align-items: center; gap: 0.75rem; min-height: 3.5rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md); padding: 0.75rem;">
          <au-icon name=${name} size=${ICON_SIZES.large} decorative></au-icon>
          <code>${label}</code>
        </div>
      `)}
    </div>
  `,
};

export const AccessibleIcon: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; padding: 2rem;">
      <au-icon name=${ICONS.outline.info} aria-label="Information"></au-icon>
      <span>The icon has an accessible name because it conveys meaning on its own.</span>
    </div>
  `,
};

export const ComposedWithButton: Story = {
  render: () => html`
    <div style="padding: 2rem;">
      <au-button variant="primary">
        <au-icon name=${ICONS.outline.plus} size=${ICON_SIZES.small} decorative></au-icon>
        Create project
      </au-button>
    </div>
  `,
};
