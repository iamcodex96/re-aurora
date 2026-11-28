// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_SETTLE,
} from '../../../src/shared/live-announcer/announce-timing';
import {
  LIVE_ANNOUNCER_KEY,
  announce,
  cancelAnnouncement,
  disposeAnnouncer,
} from '../../../src/shared/live-announcer';
import { announcerHost, announcerText } from '../../helpers/live-announcer';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  disposeAnnouncer(document);
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('Given cancelAnnouncement', () => {
  it('AC-8.AN6 When a pending polite text and a pending assertive text are cancelled by key, Then neither is written', () => {
    announce('Saving', { key: 'k' });
    announce('Failed', { key: 'j', politeness: 'assertive' });
    cancelAnnouncement('k');
    cancelAnnouncement('j');

    vi.advanceTimersByTime(20_000);

    expect(announcerText(document, 'polite')).toBe('');
    expect(announcerText(document, 'assertive')).toBe('');
  });

  it('AC-8.AN6 When another key is cancelled, Then a pending text with a different key is still written', () => {
    announce('Saving', { key: 'k' });
    cancelAnnouncement('other');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);

    expect(announcerText(document, 'polite')).toBe('Saving');
  });

  it('AC-8.AN6 When a text was already written, Then cancelling its key does not clear it', () => {
    announce('Saving', { key: 'k' });
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'polite')).toBe('Saving');

    cancelAnnouncement('k');
    expect(announcerText(document, 'polite')).toBe('Saving');
    vi.advanceTimersByTime(ANNOUNCE_CLEAR - 1);
    expect(announcerText(document, 'polite')).toBe('Saving');
  });

  it('AC-8.AN6 When the key is blank, Then nothing is cancelled', () => {
    announce('Saving');
    cancelAnnouncement('');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);

    expect(announcerText(document, 'polite')).toBe('Saving');
  });

  it('AC-8.AN6 When no announcer exists, Then it does nothing and creates no host', () => {
    expect(() => cancelAnnouncement('k')).not.toThrow();
    expect(announcerHost(document)).toBeNull();
    expect((document as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY]).toBeUndefined();
  });

  it('AC-8.AN6 When the registry object of another bundle has no cancel function, Then the call does not throw', () => {
    const fake = { announce: vi.fn(), dispose: vi.fn() };
    (document as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY] = fake;
    expect(() => cancelAnnouncement('k')).not.toThrow();
    expect(fake.announce).not.toHaveBeenCalled();
  });

  it('AC-8.AN6 When the registry object has a cancel function, Then it is called with the key', () => {
    const cancel = vi.fn();
    (document as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY] = {
      announce: vi.fn(),
      dispose: vi.fn(),
      cancel,
    };
    cancelAnnouncement('k');
    expect(cancel).toHaveBeenCalledExactlyOnceWith('k');
  });

  it('AC-8.AN6 When a key is not a string, Then nothing happens', () => {
    announce('Saving', { key: 'k' });
    expect(() => cancelAnnouncement(undefined as unknown as string)).not.toThrow();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'polite')).toBe('Saving');
  });
});
