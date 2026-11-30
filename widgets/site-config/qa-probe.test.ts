// @vitest-environment jsdom
// Activation guard: every condition must hold or the probe does nothing at all.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const runProbe = vi.fn(() => Promise.resolve());
vi.mock('./qa-runner', () => ({ runProbe: (...a: unknown[]) => (runProbe as (...x: unknown[]) => unknown)(...a), defaultEnv: () => ({}) }));

import { shazQaProbe } from './qa-probe';
import { encodePayload, goodPayload } from './qa-test-helpers';

function fakeWin(over: { hash?: string; search?: string; opener?: unknown; pathname?: string; origin?: string } = {}) {
  const replaceState = vi.fn();
  const win = {
    location: {
      hash: over.hash ?? encodePayload(goodPayload()),
      search: over.search ?? '?preview=true',
      origin: over.origin ?? 'https://web.shazamme.com',
      pathname: over.pathname ?? '/site/abc123/home',
    },
    opener: 'opener' in over ? over.opener : { postMessage: vi.fn() },
    history: { replaceState },
    document: { body: {}, addEventListener: vi.fn() },
  };
  return { win: win as unknown as Window, replaceState };
}

beforeEach(() => runProbe.mockClear());

describe('shazQaProbe guard', () => {
  it('activates on a valid hash with an opener, clears the hash, and starts the run', () => {
    const { win, replaceState } = fakeWin();
    expect(shazQaProbe(win)).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/site/abc123/home?preview=true');
    expect(runProbe).toHaveBeenCalledTimes(1);
  });

  it('does nothing without the hash', () => {
    const { win, replaceState } = fakeWin({ hash: '' });
    expect(shazQaProbe(win)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    expect(runProbe).not.toHaveBeenCalled();
  });

  it('does nothing without an opener', () => {
    const { win, replaceState } = fakeWin({ opener: null });
    expect(shazQaProbe(win)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    expect(runProbe).not.toHaveBeenCalled();
  });

  it('does nothing inside a QA frame (no recursion)', () => {
    const { win, replaceState } = fakeWin({ search: '?preview=true&shz_qa_frame=1' });
    expect(shazQaProbe(win)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    expect(runProbe).not.toHaveBeenCalled();
  });

  it('does nothing for an origin outside the allowlist', () => {
    const { win, replaceState } = fakeWin({ hash: encodePayload(goodPayload({ origin: 'https://evil.example.com' })) });
    expect(shazQaProbe(win)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    expect(runProbe).not.toHaveBeenCalled();
  });

  it('does nothing for a payload on a different site', () => {
    const { win } = fakeWin({ pathname: '/site/other1/home' });
    expect(shazQaProbe(win)).toBe(false);
    expect(runProbe).not.toHaveBeenCalled();
  });

  it('does nothing for a garbage payload and makes no console noise', () => {
    const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
    const { win, replaceState } = fakeWin({ hash: '#shz-qa=!!!not-base64!!!' });
    expect(shazQaProbe(win)).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
    spies.forEach((s) => {
      expect(s).not.toHaveBeenCalled();
      s.mockRestore();
    });
  });

  it('waits for the body when the document has none yet', () => {
    const { win } = fakeWin();
    (win.document as unknown as { body: unknown }).body = null;
    expect(shazQaProbe(win)).toBe(true);
    expect(runProbe).not.toHaveBeenCalled();
    expect(win.document.addEventListener).toHaveBeenCalledWith('DOMContentLoaded', expect.any(Function), { once: true });
  });
});
