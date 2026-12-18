// @vitest-environment jsdom
// ATS Floating Gallery runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, read, settingsKeys } from '../_truepink-test-kit';

const W = 'ats-floating-gallery';
const tile = (name: string, link: string, n = 0) => ({ logo: `https://cdn.test/ats-${n}.webp`, name, link });

describe('ats-floating-gallery bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('renders the title, lead and every tile as a real link with its name', async () => {
    const el = await mount(W, { title: 'Works with your ATS.', lead: 'Lead', tiles: [tile('Workday', '/integration-partners-workday'), tile('Spott', 'https://www.shazamme.com/spott', 1)] });
    expect(el.querySelector('.shm-ats-title')!.textContent).toBe('Works with your ATS.');
    const links = [...el.querySelectorAll<HTMLAnchorElement>('a.shm-ats-tile')];
    expect(links.map((a) => a.textContent)).toEqual(['Workday', 'Spott']);
    expect(links[0].getAttribute('href')).toBe('/integration-partners-workday');
    expect(links[0].target).toBe('');
    expect(links[1].target).toBe('_blank');
    expect(links[1].rel).toBe('noopener noreferrer');
  });

  it('sets the columns per breakpoint and drops tiles with no name', async () => {
    const el = await mount(W, { columnsDesktop: '4', columnsTablet: 'x', columnsMobile: '2', tiles: [tile('A', '/a'), tile('', '/b')] });
    const root = el.querySelector<HTMLElement>('.shm-ats')!;
    expect(root.style.getPropertyValue('--shm-ats-cols-d')).toBe('4');
    expect(root.style.getPropertyValue('--shm-ats-cols-t')).toBe('4');
    expect(root.style.getPropertyValue('--shm-ats-cols-m')).toBe('2');
    expect(el.querySelectorAll('.shm-ats-cell')).toHaveLength(1);
  });

  it('float off hides the pause button; float on pauses with aria-pressed', async () => {
    const off = await mount(W, { float: 'false', tiles: [tile('A', '/a')] });
    expect(off.querySelector<HTMLButtonElement>('.shm-ats-pause')!.hidden).toBe(true);
    const on = await mount(W, { tiles: [tile('A', '/a')] });
    const b = on.querySelector<HTMLButtonElement>('.shm-ats-pause')!;
    b.click();
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(on.querySelector('.shm-ats')!.classList.contains('is-paused')).toBe(true);
  });

  it('unsafe tile links lose their href and names are escaped', async () => {
    const el = await mount(W, { tiles: [tile('<b>x</b>', 'javascript:alert(1)')] });
    const a = el.querySelector<HTMLAnchorElement>('a.shm-ats-tile')!;
    expect(a.hasAttribute('href')).toBe(false);
    expect(a.querySelector('b')).toBeNull();
  });

  it('with no tiles: a note in the editor, nothing extra on the live site', async () => {
    expect((await mount(W, {})).querySelector('.shm-ats-empty')).toBeNull();
    expect((await mount(W, {}, true)).querySelector('.shm-ats-empty')).not.toBeNull();
  });

  it('settings.json, the Content Editor prompts and the code read the same keys', () => {
    const top = settingsKeys(W);
    expect(new Set(promptKeys(W))).toEqual(new Set([...top, 'logo', 'name', 'link']));
    expect(codeKeys(W).every((k) => top.includes(k))).toBe(true);
    expect(designSelectorsMissing(W)).toEqual([]);
    expect(read(W, 'duda-ai-prompt-1-tiles.md').match(/^\d+\. logo:/gm)).toHaveLength(15);
  });
});

describe('ats-floating-gallery spatial frame (/integrations hero)', () => {
  it('turns on the back plates and keeps a pause button for the tilt with the float off', async () => {
    const el = await mount(W, { frame: 'spatial', float: 'false', tiles: [tile('A', '/a')] });
    expect(el.querySelector<HTMLElement>('.shm-ats')!.dataset.frame).toBe('spatial');
    expect(el.querySelectorAll('.shm-ats-backplate')).toHaveLength(2);
    expect(el.querySelector<HTMLButtonElement>('.shm-ats-pause')!.hidden).toBe(false);
  });
  it('a tile without a link renders as plain text, never href=""', async () => {
    const el = await mount(W, { tiles: [{ logo: 'https://cdn.test/a.webp', name: 'NoLink' }, { logo: 'https://cdn.test/b.webp', name: 'Linked', link: '/x' }] });
    expect(el.innerHTML).not.toContain('href=""');
    expect(el.querySelectorAll('a.shm-ats-tile')).toHaveLength(1);
    expect(el.querySelector('span.shm-ats-tile .shm-ats-name')!.textContent).toBe('NoLink');
  });

});
