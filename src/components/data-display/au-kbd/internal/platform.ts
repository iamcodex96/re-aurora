import { KBD_PLATFORM, type KbdResolvedPlatform } from '../au-kbd.constants';

/** The part of `navigator` this reads, so a test can pass a plain object. */
export interface KbdNavigatorLike {
  userAgentData?: { platform?: string } | undefined;
  platform?: string | undefined;
}

const APPLE_UA_DATA = /^(macos|ios)$/i;
const APPLE_PLATFORM = /^(Mac|iPhone|iPad|iPod)/i;

/**
 * Resolve `auto` (KD-D3). Pure. A non-blank `userAgentData.platform` decides alone; otherwise
 * `navigator.platform` (iPadOS reports `MacIntel`). With no navigator (SSR, a Node test) it is `other`.
 */
export function detectKbdPlatform(
  navigatorLike: KbdNavigatorLike | undefined,
): KbdResolvedPlatform {
  if (!navigatorLike) return KBD_PLATFORM.other;
  const hinted = navigatorLike.userAgentData?.platform;
  if (typeof hinted === 'string' && hinted.trim() !== '') {
    return APPLE_UA_DATA.test(hinted.trim()) ? KBD_PLATFORM.apple : KBD_PLATFORM.other;
  }
  const legacy = navigatorLike.platform;
  return typeof legacy === 'string' && APPLE_PLATFORM.test(legacy.trim())
    ? KBD_PLATFORM.apple
    : KBD_PLATFORM.other;
}
