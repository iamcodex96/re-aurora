// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { detectKbdPlatform } from '../../src/components/data-display/au-kbd/internal/platform';

describe('Given detectKbdPlatform (spec phase5-step9-kbd, KD-D3)', () => {
  it('AC-9.KBU3 When userAgentData reports macOS or iOS, Then the platform is apple', () => {
    expect(detectKbdPlatform({ userAgentData: { platform: 'macOS' } })).toBe('apple');
    expect(detectKbdPlatform({ userAgentData: { platform: 'iOS' } })).toBe('apple');
  });

  it('AC-9.KBU3 When userAgentData and navigator.platform disagree, Then userAgentData wins', () => {
    expect(
      detectKbdPlatform({ userAgentData: { platform: 'Windows' }, platform: 'MacIntel' }),
    ).toBe('other');
  });

  it('AC-9.KBU3 When only navigator.platform is known, Then Mac, iPhone and iPad give apple', () => {
    expect(detectKbdPlatform({ platform: 'MacIntel' })).toBe('apple');
    expect(detectKbdPlatform({ platform: 'iPhone' })).toBe('apple');
    expect(detectKbdPlatform({ platform: 'iPad' })).toBe('apple');
  });

  it('AC-9.KBU3 When the platform is not Apple or unknown, Then it is other', () => {
    expect(detectKbdPlatform({ platform: 'Win32' })).toBe('other');
    expect(detectKbdPlatform({ platform: 'Linux x86_64' })).toBe('other');
    expect(detectKbdPlatform({})).toBe('other');
  });

  it('AC-9.KBU3 When there is no navigator, Then it is other', () => {
    expect(detectKbdPlatform(undefined)).toBe('other');
  });
});
