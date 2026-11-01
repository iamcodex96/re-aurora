import { Lock } from '@lucide/icons';
import { ICONS } from '../icon.constants.js';
import type { IconRegistration } from '../icon.types.js';

export const lock = {
  name: ICONS.outline.lock,
  data: Lock,
} satisfies IconRegistration;
