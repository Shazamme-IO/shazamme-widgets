// Studio Hero Visual: the HTML-drawn hero cards of the Shazamme 2027 Studio (the connector workflow card,
// the product workspace cards, the AI workspace card and the editorial cards), as one widget. The HTML tab
// prints every block's text as visible HTML styled by its type, so the copy is indexable before the script
// runs. The script adds what CSS cannot: the lines between steps, the two-column grid groups, the bar chart,
// and the three Studio demos (campaign picker, cost calculator, illustrative run button), plus the Pause /
// Resume button, the spatial tilt (spatial-system.js) and the offscreen and reduced-motion pause.
// Registered as window.ShazammeWidget["studio-hero-visual"]. No SDK, no network calls.

import type { DudaData } from '../../core/config';
import { esc, flag, pick, text } from '../../core/site-jobs';
import { wireMotion } from '../../core/motion';
import { wireSpatial } from '../../core/spatial';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const FRAMES = ['float', 'spatial'] as const;
export const THEMES = ['dark', 'light'] as const;
export const ACCENTS = ['pink', 'blue', 'green', 'purple'] as const;
export const DENSITIES = ['regular', 'compact'] as const;
export const BLOCK_TYPES = ['step', 'grid', 'user', 'assistant', 'note', 'sample', 'result', 'select', 'calc', 'bars', 'run'] as const;

export interface Settings {
  frame: (typeof FRAMES)[number];
  theme: (typeof THEMES)[number];
  accent: (typeof ACCENTS)[number];
  density: (typeof DENSITIES)[number];
  stepLines: boolean;
  showPause: boolean;
  pauseLabel: string;
  resumeLabel: string;
}

export function readSettings(c: Record<string, unknown>): Settings {
  const frame = pick(c.frame, FRAMES, 'float');
  return {
    frame,
    theme: pick(c.theme, THEMES, 'dark'),
    accent: pick(c.accent, ACCENTS, "blue"),
    density: pick(c.density, DENSITIES, 'regular'),
    stepLines: flag(c.stepLines, true),
    showPause: flag(c.showPause, true),
    pauseLabel: text(c.pauseLabel) || (frame === 'spatial' ? 'Pause spatial motion' : 'Pause motion'),
    resumeLabel: text(c.resumeLabel) || (frame === 'spatial' ? 'Enable spatial motion' : 'Resume motion'),
  };
}

const EDITOR_NOTE = 'Studio Hero Visual: add a title or at least one block in the Content editor. VARIANTS.md has the text for every Studio page.';
const MAX_BARS = 24;
const teardowns = new WeakMap<HTMLElement, () => void>();
// The card as the HTML tab rendered it. The builders rewrite blocks in place, so every run starts from this.
const originals = new WeakMap<HTMLElement, string>();
let uid = 0;

const part = (b: Element, cls: string) => text(b.querySelector(cls)?.textContent);
const pipe = (s: string) => s.split('|').map((x) => x.trim());

/** "01 | text" lines become option and result; numbers from "2500 | 25". */
export function parseOptions(extra: string): Array<{ label: string; result: string }> {
  return extra
    .split(/\r?\n/)
    .map((l) => pipe(l))
    .filter(([label]) => !!label)
    .map(([label, result = '']) => ({ label, result }));
}

export function parseBars(extra: string): number[] {
  return extra
    .split(/[,\s]+/)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n))
    .slice(0, MAX_BARS)
    .map((n) => Math.max(0, Math.min(100, n)));
}

export function costPer(spend: number, outcomes: number): string {
  return outcomes > 0 && spend >= 0 ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(spend / outcomes) : '—';
}

function resultFor(shell: HTMLElement): HTMLElement | null {
  return shell.querySelector<HTMLElement>('.shm-hv-block[data-type="result"] .shm-hv-text, .shm-hv-block[data-type="run"] .shm-hv-result');
}

function buildSelect(block: HTMLElement, shell: HTMLElement, stops: Array<() => void>): void {
  const options = parseOptions(part(block, '.shm-hv-extra'));
  if (!options.length) return void block.remove();
  const id = `shm-hv-sel-${++uid}`;
  block.innerHTML =
    `<label class="shm-hv-label" for="${id}">${esc(part(block, '.shm-hv-label'))}</label>` +
    `<select class="shm-hv-select" id="${id}">${options.map((o, i) => `<option value="${i}">${esc(o.label)}</option>`).join('')}</select>`;
  const select = block.querySelector('select')!;
  // The line the picker changes is announced politely; a card with no result line gets one under the picker.
  let live = resultFor(shell);
  if (!live) {
    block.insertAdjacentHTML('beforeend', '<p class="shm-hv-result"></p>');
    live = block.querySelector<HTMLElement>('.shm-hv-result');
  }
  live?.setAttribute('aria-live', 'polite');
  const change = () => {
    const out = live;
    const chosen = options[Number(select.value)];
    if (out && chosen?.result) out.textContent = chosen.result;
  };
  select.addEventListener('change', change);
  stops.push(() => select.removeEventListener('change', change));
}

function buildCalc(block: HTMLElement, stops: Array<() => void>): void {
  const [spendLabel = 'Campaign spend', outcomeLabel = 'Outcomes'] = pipe(part(block, '.shm-hv-label'));
  const [spend = '2500', outcomes = '25'] = pipe(part(block, '.shm-hv-extra'));
  const caption = part(block, '.shm-hv-text');
  const num = (v: string) => (Number.isFinite(Number(v)) ? String(Number(v)) : '0');
  block.innerHTML =
    '<div class="shm-hv-formgrid">' +
    `<label>${esc(spendLabel)}<input min="0" name="spend" type="number" value="${esc(num(spend))}"></label>` +
    `<label>${esc(outcomeLabel)}<input min="0" name="outcome" type="number" value="${esc(num(outcomes))}"></label></div>` +
    `<div class="shm-hv-metric"><output aria-live="polite">${esc(costPer(Number(spend), Number(outcomes)))}</output></div>` +
    (caption ? `<p class="shm-hv-caption">${esc(caption)}</p>` : '');
  const [a, b] = [...block.querySelectorAll('input')];
  const out = block.querySelector('output')!;
  const input = () => { out.textContent = costPer(Number(a.value), Number(b.value)); };
  [a, b].forEach((i) => i.addEventListener('input', input));
  stops.push(() => [a, b].forEach((i) => i.removeEventListener('input', input)));
}

function buildBars(block: HTMLElement): void {
  const bars = parseBars(part(block, '.shm-hv-extra'));
  if (!bars.length) return void block.remove();
  block.setAttribute('aria-hidden', 'true');
  block.style.setProperty('--shm-hv-bars', String(bars.length));
  block.innerHTML = bars.map((h) => `<i style="height:${h}%"></i>`).join('');
}

function buildRun(block: HTMLElement, stops: Array<() => void>): void {
  const label = part(block, '.shm-hv-label') || 'Run illustrative workflow';
  const before = part(block, '.shm-hv-text');
  const after = part(block, '.shm-hv-extra');
  block.innerHTML = `<button type="button" class="shm-hv-run">${esc(label)}</button><p class="shm-hv-result" aria-live="polite">${esc(before)}</p>`;
  const button = block.querySelector('button')!;
  const click = () => { if (after) block.querySelector('.shm-hv-result')!.textContent = after; };
  button.addEventListener('click', click);
  stops.push(() => button.removeEventListener('click', click));
}

/** Lines between consecutive steps, and consecutive grid cells wrapped in one two-column grid. */
function shapeBlocks(shell: HTMLElement, s: Settings): void {
  const blocks = [...shell.querySelectorAll<HTMLElement>(':scope > .shm-hv-block')];
  let grid: HTMLElement | null = null;
  blocks.forEach((b, i) => {
    const type = b.dataset.type;
    const prev = blocks[i - 1]?.dataset.type;
    if (type === 'step' && prev === 'step' && s.stepLines) b.insertAdjacentHTML('beforebegin', '<div class="shm-hv-vline" aria-hidden="true"></div>');
    if (type === 'grid') {
      if (prev !== 'grid' || !grid) {
        grid = shell.ownerDocument.createElement('div');
        grid.className = 'shm-hv-grid';
        b.before(grid);
      }
      grid.append(b);
    } else grid = null;
  });
}

export default function studioHeroVisual({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-hv');
  const shell = root?.querySelector<HTMLElement>('.shm-hv-shell');
  if (!root || !shell) return;
  const s = readSettings(data?.config ?? {});
  const original = originals.get(shell);
  if (original === undefined) originals.set(shell, shell.innerHTML);
  else shell.innerHTML = original;
  root.dataset.frame = s.frame;
  root.dataset.theme = s.theme;
  root.dataset.accent = s.accent;
  root.dataset.density = s.density;
  shell.querySelector('.shm-hv-empty')?.remove();

  const stops: Array<() => void> = [];
  shell.querySelectorAll<HTMLElement>('.shm-hv-block').forEach((b) => {
    const type = (BLOCK_TYPES as readonly string[]).includes(b.dataset.type ?? '') ? b.dataset.type : 'note';
    b.dataset.type = type;
    const hasText = !!(part(b, '.shm-hv-label') || part(b, '.shm-hv-text') || part(b, '.shm-hv-extra'));
    if (!hasText) return void b.remove();
    if (type === 'select') buildSelect(b, shell, stops);
    else if (type === 'calc') buildCalc(b, stops);
    else if (type === 'bars') buildBars(b);
    else if (type === 'run') buildRun(b, stops);
  });
  shapeBlocks(shell, s);

  const empty = !shell.querySelector('.shm-hv-block') && !shell.querySelector('.shm-hv-title');
  if (empty && data?.inEditor) shell.insertAdjacentHTML('beforeend', `<p class="shm-hv-empty">${EDITOR_NOTE}</p>`);
  root.classList.toggle('is-empty', empty);

  const button = root.querySelector<HTMLButtonElement>('.shm-hv-pause');
  if (button) button.hidden = !s.showPause;
  const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
  stops.push(motion.teardown);
  if (s.frame === 'spatial') stops.push(wireSpatial(root.querySelector<HTMLElement>('.shm-hv-scene'), 'shm-hv', motion.isPaused));
  teardowns.set(element, () => stops.splice(0).forEach((stop) => stop()));
  root.classList.add('is-ready');
}
