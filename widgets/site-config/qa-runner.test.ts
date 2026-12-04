// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QA_PROBE_VERSION } from './qa-limits';
import {
  BATCH_SIZE,
  DONE_TEXT,
  FRAME_QUERY,
  KEEP_IN_FRONT_TEXT,
  landingProblem,
  OPENER_CLOSED_TEXT,
  RUN_DEADLINE_MS,
  runProbe,
  type RunnerEnv,
} from './qa-runner';
import { goodPayload } from './qa-test-helpers';
import type { QaPayload } from './qa-types';

const payload = goodPayload({ pages: ['/', '/jobs'], widths: [768, 320] }) as unknown as QaPayload;
const clean = {
  faults: [],
  exempt: { carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 },
  listed: { footerSmallTap: 0 },
  buttons: { total: 2, failing: 0 },
};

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
    measureFocus: vi.fn(() => []),
    settle: () => Promise.resolve(),
    now: () => 0,
    inFront: () => true,
    ...over,
  };
  return { e, posted, remove, urls };
}

const status = () => document.getElementById('shz-qa-status')!.textContent;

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
    expect(posted[0].msg.widths[0].listed).toEqual({ footerSmallTap: 0 });
    expect(posted[2].msg.errors).toEqual([]);
    expect(urls[0]).toBe(`https://web.shazamme.com/site/abc123/${FRAME_QUERY}`);
    expect(urls).toContain(`https://web.shazamme.com/site/abc123/jobs${FRAME_QUERY}`);
    expect(remove).toHaveBeenCalledTimes(4);
    expect(status()).toBe(DONE_TEXT);
  });

  it('measures up to three widths of a page at once and shows exactly those widths', async () => {
    const wide = goodPayload({ pages: ['/'], widths: [1920, 1440, 1300, 1200, 1100, 1024, 925] }) as unknown as QaPayload;
    let live = 0;
    let peak = 0;
    const seen: (string | null)[] = [];
    const { e, posted } = env({
      openFrame: vi.fn(async () => {
        seen.push(status());
        live++;
        peak = Math.max(peak, live);
        await Promise.resolve();
        return { ctx: { doc: document, win: window }, remove: () => void live-- };
      }),
    });
    await runProbe(wide, e);
    expect(BATCH_SIZE).toBe(3);
    expect(peak).toBe(3);
    expect(seen).toContain('Checking page 1 of 1 at 1920, 1440, 1300px');
    expect(seen).toContain('Checking page 1 of 1 at 925px');
    expect(posted[0].msg.widths.map((w: any) => w.width)).toEqual([1920, 1440, 1300, 1200, 1100, 1024, 925]);
  });

  it('keeps the width order even when a later width finishes first', async () => {
    const order = goodPayload({ pages: ['/'], widths: [768, 480, 320] }) as unknown as QaPayload;
    let n = 0;
    const { e, posted } = env({
      settle: () => new Promise<void>((r) => setTimeout(r, [30, 10, 0][n++])),
    });
    await runProbe(order, e);
    expect(posted[0].msg.widths.map((w: any) => w.width)).toEqual([768, 480, 320]);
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

  it('a redirected page is an error for that width, never measured as the page', async () => {
    const measure = vi.fn(() => clean);
    const { e, posted } = env({
      measure,
      openFrame: vi.fn((url: string) =>
        url.includes('/jobs') ? Promise.reject(new Error('redirected to /site/abc123/login')) : Promise.resolve({ ctx: { doc: document, win: window }, remove: () => {} }),
      ),
    });
    await runProbe(payload, e);
    expect(posted[1].msg.widths).toEqual([]);
    expect(posted[2].msg.errors).toEqual(['/jobs at 768px: redirected to /site/abc123/login', '/jobs at 320px: redirected to /site/abc123/login']);
    expect(measure).toHaveBeenCalledTimes(2);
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

  it('when the window is not in front it skips focus and reports ONE error per page', async () => {
    const measureFocus = vi.fn(() => []);
    const seen: (string | null)[] = [];
    const { e, posted } = env({ measureFocus, inFront: () => false, openFrame: vi.fn(async () => { seen.push(status()); return { ctx: { doc: document, win: window }, remove: () => {} }; }) });
    await runProbe(payload, e);
    expect(measureFocus).not.toHaveBeenCalled();
    expect(posted[2].msg.errors).toEqual([
      '/: window not in front at 768, 320px, focus not checked',
      '/jobs: window not in front at 768, 320px, focus not checked',
    ]);
    expect(seen[0]).toContain(KEEP_IN_FRONT_TEXT);
  });

  it('runs the focus check serially, one frame at a time, after the batch is measured', async () => {
    const log: string[] = [];
    const wide = goodPayload({ pages: ['/'], widths: [768, 650, 480] }) as unknown as QaPayload;
    let n = 0;
    const { e, posted } = env({
      openFrame: vi.fn(async () => {
        const id = ++n;
        return { ctx: { doc: document, win: window, id } as any, remove: () => log.push(`remove${id}`) };
      }),
      measure: vi.fn((c: any) => { log.push(`measure${c.id}`); return clean; }),
      measureFocus: vi.fn((c: any) => { log.push(`focus${c.id}`); return [{ rule: 'RQA-FOCUS', element: 'a', detail: `f${c.id}` }]; }),
    });
    await runProbe(wide, e);
    expect(log).toEqual(['measure1', 'measure2', 'measure3', 'focus1', 'remove1', 'focus2', 'remove2', 'focus3', 'remove3']);
    expect(posted[0].msg.widths.map((w: any) => w.faults.map((f: any) => f.detail))).toEqual([['f1'], ['f2'], ['f3']]);
  });

  it('checks focus when the window is in front', async () => {
    const measureFocus = vi.fn(() => []);
    await runProbe(payload, env({ measureFocus }).e);
    expect(measureFocus).toHaveBeenCalledTimes(4);
  });

  it('stops with a clear message when the opener closes mid-run', async () => {
    const { e, posted } = env();
    let calls = 0;
    e.openFrame = vi.fn(() => {
      if (++calls === 2) (e.opener as { closed?: boolean }).closed = true;
      return Promise.resolve({ ctx: { doc: document, win: window }, remove: () => {} });
    });
    await runProbe(payload, e);
    expect(posted).toEqual([]);
    expect(status()).toBe(OPENER_CLOSED_TEXT);
    expect(status()).toBe('The Shazamme page was closed, so the results could not be sent. Close this window and start the check again.');
  });

  it('a deadline before any width is measured posts no page message and lists the page', async () => {
    let t = 0;
    const { e, posted } = env({ now: () => t });
    const origMeasure = e.measure;
    e.measure = vi.fn((c) => origMeasure(c));
    let pages = 0;
    e.opener = { postMessage: (msg: any, origin: string) => { posted.push({ msg, origin }); if (msg.type === 'shz-qa-page' && ++pages === 1) t = RUN_DEADLINE_MS + 1; } };
    const three = goodPayload({ pages: ['/', '/a', '/b'], widths: [768] }) as unknown as QaPayload;
    await runProbe(three, e);
    expect(posted.map((p) => p.msg.type)).toEqual(['shz-qa-page', 'shz-qa-done']);
    expect(posted[1].msg.errors).toEqual(['time limit reached, pages not run: /a, /b']);
    expect(status()).toBe(DONE_TEXT);
  });

  it('a deadline part way through a page names the widths not measured', async () => {
    let t = 0;
    const { e, posted } = env({ now: () => t });
    e.measure = vi.fn(() => {
      t = RUN_DEADLINE_MS + 1;
      return clean;
    });
    const p = goodPayload({ pages: ['/', '/a'], widths: [1920, 1440, 1300, 1200] }) as unknown as QaPayload;
    await runProbe(p, e);
    expect(posted[0].msg.widths.map((w: any) => w.width)).toEqual([1920, 1440, 1300]);
    expect(posted.map((x) => x.msg.type)).toEqual(['shz-qa-page', 'shz-qa-done']);
    expect(posted[1].msg.errors).toEqual(['/: time limit reached, widths not measured: 1200px', 'time limit reached, pages not run: /a']);
  });

  it('truncates a page with more than 200 faults', async () => {
    const many = Array.from({ length: 260 }, () => ({ rule: 'RQA-T', element: 'a', detail: 'b' }));
    const { e, posted } = env({ measure: vi.fn(() => ({ ...clean, faults: many })) });
    await runProbe(payload, e);
    expect(posted[0].msg.widths[0].faults).toHaveLength(201);
    expect(posted[0].msg.widths[0].faults[200].rule).toBe('RQA-TRUNCATED');
  });
});

describe('landingProblem', () => {
  const origin = 'https://web.shazamme.com';
  const asked = 'https://web.shazamme.com/site/abc123/jobs?preview=true&shz_qa_frame=1';

  it('accepts the requested page, ignoring trailing slashes', () => {
    expect(landingProblem(asked, { origin, pathname: '/site/abc123/jobs' }, origin)).toBeNull();
    expect(landingProblem(asked, { origin, pathname: '/site/abc123/jobs/' }, origin)).toBeNull();
    expect(landingProblem(asked, { origin, pathname: '/Site/ABC123/Jobs' }, origin)).toBeNull();
    expect(landingProblem(asked, { origin, pathname: '/site/abc123/jobs/index' }, origin)).toBeNull();
    const home = 'https://web.shazamme.com/site/abc123/?preview=true';
    expect(landingProblem(home, { origin, pathname: '/site/abc123/home' }, origin)).toBeNull();
    expect(landingProblem(home, { origin, pathname: '/site/abc123/' }, origin)).toBeNull();
    expect(landingProblem(home, { origin, pathname: '/site/abc123/login' }, origin)).toBe('redirected to /site/abc123/login');
    expect(landingProblem('https://web.shazamme.com/site/abc123/?preview=true', { origin, pathname: '/site/abc123' }, origin)).toBeNull();
  });

  it('names where a redirect went', () => {
    expect(landingProblem(asked, { origin, pathname: '/site/abc123/login' }, origin)).toBe('redirected to /site/abc123/login');
  });

  it('refuses another origin and an unreadable frame', () => {
    expect(landingProblem(asked, { origin: 'https://evil.example.com', pathname: '/site/abc123/jobs' }, origin)).toBe('redirected to another site');
    expect(landingProblem(asked, null, origin)).toBe('redirected to another site');
  });
});
