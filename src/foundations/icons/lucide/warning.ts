import { TriangleAlert } from '@lucide/icons';
import { ICONS } from '../icon.constants.js';
import type { IconRegistration } from '../icon.types.js';

export const warning = {
  name: ICONS.outline.warning,
  data: TriangleAlert,
} satisfies IconRegistration;
