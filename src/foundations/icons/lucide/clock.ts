import { Clock } from '@lucide/icons';
import { ICONS } from '../icon.constants.js';
import type { IconRegistration } from '../icon.types.js';

export const clock = {
  name: ICONS.outline.clock,
  data: Clock,
} satisfies IconRegistration;
