// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://web.shazamme.com/site/abc123/home?preview=true"}
// The built bundle, on the draft site's origin, with a valid payload and an opener: it activates, clears the
// token from the address bar, shows the status overlay, and starts the first frame.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';
import { encodePayload, goodPayload } from './qa-test-helpers';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'site-config', VERSION, 'widget.min.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');
type Win = Record<string, any>;
const win = window as unknown as Win;

function mount() {
  document.body.innerHTML = '<div id="widget"><div style="display: none"></div></div>';
  if (!win.jQuery) win.eval(JQUERY);
  win.__shazLoadScript = vi.fn(() => new Promise<void>(() => {}));
  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['site-config']({
    element: document.getElementById('widget')!,
    data: { config: {}, inEditor: false, siteId: 's1', page: 'home' },
    $: win.jQuery,
    shazamme: {},
  });
}

describe('site-config QA activation (built bundle)', () => {
  it('activates, strips the hash, shows progress and opens the first frame at the first width', () => {
    win.opener = { postMessage: vi.fn(), closed: false };
    window.history.replaceState(null, '', '/site/abc123/home?preview=true' + encodePayload(goodPayload()));
    expect(window.location.hash).toMatch(/^#shz-qa=/);

    mount();

    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?preview=true');
    expect(document.getElementById('shz-qa-status')?.textContent).toMatch(/^Checking page 1 of 2 at 1920, 768, 320px/);
    expect(document.querySelectorAll('iframe')).toHaveLength(3);
    const frame = document.querySelectorAll('iframe')[0] as HTMLIFrameElement;
    expect(frame.getAttribute('src')).toBe('https://web.shazamme.com/site/abc123/?preview=true&shz_qa_frame=1');
    expect(frame.style.width).toBe('1920px');
    expect(frame.style.height).toBe('900px');
    expect((win.opener as { postMessage: ReturnType<typeof vi.fn> }).postMessage).not.toHaveBeenCalledWith(expect.anything(), '*');
  });

  it('does not activate inside a QA frame even with a valid hash and opener', () => {
    win.opener = { postMessage: vi.fn(), closed: false };
    window.history.replaceState(null, '', '/site/abc123/home?preview=true&shz_qa_frame=1' + encodePayload(goodPayload()));
    const hash = window.location.hash;
    mount();
    expect(window.location.hash).toBe(hash);
    expect(document.getElementById('shz-qa-status')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });
});
