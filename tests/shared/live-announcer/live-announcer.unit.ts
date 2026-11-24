// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_SETTLE,
} from '../../../src/shared/live-announcer/announce-timing';
import { LIVE_ANNOUNCER_KEY, announce, disposeAnnouncer } from '../../../src/shared/live-announcer';
import { announcerHost, announcerText, recordAnnouncements } from '../../helpers/live-announcer';

const registry = (doc: Document): unknown =>
  (doc as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  disposeAnnouncer(document);
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('Given the document announcer', () => {
  it('AC-6.F18 When announce is called without an announcer, Then one host with a status and an alert element is created as the last child of body', () => {
    document.body.append(document.createElement('main'));
    announce('Copied');

    const hosts = document.querySelectorAll('[data-aurora-live-announcer]');
    expect(hosts).toHaveLength(1);
    const host = hosts[0] as HTMLElement;
    expect(document.body.lastElementChild).toBe(host);
    expect(host.shadowRoot?.mode).toBe('open');
    expect(host.shadowRoot?.querySelectorAll('[role="status"][aria-atomic="true"]')).toHaveLength(
      1,
    );
    expect(host.shadowRoot?.querySelectorAll('[role="alert"][aria-atomic="true"]')).toHaveLength(1);
    expect(host.shadowRoot?.children).toHaveLength(2);
    expect(host.shadowRoot?.querySelector('[aria-live]')).toBeNull();
    expect(host.hasAttribute('aria-live')).toBe(false);
    expect(host.hasAttribute('aria-hidden')).toBe(false);
    const style = host.getAttribute('style') ?? '';
    expect(style).toContain('position: fixed');
    expect(style).toContain('clip-path: inset(50%)');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'polite')).toBe('Copied');
    expect(announcerText(document, 'assertive')).toBe('');
  });

  it('AC-6.F18 When the politeness is assertive the alert gets the text, and when it is unknown the status does', () => {
    announce('Failed', { politeness: 'assertive' });
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'assertive')).toBe('Failed');
    expect(announcerText(document, 'polite')).toBe('');

    announce('Loud', { politeness: 'loud' as never });
    vi.advanceTimersByTime(5_000);
    expect(announcerText(document, 'polite')).toBe('Loud');
  });

  it('AC-6.F19 When announce is called twice, Then there is one host and the registry holds announce and dispose', () => {
    announce('one');
    announce('two');
    expect(document.querySelectorAll('[data-aurora-live-announcer]')).toHaveLength(1);
    const entry = registry(document) as { announce: unknown; dispose: unknown };
    expect(Symbol.for('@re-code/aurora/live-announcer@1')).toBe(LIVE_ANNOUNCER_KEY);
    expect(typeof entry.announce).toBe('function');
    expect(typeof entry.dispose).toBe('function');
  });

  it('AC-6.F19 When another bundle already registered an announcer, Then announce delegates to it and creates no host', () => {
    const fake = { announce: vi.fn(), dispose: vi.fn() };
    (document as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY] = fake;
    announce('x', { key: 'k' });
    expect(fake.announce).toHaveBeenCalledWith('x', { key: 'k' });
    expect(announcerHost(document)).toBeNull();
    delete (document as unknown as Record<symbol, unknown>)[LIVE_ANNOUNCER_KEY];
  });

  it('AC-6.F20 When the text is blank or not a string, Then nothing is created', () => {
    announce('');
    announce('   ');
    announce(undefined as never);
    expect(announcerHost(document)).toBeNull();
    expect(registry(document)).toBeUndefined();
  });

  it('AC-6.F20 When the text has surrounding whitespace, Then the trimmed text is written', () => {
    announce('  Saved  ');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'polite')).toBe('Saved');
  });

  it('AC-6.F20 When a polite text with a key is pending and an assertive text has the same key, Then only the alert receives a text', async () => {
    const recorder = recordAnnouncements(document);
    announce('Polite', { key: 'k' });
    announce('Assertive', { key: 'k', politeness: 'assertive' });
    // The recorder attaches to the lazily created host in a microtask, before any write is due.
    await Promise.resolve();
    vi.advanceTimersByTime(10_000);
    await Promise.resolve();
    expect(recorder.records.map(({ text, politeness }) => [text, politeness])).toEqual([
      ['Assertive', 'assertive'],
    ]);
    recorder.stop();
  });

  it('AC-6.F21 When the host is removed with a text pending, Then it is appended again, the text is written settle plus gap after that, and nothing is dropped', () => {
    announce('Kept');
    vi.advanceTimersByTime(100);
    announcerHost(document)?.remove();
    expect(announcerHost(document)).toBeNull();

    // The write attempt at ANNOUNCE_SETTLE re-appends the host and restarts the settle delay.
    vi.advanceTimersByTime(ANNOUNCE_SETTLE - 100);
    expect(announcerHost(document)?.parentElement).toBe(document.body);
    expect(announcerText(document, 'polite')).toBe('');
    const reappended = Date.now();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP - 1);
    expect(announcerText(document, 'polite')).toBe('');
    vi.advanceTimersByTime(1);
    expect(announcerText(document, 'polite')).toBe('Kept');
    expect(Date.now() - reappended).toBe(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
  });

  it('AC-6.F21 When disposeAnnouncer is called with a text pending, Then the host and the registry entry are gone, nothing is written, and the next announce starts fresh', () => {
    announce('Dropped');
    const first = announcerHost(document);
    disposeAnnouncer(document);
    expect(announcerHost(document)).toBeNull();
    expect(registry(document)).toBeUndefined();
    vi.advanceTimersByTime(ANNOUNCE_CLEAR + 5_000);
    expect(first?.shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('');

    announce('Fresh');
    const second = announcerHost(document);
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(document, 'polite')).toBe('Fresh');
  });
});

describe('Given a document whose body is missing', () => {
  it('AC-6.F22 When announce runs without a body, Then nothing is created, and at DOMContentLoaded the host is created in the new body and the text is written', () => {
    const doc = document.implementation.createHTMLDocument('');
    doc.body.remove();
    expect(doc.body).toBeNull();

    expect(() => announce('x', {}, doc)).not.toThrow();
    expect(doc.querySelector('[data-aurora-live-announcer]')).toBeNull();

    const body = doc.createElement('body');
    doc.documentElement.append(body);
    const loaded = doc.createEvent('Event');
    loaded.initEvent('DOMContentLoaded', false, false);
    doc.dispatchEvent(loaded);
    const host = doc.querySelector('[data-aurora-live-announcer]') as HTMLElement | null;
    expect(host?.parentElement).toBe(body);

    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announcerText(doc, 'polite')).toBe('x');
    disposeAnnouncer(doc);
  });
});
