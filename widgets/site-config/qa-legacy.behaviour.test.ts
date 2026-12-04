// @vitest-environment jsdom
// Normal visitors (no #shz-qa= hash) must get exactly the widget they always got. These mount the real built
// bundle, and run the legacy source with and without the guard line, and compare everything observable.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shazQaProbe } from './qa-probe';
import { encodePayload, goodPayload } from './qa-test-helpers';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'site-config', VERSION, 'widget.min.js'), 'utf8');
const SOURCE = readFileSync(join(here, 'legacy.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');
const GUARD_LINE = "if (typeof shazQaProbe === 'function') shazQaProbe();";
const PAGE = '<div id="widget"><div style="display: none"><div class="site-configuration-toolbar draggable hidden"></div></div></div>';

type Win = Record<string, any>;
const win = window as unknown as Win;

function observe(run: () => void) {
  const replaceState = vi.spyOn(window.history, 'replaceState');
  const postMessage = vi.spyOn(window, 'postMessage');
  const logs = (['log', 'warn', 'error', 'info', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
  run();
  const out = {
    html: document.body.innerHTML,
    replaceState: replaceState.mock.calls.length,
    postMessage: postMessage.mock.calls.length,
    console: logs.reduce((n, s) => n + s.mock.calls.length, 0),
    status: document.getElementById('shz-qa-status'),
    iframes: document.querySelectorAll('iframe').length,
  };
  [replaceState, postMessage, ...logs].forEach((s) => s.mockRestore());
  return out;
}

function mountBundle() {
  document.body.innerHTML = PAGE;
  if (!win.jQuery) win.eval(JQUERY);
  const requested: string[] = [];
  win.__shazLoadScript = vi.fn((src: string) => {
    requested.push(src);
    return new Promise<void>(() => {});
  });
  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['site-config']({
    element: document.getElementById('widget')!,
    data: { config: {}, inEditor: false, siteId: 's1', page: 'home' },
    $: win.jQuery,
    shazamme: {},
  });
  return requested;
}

function runSource(src: string, probe: () => unknown) {
  document.body.innerHTML = PAGE;
  if (!win.jQuery) win.eval(JQUERY);
  const scripts: string[] = [];
  const $ = Object.assign((...a: unknown[]) => win.jQuery(...a), win.jQuery, {
    getScript: (u: string) => {
      scripts.push(u);
      return {};
    },
  });
  // eslint-disable-next-line no-new-func
  new Function('element', 'data', '$', 'shazamme', 'shazQaProbe', src)(
    document.getElementById('widget'),
    { config: {}, inEditor: false, siteId: 's1', page: 'home' },
    $,
    {},
    probe,
  );
  return scripts;
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  win.opener = null;
});

describe('site-config without a QA hash', () => {
  it('legacy.js starts with the guard call and nothing else changed in how it is called', () => {
    expect(SOURCE.split(GUARD_LINE).length - 1).toBe(1);
    expect(SOURCE.indexOf(GUARD_LINE)).toBeLessThan(SOURCE.indexOf('function UX()'));
  });

  it('is identical to the source with the guard removed', () => {
    const withGuard = observe(() => runSource(SOURCE, () => shazQaProbe(window)));
    const without = observe(() => runSource(SOURCE.replace(GUARD_LINE, ''), () => shazQaProbe(window)));
    expect(withGuard).toEqual(without);
    expect(withGuard.status).toBeNull();
    expect(withGuard.replaceState).toBe(0);
    expect(withGuard.postMessage).toBe(0);
    expect(withGuard.iframes).toBe(0);
  });

  it('the built bundle loads the SDK the same way and adds nothing to the page', () => {
    let requested: string[] = [];
    const seen = observe(() => {
      requested = mountBundle();
    });
    expect(requested).toEqual(['https://sdk.shazamme.io/js/shazamme-1.0.2.min.js']);
    expect(seen.status).toBeNull();
    expect(seen.replaceState).toBe(0);
    expect(seen.postMessage).toBe(0);
    expect(seen.console).toBe(0);
    expect(seen.iframes).toBe(0);
    expect(document.body.children).toHaveLength(1);
  });

  it('ignores a valid-looking hash when there is no opener', () => {
    window.history.replaceState(null, '', '/' + encodePayload(goodPayload()));
    const hash = window.location.hash;
    const seen = observe(() => mountBundle());
    expect(window.location.hash).toBe(hash);
    expect(seen.status).toBeNull();
    expect(seen.iframes).toBe(0);
  });

  it('ignores a hash from a wrong site even with an opener', () => {
    win.opener = { postMessage: vi.fn() };
    window.history.replaceState(null, '', '/' + encodePayload(goodPayload()));
    const hash = window.location.hash;
    const seen = observe(() => mountBundle());
    expect(window.location.hash).toBe(hash);
    expect(seen.status).toBeNull();
    expect((win.opener as { postMessage: ReturnType<typeof vi.fn> }).postMessage).not.toHaveBeenCalled();
  });
});
