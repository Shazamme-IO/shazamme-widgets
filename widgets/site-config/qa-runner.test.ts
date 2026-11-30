// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QA_PROBE_VERSION } from './qa-limits';
import { runProbe, FRAME_QUERY, type RunnerEnv } from './qa-runner';
import { goodPayload } from './qa-test-helpers';
import type { QaPayload } from './qa-types';

const payload = goodPayload({ pages: ['/', '/jobs'], widths: [768, 320] }) as unknown as QaPayload;
const clean = { faults: [], exempt: { carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 }, buttons: { total: 2, failing: 0 } };

function env(over: Partial<RunnerEnv> = {}) {
  const posted: { msg: any; origin: string }[] = [];
  const remove = vi.fn();
  const urls: string[] = [];
  const e: RunnerEnv = {
    doc: document,
    opener: { postMessage: (msg, origin) => posted.push({ msg, origin }) },
    openFrame: vi.fn((url: string) => {
      urls.push(url);
      return Promise.resolve({ ctx: { doc: document, win: window }, remove });
    }),
    measure: vi.fn(() => clean),
    settle: () => Promise.resolve(),
    ...over,
  };
  return { e, posted, remove, urls };
}

beforeEach(() => {
  document.body.innerHTML = '';
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

describe('runProbe', () => {
  it('posts one page message per page then done, only to the payload origin', async () => {
    const { e, posted, remove, urls } = env();
    await runProbe(payload, e);
    expect(posted.map((p) => p.msg.type)).toEqual(['shz-qa-page', 'shz-qa-page', 'shz-qa-done']);
    expect(posted.every((p) => p.origin === 'https://mcp.shazamme.com')).toBe(true);
    expect(posted[0].msg).toMatchObject({ v: 1, run: payload.run, token: payload.token, probe: QA_PROBE_VERSION, page: '/' });
    expect(posted[0].msg.widths.map((w: any) => w.width)).toEqual([768, 320]);
    expect(posted[2].msg.errors).toEqual([]);
    expect(urls[0]).toBe(`https://web.shazamme.com/site/abc123/${FRAME_QUERY}`);
    expect(urls).toContain(`https://web.shazamme.com/site/abc123/jobs${FRAME_QUERY}`);
    expect(remove).toHaveBeenCalledTimes(4);
  });

  it('shows progress, then the done message', async () => {
    let seen = '';
    const { e } = env({
      measure: vi.fn(() => {
        seen ||= document.getElementById('shz-qa-status')!.textContent ?? '';
        return clean;
      }),
    });
    await runProbe(payload, e);
    expect(seen).toBe('Checking page 1 of 2 at 768px');
    expect(document.getElementById('shz-qa-status')!.textContent).toBe('Done, you can close this window');
  });

  it('leaves a width out and names it in errors when a page fails to load', async () => {
    let n = 0;
    const { e, posted } = env({
      openFrame: vi.fn(() => (++n === 2 ? Promise.reject(new Error('load timeout')) : Promise.resolve({ ctx: { doc: document, win: window }, remove: () => {} }))),
    });
    await runProbe(payload, e);
    expect(posted[0].msg.widths.map((w: any) => w.width)).toEqual([768]);
    expect(posted[2].msg.errors).toEqual(['/ at 320px: load timeout']);
  });

  it('records a measuring crash as an error and still removes the frame', async () => {
    const { e, posted, remove } = env({
      measure: vi.fn(() => {
        throw new Error('boom');
      }),
    });
    await runProbe(payload, e);
    expect(posted[2].msg.errors).toHaveLength(4);
    expect(remove).toHaveBeenCalledTimes(4);
  });

  it('stops quietly when the opener window was closed', async () => {
    const { e, posted } = env();
    (e.opener as { closed?: boolean }).closed = true;
    await runProbe(payload, e);
    expect(posted).toEqual([]);
  });

  it('truncates a page with more than 200 faults', async () => {
    const many = Array.from({ length: 260 }, () => ({ rule: 'RQA-T', element: 'a', detail: 'b' }));
    const { e, posted } = env({ measure: vi.fn(() => ({ ...clean, faults: many })) });
    await runProbe(payload, e);
    expect(posted[0].msg.widths[0].faults).toHaveLength(201);
    expect(posted[0].msg.widths[0].faults[200].rule).toBe('RQA-TRUNCATED');
  });
});
