// @vitest-environment jsdom
// Studio Hero Visual runs the built bundle against the markup Duda renders from content.hbs, with the real
// block lists of the Studio pages (VARIANTS.md).
import { describe, it, expect, beforeEach } from 'vitest';
import { codeKeys, designSelectorsMissing, mount, promptKeys, settingsKeys } from '../_truepink-test-kit';
import { costPer, parseBars, parseOptions } from './index';

const W = 'studio-hero-visual';
const loxo = {
  topLabel: 'shazamme / Connected workflow', title: 'Loxo + Shazamme',
  blocks: [
    { type: 'step', label: '01', text: 'Your Loxo environment' },
    { type: 'step', label: '02', text: 'Shazamme Integration Layer' },
    { type: 'note', text: 'Object, direction and permissions agreed during implementation.' },
    { type: 'sample', text: 'Illustrative workflow, not a live product interface.' },
  ],
};

describe('studio-hero-visual bundle', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('prints every line of the card as HTML text and joins steps with a line', async () => {
    const el = await mount(W, loxo);
    expect(el.querySelector('.shm-hv-title')!.textContent).toBe('Loxo + Shazamme');
    expect(el.textContent).toContain('Your Loxo environment');
    expect(el.textContent).toContain('Illustrative workflow, not a live product interface.');
    expect(el.querySelectorAll('.shm-hv-vline')).toHaveLength(1);
    const root = el.querySelector<HTMLElement>('.shm-hv')!;
    expect([root.dataset.frame, root.dataset.theme, root.dataset.accent]).toEqual(['float', 'dark', 'blue']);
  });

  it('no line between steps when turned off; grid cells share one two-column grid', async () => {
    const el = await mount(W, { ...loxo, stepLines: 'false', blocks: [...loxo.blocks, { type: 'grid', label: 'A', text: 'a' }, { type: 'grid', label: 'B', text: 'b' }] });
    expect(el.querySelectorAll('.shm-hv-vline')).toHaveLength(0);
    const grids = el.querySelectorAll('.shm-hv-grid');
    expect(grids).toHaveLength(1);
    expect(grids[0].querySelectorAll('[data-type="grid"]')).toHaveLength(2);
  });

  it('campaign picker changes the result line (Shoutlab)', async () => {
    const el = await mount(W, { frame: 'spatial', blocks: [
      { type: 'select', label: 'Campaign focus', extra: 'Candidate reactivation | Segment first.\nJob promotion | Schedule updates.' },
      { type: 'result', text: 'Segment first.' },
    ] });
    const select = el.querySelector<HTMLSelectElement>('select')!;
    expect(el.querySelector<HTMLLabelElement>('label')!.htmlFor).toBe(select.id);
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    expect(el.querySelector('[data-type="result"] .shm-hv-text')!.textContent).toBe('Schedule updates.');
  });

  it('cost calculator works and bars are drawn (KaboomIQ)', async () => {
    const el = await mount(W, { blocks: [
      { type: 'calc', label: 'Campaign spend | Hires', extra: '2500 | 25', text: 'Cost per selected outcome' },
      { type: 'bars', extra: '24, 48, 37, 900, x' },
    ] });
    expect(el.querySelector('output')!.textContent).toBe('100');
    const [, outcomes] = [...el.querySelectorAll<HTMLInputElement>('input')];
    outcomes.value = '0';
    outcomes.dispatchEvent(new Event('input'));
    expect(el.querySelector('output')!.textContent).toBe('—');
    const bars = [...el.querySelectorAll<HTMLElement>('[data-type="bars"] i')].map((i) => i.style.height);
    expect(bars).toEqual(['24%', '48%', '37%', '100%']);
  });

  it('run button swaps the result line (AI & MCP)', async () => {
    const el = await mount(W, { blocks: [{ type: 'run', label: 'Run illustrative workflow', text: 'Ready.', extra: 'Draft prepared.' }] });
    const out = el.querySelector('.shm-hv-result')!;
    expect(out.getAttribute('aria-live')).toBe('polite');
    expect(out.textContent).toBe('Ready.');
    el.querySelector<HTMLButtonElement>('.shm-hv-run')!.click();
    expect(out.textContent).toBe('Draft prepared.');
  });

  it('escapes typed text and treats an unknown type as a note', async () => {
    const el = await mount(W, { blocks: [{ type: 'evil', text: '<img src=x onerror=alert(1)>' }, { type: 'select', label: '<b>x</b>', extra: '<i>a</i> | <i>b</i>' }] });
    expect(el.querySelector('img, b > b, option i')).toBeNull();
    expect(el.querySelector<HTMLElement>('.shm-hv-block')!.dataset.type).toBe('note');
  });

  it('spatial labels the pause button as in the Studio and the button toggles aria-pressed', async () => {
    const el = await mount(W, { frame: 'spatial', chip1Label: 'AUDIENCE', chip1Text: 'ATS-connected segments' });
    const b = el.querySelector<HTMLButtonElement>('.shm-hv-pause')!;
    expect(b.textContent).toBe('Pause spatial motion');
    b.click();
    expect([b.getAttribute('aria-pressed'), b.textContent]).toEqual(['true', 'Enable spatial motion']);
    expect(el.querySelector('.shm-hv-chip-1')!.textContent).toContain('ATS-connected segments');
  });

  it('empty: a note in the editor, nothing extra on the live site', async () => {
    expect((await mount(W, {})).querySelector('.shm-hv-empty')).toBeNull();
    expect((await mount(W, {}, true)).querySelector('.shm-hv-empty')).not.toBeNull();
  });

  it('helpers', () => {
    expect(parseOptions('A | one\n\nB')).toEqual([{ label: 'A', result: 'one' }, { label: 'B', result: '' }]);
    expect(parseBars('5,-3, 101')).toEqual([5, 0, 100]);
    expect(costPer(10, 4)).toBe('2.5');
  });

  it('settings.json, the Content Editor prompts and the code read the same keys', () => {
    const top = settingsKeys(W);
    expect(new Set(promptKeys(W))).toEqual(new Set([...top, 'type', 'label', 'text', 'extra']));
    expect(codeKeys(W).every((k) => top.includes(k))).toBe(true);
    expect(designSelectorsMissing(W)).toEqual([]);
  });
});
