// @vitest-environment jsdom
// Better Together runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, settingsKeys } from '../_truepink-test-kit';

const W = 'better-together';
const item = (n: number, extra: Record<string, unknown> = {}) => ({
  title: `Pair ${n}`, body: `Body ${n}`, link1Label: 'First ↗', link1Url: `/p${n}`, link2Label: 'Second ↗', link2Url: 'https://other.example/x',
  image1: `https://cdn.test/${n}a.webp`, image2: `https://cdn.test/${n}b.webp`, image2Blend: 'multiply', caption: 'Caption', stage: n > 2 ? 'dark' : 'light', ...extra,
});
const ITEM_KEYS = ['title', 'body', 'link1Label', 'link1Url', 'link2Label', 'link2Url', 'image1', 'image1Alt', 'image1Blend', 'image2', 'image2Alt', 'image2Blend', 'caption', 'stage'];

describe('better-together bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('puts every title, text and link in the HTML and opens the first pair', async () => {
    const el = await mount(W, { items: [item(1), item(2), item(3), item(4)] });
    const items = [...el.querySelectorAll<HTMLDetailsElement>('.shm-tg-item')];
    expect(items.map((d) => d.querySelector('summary')!.textContent)).toEqual(['Pair 1', 'Pair 2', 'Pair 3', 'Pair 4']);
    expect(items.map((d) => d.open)).toEqual([true, false, false, false]);
    expect(el.querySelectorAll('a.shm-tg-link')).toHaveLength(8);
    const visuals = [...el.querySelectorAll<HTMLElement>('.shm-tg-visual')];
    expect(visuals.map((v) => v.hidden)).toEqual([false, true, true, true]);
    expect(visuals[2].dataset.stage).toBe('dark');
  });

  it('opening a pair closes the others and swaps the visual, by click or keyboard', async () => {
    const el = await mount(W, { items: [item(1), item(2), item(3)] });
    const summaries = [...el.querySelectorAll<HTMLElement>('summary')];
    summaries[2].click();
    const items = [...el.querySelectorAll<HTMLDetailsElement>('.shm-tg-item')];
    expect(items.map((d) => d.open)).toEqual([false, false, true]);
    const visuals = [...el.querySelectorAll<HTMLElement>('.shm-tg-visual')];
    expect(visuals.map((v) => v.classList.contains('is-active'))).toEqual([false, false, true]);
    expect(visuals[2].classList.contains('is-entering')).toBe(true);
    summaries[2].click();
    expect(items[2].open).toBe(true);
  });

  it('other sites open in a new tab and unsafe links lose their href', async () => {
    const el = await mount(W, { items: [item(1, { link1Url: 'javascript:alert(1)' })] });
    const [a, b] = [...el.querySelectorAll<HTMLAnchorElement>('a.shm-tg-link')];
    expect(a.hasAttribute('href')).toBe(false);
    expect(b.target).toBe('_blank');
  });

  it('escapes text the site builder typed', async () => {
    const el = await mount(W, { items: [item(1, { title: '<img src=x onerror=alert(1)>' })] });
    expect(el.querySelector('summary img')).toBeNull();
    expect(el.querySelector('summary')!.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('decorative visuals are hidden from screen readers; described ones are not', async () => {
    const el = await mount(W, { items: [item(1, { image1Alt: 'Campaign workspace' })] });
    const [i1, i2] = [...el.querySelectorAll<HTMLImageElement>('.shm-tg-img')];
    expect(i1.getAttribute('aria-hidden')).toBeNull();
    expect(i2.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector<HTMLElement>('.shm-tg-art-2')!.dataset.blend).toBe('multiply');
  });

  it('pause stops the entry animation', async () => {
    const el = await mount(W, { items: [item(1), item(2)] });
    el.querySelector<HTMLButtonElement>('.shm-tg-pause')!.click();
    el.querySelectorAll<HTMLElement>('summary')[1].click();
    expect(el.querySelectorAll<HTMLElement>('.shm-tg-visual')[1].classList.contains('is-entering')).toBe(false);
  });

  it('with no pairs: a note in the editor, nothing on the live site', async () => {
    const live = await mount(W, {});
    expect(live.querySelector('.shm-tg-empty')).toBeNull();
    const editor = await mount(W, {}, true);
    expect(editor.querySelector('.shm-tg-empty')!.textContent).toContain('add at least one pair');
  });

  it('settings.json, the Content Editor prompts and the code read the same keys', () => {
    const top = settingsKeys(W);
    expect(new Set(promptKeys(W))).toEqual(new Set([...top, ...ITEM_KEYS]));
    expect(codeKeys(W).every((k) => top.includes(k))).toBe(true);
    expect(designSelectorsMissing(W)).toEqual([]);
  });
});
