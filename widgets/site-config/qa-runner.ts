import { doneMessage, pageMessage } from './qa-limits';
import { FRAME_QUERY, frameUrl } from './qa-payload';
import { measureDocument, measureFocus, type Measurement } from './qa-measure';
import type { Fault, MeasureCtx, QaPayload, WidthResult } from './qa-types';

export { FRAME_QUERY };
export const FRAME_HEIGHT = 900;
export const SETTLE_MS = 1500;
export const LOAD_TIMEOUT_MS = 30000;
export const BATCH_SIZE = 3;
// Under the backend's 60 minute run expiry, so the done message can still be accepted.
export const RUN_DEADLINE_MS = 55 * 60 * 1000;
const LAZY_STEP_PX = 600;
const LAZY_DELAY_MS = 50;
const LAZY_MAX_STEPS = 40;
const OVERLAY_ID = 'shz-qa-status';
const MAX_LISTED_PAGES = 20;

export const OPENER_CLOSED_TEXT =
  'The Shazamme page was closed, so the results could not be sent. Close this window and start the check again.';
export const KEEP_IN_FRONT_TEXT = 'Keep this window in front';
export const DONE_TEXT = 'Done, you can close this window';

export interface Frame {
  ctx: MeasureCtx;
  remove: () => void;
}

export interface RunnerEnv {
  doc: Document;
  opener: { postMessage: (msg: unknown, targetOrigin: string) => void; closed?: boolean };
  openFrame: (url: string, width: number) => Promise<Frame>;
  measure: (ctx: MeasureCtx) => Measurement;
  measureFocus: (ctx: MeasureCtx) => Fault[];
  settle: () => Promise<void>;
  now: () => number;
  inFront: () => boolean;
}

const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

// Canonical form for comparing where a frame landed: case-insensitive, no trailing slash, no trailing
// /index, and the site home served at /site/<id> or /site/<id>/home counted as one page.
function canonicalPath(p: string): string {
  const lower = p.toLowerCase().replace(/\/+$/, '').replace(/\/index$/, '').replace(/\/+$/, '');
  return (lower || '/').replace(/^(\/site\/[^/]+)\/home$/, '$1');
}

// Why a loaded frame is not the page that was asked for, or null when it is. A redirect (login wall, Duda
// rewriting a path, another site) must never be measured as the requested page.
export function landingProblem(
  requestedUrl: string,
  landed: { origin: string; pathname: string } | null,
  currentOrigin: string,
): string | null {
  if (!landed || landed.origin !== currentOrigin) return 'redirected to another site';
  const wanted = canonicalPath(new URL(requestedUrl).pathname);
  return canonicalPath(landed.pathname) === wanted ? null : `redirected to ${landed.pathname}`;
}

function landedLocation(win: Window): { origin: string; pathname: string } | null {
  try {
    return { origin: win.location.origin, pathname: win.location.pathname };
  } catch {
    return null;
  }
}

// A same-origin iframe, width x 900, kept on screen but invisible so the browser still lays it out and
// lazy content loads. Resolves on load; rejects on timeout or if the page left the site's origin.
export function openFrame(doc: Document, url: string, width: number): Promise<Frame> {
  return new Promise((resolve, reject) => {
    const iframe = doc.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:${FRAME_HEIGHT}px;border:0;opacity:0;pointer-events:none;z-index:2147483000;`;
    const remove = () => iframe.remove();
    const timer = setTimeout(() => {
      remove();
      reject(new Error('load timeout'));
    }, LOAD_TIMEOUT_MS);
    iframe.addEventListener('load', () => {
      clearTimeout(timer);
      try {
        const win = iframe.contentWindow;
        const idoc = iframe.contentDocument;
        if (!win) throw new Error('page not readable');
        const problem = landingProblem(url, landedLocation(win), doc.location.origin);
        if (problem) throw new Error(problem);
        if (!idoc || !idoc.body) throw new Error('page not readable');
        resolve({ ctx: { doc: idoc, win }, remove });
      } catch (e) {
        remove();
        reject(e);
      }
    });
    iframe.src = url;
    doc.body.appendChild(iframe);
  });
}

// Scroll through the page once so lazy images and sections render before measuring (as sweep.mjs lazyScroll).
export async function lazyScroll(ctx: MeasureCtx): Promise<void> {
  const h = ctx.doc.documentElement.scrollHeight;
  let steps = 0;
  for (let y = 0; y < h && steps < LAZY_MAX_STEPS; y += LAZY_STEP_PX, steps++) {
    ctx.win.scrollTo(0, y);
    await sleep(LAZY_DELAY_MS);
  }
  ctx.win.scrollTo(0, 0);
}

function showStatus(doc: Document, text: string): void {
  let el = doc.getElementById(OVERLAY_ID);
  if (!el) {
    el = doc.createElement('div');
    el.id = OVERLAY_ID;
    el.setAttribute('role', 'status');
    el.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:calc(100vw - 32px);padding:12px 16px;border-radius:8px;background:#111;color:#fff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);';
    doc.body.appendChild(el);
  }
  el.textContent = text;
}

function reason(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function defaultEnv(win: Window, opener: RunnerEnv['opener']): RunnerEnv {
  return {
    doc: win.document,
    opener,
    openFrame: (url, width) => openFrame(win.document, url, width),
    measure: measureDocument,
    measureFocus,
    settle: () => sleep(SETTLE_MS),
    now: () => Date.now(),
    inFront: () => win.document.hasFocus(),
  };
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

interface WidthOutcome {
  width: number;
  frame?: Frame;
  result?: WidthResult;
  error?: string;
}

// One page at one width: load, settle, scroll, measure. The frame stays open for the serial focus pass.
// Never throws; a problem comes back as an error and the frame is removed.
async function measureWidth(env: RunnerEnv, payload: QaPayload, page: string, width: number): Promise<WidthOutcome> {
  let frame: Frame | null = null;
  try {
    const url = frameUrl(payload.base, page, new URL(payload.base));
    if (!url) throw new Error('page outside this site');
    frame = await env.openFrame(url, width);
    await env.settle();
    await lazyScroll(frame.ctx);
    const m = env.measure(frame.ctx);
    return { width, frame, result: { width, faults: m.faults, exempt: m.exempt, listed: m.listed, buttons: m.buttons } };
  } catch (e) {
    frame?.remove();
    return { width, error: `${page} at ${width}px: ${reason(e)}` };
  }
}

// RQA-FOCUS, one frame at a time, then the frame is removed. Returns false when the window was not in front.
function focusPass(env: RunnerEnv, outcome: WidthOutcome): boolean {
  const { frame, result } = outcome;
  if (!frame || !result) return true;
  try {
    if (!env.inFront()) return false;
    result.faults = [...result.faults, ...env.measureFocus(frame.ctx)];
    return true;
  } catch (e) {
    outcome.error = `focus check failed: ${reason(e)}`;
    return true;
  } finally {
    frame.remove();
  }
}

const listPages = (pages: string[]) => {
  const shown = pages.slice(0, MAX_LISTED_PAGES).join(', ');
  return pages.length > MAX_LISTED_PAGES ? `${shown} and ${pages.length - MAX_LISTED_PAGES} more` : shown;
};

// Measures every page at every width, up to BATCH_SIZE widths at once (same-origin frames in one window, so
// timers stay unthrottled together; RQA-FOCUS then runs serially), and posts one message per page, then done.
// A page/width that cannot be loaded or measured is left out of its message and named in the done errors, so
// the server sees it as not reported rather than clean. After RUN_DEADLINE_MS it stops and names what was
// not run: a page with no measured width gets no page message at all.
export async function runProbe(payload: QaPayload, env: RunnerEnv): Promise<void> {
  const errors: string[] = [];
  const total = payload.pages.length;
  const started = env.now();
  const overdue = () => env.now() - started > RUN_DEADLINE_MS;
  const stopClosed = () => {
    showStatus(env.doc, OPENER_CLOSED_TEXT);
  };
  let notRun: string[] = [];

  for (let i = 0; i < total && notRun.length === 0; i++) {
    const page = payload.pages[i];
    const byWidth = new Map<number, WidthResult>();
    const notFront: number[] = [];
    let unmeasured: number[] = [];
    const batches = chunk(payload.widths, BATCH_SIZE);
    for (let b = 0; b < batches.length; b++) {
      const batch = batches[b];
      if (env.opener.closed) return stopClosed();
      if (overdue()) {
        unmeasured = batches.slice(b).flat();
        break;
      }
      const hint = env.inFront() ? '' : `. ${KEEP_IN_FRONT_TEXT}`;
      showStatus(env.doc, `Checking page ${i + 1} of ${total} at ${batch.join(', ')}px${hint}`);
      const outcomes = await Promise.all(batch.map((w) => measureWidth(env, payload, page, w)));
      for (const o of outcomes) {
        if (!focusPass(env, o)) notFront.push(o.width);
        if (o.error) errors.push(o.error);
        if (o.result) byWidth.set(o.width, o.result);
      }
    }
    if (env.opener.closed) return stopClosed();
    if (notFront.length) {
      errors.push(`${page}: window not in front at ${notFront.sort((x, y) => y - x).join(', ')}px, focus not checked`);
    }
    if (unmeasured.length && byWidth.size === 0) {
      notRun = payload.pages.slice(i);
      break;
    }
    if (unmeasured.length) {
      errors.push(`${page}: time limit reached, widths not measured: ${unmeasured.join(', ')}px`);
      notRun = payload.pages.slice(i + 1);
    }
    const results = payload.widths.flatMap((w) => (byWidth.has(w) ? [byWidth.get(w) as WidthResult] : []));
    env.opener.postMessage(pageMessage(payload, page, results), payload.origin);
    if (notRun.length === 0 && overdue() && i + 1 < total) notRun = payload.pages.slice(i + 1);
  }
  if (notRun.length) errors.push(`time limit reached, pages not run: ${listPages(notRun)}`);
  if (env.opener.closed) return stopClosed();
  env.opener.postMessage(doneMessage(payload, errors), payload.origin);
  showStatus(env.doc, DONE_TEXT);
}
