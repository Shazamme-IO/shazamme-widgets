// @vitest-environment jsdom
// Product Artwork runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, settingsKeys } from '../_truepink-test-kit';
import { ARTWORKS } from './artworks';
import { artworkHtml } from './index';

const W = 'product-artwork';

describe('product-artwork bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('renders the default home card: copy in the HTML, the Studio CRM artwork, editorial classes', async () => {
    const el = await mount(W, { heading: 'Turn relationships into revenue.', over: 'Marketing CRM & Automation', linkLabel: 'Explore ↗', linkUrl: '/shoutlab-recruitment-marketing-automation' });
    const card = el.querySelector<HTMLElement>('.shm-pa-card')!;
    expect([...card.classList]).toEqual(expect.arrayContaining(['editorial-card', 'light', 'atelier-marketing']));
    expect(card.getAttribute('style')).toContain('--tone:#f621a4');
    expect(el.querySelector('.shm-pa-head')!.textContent).toBe('Turn relationships into revenue.');
    expect(el.querySelector('.atelier-art .campaign-window')).not.toBeNull();
    expect(el.querySelector('.atelier-art')!.textContent).toContain('Candidate reactivation');
    expect(el.querySelector('.atelier-art')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('every artwork renders with no slot markers left and unique SVG ids per copy', () => {
    for (const [key, art] of Object.entries(ARTWORKS)) {
      const html = artworkHtml(art, [], 'https://cdn.test/a.webp');
      expect(html, key).not.toMatch(/⟦/);
      expect(art.texts.length + (art.html.includes('⟦IMG') ? 1 : 0), key).toBeGreaterThan(0);
    }
    const chart = ARTWORKS['analytics-chart'];
    const [a, b] = [artworkHtml(chart, [], ''), artworkHtml(chart, [], '')];
    const id = (h: string) => h.match(/id="([^"]+)"/)![1];
    expect(id(a)).not.toBe(id(b));
    expect(a).toContain(`url(#${id(a)})`);
  });

  it('typed words replace the Studio wording line by line and are escaped', async () => {
    const el = await mount(W, { artwork: 'ats-orbit', artTexts: '\n<b>99+</b>' });
    const art = el.querySelector('.atelier-art')!;
    expect(art.querySelector('b b')).toBeNull();
    expect(art.textContent).toContain('<b>99+</b>');
    expect(art.textContent).toContain(ARTWORKS['ats-orbit'].texts[0]);
  });

  it('signature layouts use the Studio panel classes and show the features; dark follows the Studio', async () => {
    const el = await mount(W, { artwork: 'sig-integrations-1', layout: 'card', heading: 'H', features: [{ number: '01', title: 'T', text: 'x' }] });
    const card = el.querySelector<HTMLElement>('.shm-pa-card')!;
    expect(card.classList.contains('sig-panel')).toBe(true);
    expect(card.classList.contains('sig-dark')).toBe(ARTWORKS['sig-integrations-1'].night);
    expect(el.querySelector<HTMLElement>('.sig-features')!.hidden).toBe(false);
    expect(el.querySelector('.sig-art .sig-art-stage')).not.toBeNull();
    const wide = await mount(W, { artwork: 'crm-workspace', layout: 'wide', heading: 'H' });
    expect(wide.querySelector('.shm-pa-card')!.classList.contains('sig-wide')).toBe(true);
  });

  it('photo artworks use the chosen photo, and only a safe address', async () => {
    const el = await mount(W, { artwork: 'websites-photo', artImage: 'javascript:alert(1)' });
    expect(el.querySelector('img')!.getAttribute('src')).toBe(ARTWORKS['websites-photo'].image);
    const el2 = await mount(W, { artwork: 'websites-photo', artImage: { url: 'https://cdn.test/p.webp' } });
    expect(el2.querySelector('img')!.getAttribute('src')).toBe('https://cdn.test/p.webp');
  });

  it('art layout hides the copy; an unknown artwork falls back to the CRM mock; pause toggles aria-pressed', async () => {
    const el = await mount(W, { artwork: 'nope', layout: 'art', heading: 'H' });
    expect(el.querySelector<HTMLElement>('.shm-pa-copy')!.hidden).toBe(true);
    expect(el.querySelector('.campaign-window')).not.toBeNull();
    const b = el.querySelector<HTMLButtonElement>('.shm-pa-pause')!;
    b.click();
    expect(b.getAttribute('aria-pressed')).toBe('true');
  });

  it('an artwork label makes it one labelled image; blank keeps it hidden', async () => {
    const labelled = await mount(W, { artLabel: 'Campaign workspace and candidate chat' });
    const art = labelled.querySelector('.atelier-art')!;
    expect(art.getAttribute('role')).toBe('img');
    expect(art.getAttribute('aria-label')).toBe('Campaign workspace and candidate chat');
    expect(art.hasAttribute('aria-hidden')).toBe(false);
    expect(labelled.querySelector('.shm-pa-art')!.hasAttribute('aria-hidden')).toBe(false);
    const plain = await mount(W, {});
    expect(plain.querySelector('.shm-pa-art')!.getAttribute('aria-hidden')).toBe('true');
    expect(plain.querySelector('.atelier-art')!.getAttribute('role')).toBeNull();
  });

  it('settings.json, the Content Editor prompts and the code read the same keys', () => {
    const top = settingsKeys(W);
    expect(new Set(promptKeys(W))).toEqual(new Set([...top, 'number', 'title']));
    expect(codeKeys(W).every((k) => top.includes(k))).toBe(true);
    expect(designSelectorsMissing(W)).toEqual([]);
  });
});
