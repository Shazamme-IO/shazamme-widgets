// @vitest-environment jsdom
// MCP Demo Panel runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, reducedMotion, settingsKeys } from '../_truepink-test-kit';

const W = 'mcp-demo-panel';
const STEPS = '01 / Identify the engineering sector.\n02 / Prepare page layout.\n03 / Add a filtered job-feed placeholder.\n04 / Concept ready for review.';

describe('mcp-demo-panel bundle', () => {
  let restore = () => undefined as void;
  beforeEach(() => { document.body.innerHTML = ''; });
  afterEach(() => { restore(); vi.useRealTimers(); });

  it('renders the Studio panel text in the HTML with empty settings', async () => {
    const el = await mount(W, {});
    expect(el.querySelector('.shm-mcp-label')!.textContent).toBe('Shazamme / AI workspace');
    expect(el.querySelector('.shm-mcp-prompt')!.textContent).toBe('Create an engineering jobs landing page with our live vacancies.');
    expect(el.querySelector('.shm-mcp-status')!.textContent).toBe('Ready to explore a simulated workflow.');
    expect(el.querySelector('.shm-mcp-status')!.getAttribute('aria-live')).toBe('polite');
    expect(el.querySelector('.shm-mcp-run')!.textContent).toBe('Run concept demonstration ↗');
    expect(el.querySelector('.shm-mcp-disclaimer')!.textContent).toBe('Illustrative workflow. No live AI, ATS or website access.');
    expect(el.querySelector('.shm-mcp')!.classList.contains('is-ready')).toBe(true);
  });

  it('plays the simulated steps one by one, numbered, and restarts cleanly', async () => {
    vi.useFakeTimers();
    restore = reducedMotion(false);
    const el = await mount(W, {});
    const status = el.querySelector<HTMLElement>('.shm-mcp-status')!;
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    vi.advanceTimersByTime(0);
    expect(status.textContent).toBe('01 / Identify the engineering sector.');
    vi.advanceTimersByTime(1000);
    expect(status.textContent!.split('\n')).toHaveLength(3);
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    vi.advanceTimersByTime(2000);
    expect(status.textContent).toBe(STEPS);
  });

  it('shows every step at once under reduced motion', async () => {
    restore = reducedMotion(true);
    const el = await mount(W, {});
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    expect(el.querySelector('.shm-mcp-status')!.textContent).toBe(STEPS);
  });

  it('uses custom steps and keeps typed copy as text, never HTML', async () => {
    restore = reducedMotion(true);
    const el = await mount(W, { steps: 'One\n\n<b>Two</b>', prompt: '<img src=x onerror=alert(1)>' });
    expect(el.querySelector('.shm-mcp-prompt img')).toBeNull();
    expect(el.querySelector('.shm-mcp-prompt')!.textContent).toBe('<img src=x onerror=alert(1)>');
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    expect(el.querySelector('.shm-mcp-status')!.textContent).toBe('01 / One\n02 / <b>Two</b>');
    expect(el.querySelector('.shm-mcp-status b')).toBeNull();
  });

  it('does not stack click handlers when the editor re-runs it', async () => {
    restore = reducedMotion(true);
    const el = await mount(W, {});
    const win = window as unknown as Record<string, any>;
    win.ShazammeWidget[W]({ element: el, data: { config: { steps: 'A' } } });
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    expect(el.querySelector('.shm-mcp-status')!.textContent).toBe('01 / A');
  });

  it('makes no network calls', async () => {
    const fetchSpy = vi.fn();
    (window as unknown as { fetch: unknown }).fetch = fetchSpy;
    restore = reducedMotion(true);
    const el = await mount(W, {});
    el.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('settings.json, the Content Editor prompt and the code read the same keys', () => {
    expect(new Set(promptKeys(W))).toEqual(new Set(settingsKeys(W)));
    expect(new Set(codeKeys(W))).toEqual(new Set(settingsKeys(W)));
    expect(designSelectorsMissing(W)).toEqual([]);
  });
});

describe('mcp-demo-panel paste stubs and copies', () => {
  it('stubs fall back to the real root class', async () => {
    const { readFileSync } = await import('node:fs');
    const { join, dirname } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const here = dirname(fileURLToPath(import.meta.url));
    for (const f of ['duda-paste.js', 'duda-paste-jsdelivr.js']) {
      expect(readFileSync(join(here, f), 'utf8').match(/element\.querySelector\("([^"]+)"\)/)![1], f).toBe('.shm-mcp');
    }
  });

  it('two copies on one page play independently', async () => {
    const { mountMany } = await import('../_truepink-test-kit');
    const restore = reducedMotion(true);
    const { elements: [a, b] } = mountMany(W, [{}, { steps: 'Only' }]);
    a.querySelector<HTMLButtonElement>('.shm-mcp-run')!.click();
    expect(a.querySelector('.shm-mcp-status')!.textContent).toBe(STEPS);
    expect(b.querySelector('.shm-mcp-status')!.textContent).toBe('Ready to explore a simulated workflow.');
    restore();
  });
});
