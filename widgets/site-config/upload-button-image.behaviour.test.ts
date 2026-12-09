// @vitest-environment jsdom
// The upload dialogs ship Duda widget HTML whose button image is a hard-coded Duda CDN
// asset (404 on MW Migration) with onerror="handleImageLoadError(this)", a function
// Duda does not define on every site (Uncaught ReferenceError). Runs the real helpers
// from legacy.js.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8').replace(/\r\n/g, '\n');

const from = src.indexOf('const UPLOAD_BUTTON_SRC');
const to = src.indexOf('function installPageFixes()');
const install = new Function(`${src.slice(from, to)}\nreturn { installImageFallback, UPLOAD_BUTTON_SRC };`)() as {
  installImageFallback: () => void;
  UPLOAD_BUTTON_SRC: string;
};

const dialog = `<div class="file-button"><img src="https://irp.cdn-website.com/af796061/dms3rep/multi/opt/Upload+Button+%281%29-1920w.png" alt="" onerror="handleImageLoadError(this)"/><input type="file"/></div>`;

describe('upload button image fallback', () => {
  it('is installed only outside the Duda editor', () => {
    expect(src).toMatch(/if \(!data\.inEditor\) \{\s*installImageFallback\(\);\s*installPageFixes\(\);\s*\}/);
  });

  beforeEach(() => {
    delete (window as any).__szImageFallback;
    delete (window as any).handleImageLoadError;
    document.body.innerHTML = dialog + '<img class="other" src="/x.png" onerror="handleImageLoadError(this)"/>';
  });

  it('is an inline SVG that cannot 404', () => {
    expect(install.UPLOAD_BUTTON_SRC.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(install.UPLOAD_BUTTON_SRC)).toContain('Upload a file');
  });

  it('defines the handler the inline onerror calls', () => {
    install.installImageFallback();

    expect(typeof (window as any).handleImageLoadError).toBe('function');
  });

  it('swaps a failed upload button image for the inline SVG when the handler runs', () => {
    install.installImageFallback();
    const img = document.querySelector('.file-button img') as HTMLImageElement;

    expect(() => (window as any).handleImageLoadError(img)).not.toThrow();
    expect(img.getAttribute('src')).toBe(install.UPLOAD_BUTTON_SRC);
    expect(img.hasAttribute('onerror')).toBe(false);
  });

  it('drops srcset, sizes and picture sources so the dead image is not reused', () => {
    document.body.innerHTML = '<div class="file-button"><picture><source srcset="/a.webp" type="image/webp"/><img src="/a.png" srcset="/a.png 1x, /b.png 2x" sizes="100vw" onerror="handleImageLoadError(this)"/></picture></div>';
    install.installImageFallback();
    const img = document.querySelector('.file-button img') as HTMLImageElement;

    (window as any).handleImageLoadError(img);

    expect(img.hasAttribute('srcset')).toBe(false);
    expect(img.hasAttribute('sizes')).toBe(false);
    expect(document.querySelectorAll('source')).toHaveLength(0);
    expect(img.getAttribute('src')).toBe(install.UPLOAD_BUTTON_SRC);
  });

  it('swaps the image on a late error event without the inline handler', () => {
    install.installImageFallback();
    const img = document.querySelector('.file-button img') as HTMLImageElement;

    img.dispatchEvent(new Event('error'));

    expect(img.getAttribute('src')).toBe(install.UPLOAD_BUTTON_SRC);
  });

  it('repairs an image that had already failed before the widget ran', () => {
    const img = document.querySelector('.file-button img') as HTMLImageElement;
    Object.defineProperty(img, 'complete', { value: true });
    Object.defineProperty(img, 'naturalWidth', { value: 0 });

    install.installImageFallback();

    expect(img.getAttribute('src')).toBe(install.UPLOAD_BUTTON_SRC);
  });

  it('leaves a working upload button and unrelated images alone', () => {
    install.installImageFallback();
    const ok = document.querySelector('.file-button img') as HTMLImageElement;
    Object.defineProperty(ok, 'complete', { value: true });
    Object.defineProperty(ok, 'naturalWidth', { value: 120 });
    const other = document.querySelector('.other') as HTMLImageElement;

    expect(() => (window as any).handleImageLoadError(other)).not.toThrow();
    expect(other.getAttribute('src')).toBe('/x.png');
    expect(ok.getAttribute('src')).toContain('Upload+Button');
  });

  it('keeps a handler the site already defines', () => {
    const own = () => 'mine';
    (window as any).handleImageLoadError = own;

    install.installImageFallback();

    expect((window as any).handleImageLoadError).toBe(own);
  });
});
