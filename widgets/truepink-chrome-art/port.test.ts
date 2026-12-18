// @vitest-environment jsdom
// TruePink Chrome Art runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, settingsKeys } from '../_truepink-test-kit';

const W = 'truepink-chrome-art';

describe('truepink-chrome-art bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('renders the Studio ribbon with width and height before and after the script, with empty settings', async () => {
    const el = await mount(W, {});
    const img = el.querySelector<HTMLImageElement>('.shm-tpca-img')!;
    expect(img.getAttribute('src')).toContain('ribbon-floating.webp');
    expect(img.getAttribute('width')).toBe('711');
    expect(img.getAttribute('height')).toBe('275');
    expect(img.getAttribute('loading')).toBe('eager');
    expect(img.alt).toBe('Fluid chrome sculpture with silver, blue and pink reflections');
    expect(el.querySelector('.shm-tpca')!.classList.contains('is-ready')).toBe(true);
  });

  it('masks the sweep with the artwork itself and cannot be broken out of by the URL', async () => {
    const el = await mount(W, { image: 'https://cdn.test/a").x{color:red}.webp' });
    const mask = el.querySelector<HTMLElement>('.shm-tpca-shine')!.style.getPropertyValue('--shm-tpca-mask');
    expect(mask.startsWith('url("https://cdn.test/a%22)')).toBe(true);
    expect(mask.endsWith('.webp")')).toBe(true);
  });

  it('falls back to the default image for an unsafe address', async () => {
    const el = await mount(W, { image: 'javascript:alert(1)' });
    expect(el.querySelector('.shm-tpca-img')!.getAttribute('src')).toContain('ribbon-floating.webp');
  });

  it('pause button toggles aria-pressed and its label', async () => {
    const el = await mount(W, {});
    const b = el.querySelector<HTMLButtonElement>('.shm-tpca-pause')!;
    expect(b.getAttribute('aria-pressed')).toBe('false');
    expect(b.textContent).toBe('Pause artwork motion');
    b.click();
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(b.textContent).toBe('Enable artwork motion');
    expect(el.querySelector('.shm-tpca')!.classList.contains('is-paused')).toBe(true);
  });

  it('drift and sweep off: no motion classes and no pause button', async () => {
    const el = await mount(W, { drift: 'false', sweep: false, maxWidth: '640' });
    const root = el.querySelector<HTMLElement>('.shm-tpca')!;
    expect(root.classList.contains('no-drift')).toBe(true);
    expect(root.classList.contains('no-sweep')).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('.shm-tpca-pause')!.hidden).toBe(true);
    expect(el.querySelector<HTMLElement>('.shm-tpca-frame')!.style.maxWidth).toBe('640px');
  });

  it('does not stack listeners when the editor re-runs it', async () => {
    const el = await mount(W, {});
    const win = window as unknown as Record<string, any>;
    win.ShazammeWidget[W]({ element: el, data: { config: {} } });
    const b = el.querySelector<HTMLButtonElement>('.shm-tpca-pause')!;
    b.click();
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });

  it('settings.json, the Content Editor prompt and the code read the same keys', () => {
    expect(new Set(promptKeys(W))).toEqual(new Set(settingsKeys(W)));
    expect(new Set(codeKeys(W))).toEqual(new Set(settingsKeys(W)));
    expect(designSelectorsMissing(W)).toEqual([]);
  });
  it('an empty maximum width falls back to 880px, never max-width:px', async () => {
    const el = await mount(W, { maxWidth: '' });
    expect(el.querySelector<HTMLElement>('.shm-tpca-frame')!.getAttribute('style')).not.toContain('max-width:px');
    expect(el.querySelector<HTMLElement>('.shm-tpca-frame')!.style.maxWidth).toBe('880px');
  });

});
