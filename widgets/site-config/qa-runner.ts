import { doneMessage, pageMessage } from './qa-limits';
import { measureDocument, type Measurement } from './qa-measure';
import type { MeasureCtx, QaPayload, WidthResult } from './qa-types';

export const FRAME_HEIGHT = 900;
export const SETTLE_MS = 1500;
export const LOAD_TIMEOUT_MS = 30000;
const LAZY_STEP_PX = 600;
const LAZY_DELAY_MS = 50;
const LAZY_MAX_STEPS = 40;
export const FRAME_QUERY = '?preview=true&shz_qa_frame=1';
const OVERLAY_ID = 'shz-qa-status';

export interface Frame {
  ctx: MeasureCtx;
  remove: () => void;
}

export interface RunnerEnv {
  doc: Document;
  opener: { postMessage: (msg: unknown, targetOrigin: string) => void; closed?: boolean };
  openFrame: (url: string, width: number) => Promise<Frame>;
  measure: (ctx: MeasureCtx) => Measurement;
  settle: () => Promise<void>;
}

const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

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
        if (!win || !idoc || !idoc.body) throw new Error('page not readable');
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
    settle: () => sleep(SETTLE_MS),
  };
}

// Measures every page at every width and posts the results to the opener, one message per page, then done.
// A page/width that cannot be loaded or measured is left out of its message and named in the done errors, so
// the server sees it as not reported rather than clean.
export async function runProbe(payload: QaPayload, env: RunnerEnv): Promise<void> {
  const errors: string[] = [];
  const total = payload.pages.length;
  for (let i = 0; i < total; i++) {
    const page = payload.pages[i];
    const results: WidthResult[] = [];
    for (const width of payload.widths) {
      if (env.opener.closed) return;
      showStatus(env.doc, `Checking page ${i + 1} of ${total} at ${width}px`);
      let frame: Frame | null = null;
      try {
        frame = await env.openFrame(payload.base + page + FRAME_QUERY, width);
        await env.settle();
        await lazyScroll(frame.ctx);
        const m = env.measure(frame.ctx);
        results.push({ width, faults: m.faults, exempt: m.exempt, buttons: m.buttons });
      } catch (e) {
        errors.push(`${page} at ${width}px: ${reason(e)}`);
      } finally {
        frame?.remove();
      }
    }
    if (env.opener.closed) return;
    env.opener.postMessage(pageMessage(payload, page, results), payload.origin);
  }
  env.opener.postMessage(doneMessage(payload, errors), payload.origin);
  showStatus(env.doc, 'Done, you can close this window');
}
