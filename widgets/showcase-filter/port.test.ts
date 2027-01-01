// @vitest-environment jsdom
// Showcase Filter runs the built bundle against the markup Duda renders from content.hbs.
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, settingsKeys } from '../_truepink-test-kit';
import { distinct } from './index';

const W = 'showcase-filter';
const site = (name: string, market: string, type: string, link = 'https://example.com/') => ({ name, market, type, link });
const ITEMS = [site('Ivory Group', 'Australia', 'Recruitment'), site('Nesco', 'USA', 'Staffing'), site('PeopleIN', 'Australia', 'Staffing'), site('Sutherland', 'Global', 'Recruitment')];
const pressed = (el: Element, kind: string) => [...el.querySelectorAll(`.shm-sf-filter[data-kind="${kind}"]`)].map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`);
const visible = (el: Element) => [...el.querySelectorAll<HTMLElement>('.shm-sf-item')].filter((li) => !li.hidden).map((li) => li.querySelector('.shm-sf-name')!.textContent);

describe('showcase-filter bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('every card, name and link is in the HTML; filter groups come from the cards', async () => {
    const el = await mount(W, { items: ITEMS });
    expect(el.querySelectorAll('a.shm-sf-live')).toHaveLength(4);
    expect(el.querySelector('a.shm-sf-live')!.textContent).toBe('Explore live website\u00a0↗');
    expect(pressed(el, 'market')).toEqual(['All:true', 'Australia:false', 'USA:false', 'Global:false']);
    expect(pressed(el, 'type')).toEqual(['All:true', 'Recruitment:false', 'Staffing:false']);
    expect(el.querySelectorAll('[role="group"]')).toHaveLength(2);
    expect(el.querySelector('.shm-sf-status')!.textContent).toBe('');
  });

  it('market and type combine; the count is announced after a choice', async () => {
    const el = await mount(W, { items: ITEMS });
    el.querySelector<HTMLButtonElement>('[data-kind="market"][data-value="Australia"]')!.click();
    expect(visible(el)).toEqual(['Ivory Group', 'PeopleIN']);
    el.querySelector<HTMLButtonElement>('[data-kind="type"][data-value="Staffing"]')!.click();
    expect(visible(el)).toEqual(['PeopleIN']);
    expect(pressed(el, 'market')[1]).toBe('Australia:true');
    expect(el.querySelector('.shm-sf-status')!.textContent).toBe('Showing 1 of 4 websites');
    el.querySelector<HTMLButtonElement>('[data-kind="market"][data-value="Global"]')!.click();
    expect(visible(el)).toEqual([]);
    expect(el.querySelector('.shm-sf-status')!.textContent).toBe('No websites match. Choose another filter.');
    el.querySelector<HTMLButtonElement>('[data-kind="market"][data-value="__all__"]')!.click();
    el.querySelector<HTMLButtonElement>('[data-kind="type"][data-value="__all__"]')!.click();
    expect(visible(el)).toHaveLength(4);
  });

  it('a group with one value, or switched off, shows no buttons', async () => {
    const el = await mount(W, { items: ITEMS.map((i) => ({ ...i, market: 'Australia' })), showTypeFilter: 'false' });
    expect(el.querySelector('.shm-sf-filters')!.children).toHaveLength(0);
  });

  it('escapes typed text, drops unsafe links, other sites open in a new tab', async () => {
    const el = await mount(W, { items: [site('<img src=x onerror=1>', '<b>AU</b>', 'R', 'javascript:alert(1)'), site('B', 'USA', 'S')] });
    expect(el.querySelector('.shm-sf-name img, .shm-sf-filter b')).toBeNull();
    const [bad, good] = [...el.querySelectorAll<HTMLAnchorElement>('a.shm-sf-live')];
    expect(bad.hasAttribute('href')).toBe(false);
    expect(good.target).toBe('_blank');
  });

  it('work style and an empty list', async () => {
    const el = await mount(W, { style: 'work', items: ITEMS });
    expect(el.querySelector<HTMLElement>('.shm-sf')!.dataset.style).toBe('work');
    expect((await mount(W, {}, true)).querySelector('.shm-sf-empty')).not.toBeNull();
    expect((await mount(W, {})).querySelector('.shm-sf-empty')).toBeNull();
  });

  it('distinct keeps first-seen order and ignores case', () => {
    expect(distinct(['USA', 'usa ', 'Australia', ''])).toEqual(['USA', 'Australia']);
  });

  it('settings.json, the Content Editor prompts and the code read the same keys', () => {
    const top = settingsKeys(W);
    expect(new Set(promptKeys(W))).toEqual(new Set([...top, 'name', 'market', 'type', 'link', 'linkLabel', 'image', 'sourceLabel', 'sourceUrl']));
    expect(codeKeys(W).every((k) => top.includes(k))).toBe(true);
    expect(designSelectorsMissing(W)).toEqual([]);
  });
  it('a screenshot without a link is not wrapped in an empty link', async () => {
    const el = await mount(W, { items: [{ name: 'A', market: 'Australia', type: 'Recruitment', image: 'https://cdn.test/a.webp' }] });
    expect(el.innerHTML).not.toContain('href=""');
    expect(el.querySelector('span.shm-sf-picwrap img')).not.toBeNull();
  });

});
