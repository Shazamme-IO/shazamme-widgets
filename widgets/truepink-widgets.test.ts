// @vitest-environment jsdom
// Widget-level behaviour shared by the six TruePink 2027 widgets: the paste stubs' fallback finds the real root,
// two copies on one page stay independent, a re-run (the Duda editor re-runs on every settings change) neither
// stacks listeners nor changes the DOM, and visitors who ask for reduced motion start paused.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { mountMany, reducedMotion } from './_truepink-test-kit';

const here = dirname(fileURLToPath(import.meta.url));
const tile = (name: string) => ({ logo: 'https://cdn.test/l.webp', name, link: '/x' });
const pair = (n: number) => ({ title: `Pair ${n}`, body: 'b', link1Label: 'L', link1Url: '/a', image1: 'https://cdn.test/1.webp', image2: 'https://cdn.test/2.webp' });
const site = (name: string, market: string) => ({ name, market, type: 'Recruitment', link: 'https://example.com/' });
const heroBlocks = [
  { type: 'select', label: 'Campaign focus', extra: 'A | one\nB | two' },
  { type: 'step', label: '01', text: 'First' },
  { type: 'step', label: '02', text: 'Second' },
  { type: 'grid', label: 'G1', text: 'g' },
  { type: 'grid', label: 'G2', text: 'g' },
  { type: 'calc', label: 'Spend | Hires', extra: '100 | 4', text: 'Cost' },
  { type: 'bars', extra: '10, 50, 90' },
  { type: 'result', text: 'one' },
];

const WIDGETS: Array<{ name: string; root: string; pause: string | null; config: Record<string, unknown> }> = [
  { name: 'truepink-chrome-art', root: '.shm-tpca', pause: '.shm-tpca-pause', config: {} },
  { name: 'better-together', root: '.shm-tg', pause: '.shm-tg-pause', config: { items: [pair(1), pair(2)] } },
  { name: 'ats-floating-gallery', root: '.shm-ats', pause: '.shm-ats-pause', config: { tiles: [tile('A'), tile('B')] } },
  { name: 'studio-hero-visual', root: '.shm-hv', pause: '.shm-hv-pause', config: { frame: 'spatial', title: 'T', blocks: heroBlocks } },
  { name: 'product-artwork', root: '.shm-pa', pause: '.shm-pa-pause', config: { heading: 'H' } },
  { name: 'showcase-filter', root: '.shm-sf', pause: null, config: { items: [site('A', 'Australia'), site('B', 'USA')] } },
];

describe.each(WIDGETS)('$name', ({ name, root, pause, config }) => {
  let restore = () => undefined as void;
  afterEach(() => restore());

  it('paste stubs fall back to the real root class', () => {
    const rootClass = readFileSync(join(here, name, 'content.hbs'), 'utf8').match(/^<div class="([\w-]+)/)![1];
    expect(`.${rootClass}`).toBe(root);
    for (const f of ['duda-paste.js', 'duda-paste-jsdelivr.js']) {
      expect(readFileSync(join(here, name, f), 'utf8').match(/element\.querySelector\("([^"]+)"\)/)![1], f).toBe(root);
    }
  });

  it('two copies on one page stay independent', () => {
    restore = reducedMotion(false);
    const { elements: [a, b] } = mountMany(name, [config, config]);
    if (pause) {
      a.querySelector<HTMLButtonElement>(pause)!.click();
      expect(a.querySelector(root)!.classList.contains('is-paused')).toBe(true);
      expect(b.querySelector(root)!.classList.contains('is-paused')).toBe(false);
      expect(b.querySelector(pause)!.getAttribute('aria-pressed')).toBe('false');
    } else {
      a.querySelector<HTMLButtonElement>('.shm-sf-filter[data-value="USA"]')!.click();
      expect([...a.querySelectorAll<HTMLElement>('.shm-sf-item')].map((li) => li.hidden)).toEqual([true, false]);
      expect([...b.querySelectorAll<HTMLElement>('.shm-sf-item')].map((li) => li.hidden)).toEqual([false, false]);
    }
  });

  it('a re-run leaves the same DOM and one set of listeners', () => {
    restore = reducedMotion(false);
    const { elements: [a], run } = mountMany(name, [config]);
    const first = a.innerHTML.replace(/shm-hv-sel-\d+/g, 'ID').replace(/-\d+"/g, '"').replace(/#([\w-]+)-\d+\)/g, '#$1)');
    run(0);
    const second = a.innerHTML.replace(/shm-hv-sel-\d+/g, 'ID').replace(/-\d+"/g, '"').replace(/#([\w-]+)-\d+\)/g, '#$1)');
    expect(second).toBe(first);
    if (pause) {
      a.querySelector<HTMLButtonElement>(pause)!.click();
      expect(a.querySelector(pause)!.getAttribute('aria-pressed')).toBe('true');
    } else {
      a.querySelector<HTMLButtonElement>('.shm-sf-filter[data-value="USA"]')!.click();
      expect(a.querySelectorAll('.shm-sf-filter')).toHaveLength(3);
      expect([...a.querySelectorAll<HTMLElement>('.shm-sf-item')].map((li) => li.hidden)).toEqual([true, false]);
    }
  });

  it.skipIf(!pause)('starts paused when the visitor prefers reduced motion', () => {
    restore = reducedMotion(true);
    const { elements: [a] } = mountMany(name, [config]);
    expect(a.querySelector(root)!.classList.contains('is-paused')).toBe(true);
    expect(a.querySelector(pause!)!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('studio-hero-visual picker', () => {
  it('announces its result line politely', () => {
    const { elements: [a] } = mountMany('studio-hero-visual', [{ blocks: heroBlocks }]);
    expect(a.querySelector('[data-type="result"] .shm-hv-text')!.getAttribute('aria-live')).toBe('polite');
    const { elements: [b] } = mountMany('studio-hero-visual', [{ blocks: [heroBlocks[0]] }]);
    const live = b.querySelector('[data-type="select"] .shm-hv-result')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    const select = b.querySelector('select')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    expect(live.textContent).toBe('two');
  });
});
