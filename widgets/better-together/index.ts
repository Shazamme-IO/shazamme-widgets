// Better Together: the Studio's "Unlock the power of Shazamme." accordion (together.css + together.js).
// Four pairs of technologies; opening one closes the others and swaps the matching visual on the right,
// which enters with pair-in. The pairs, copy and links are rendered by the HTML tab as <details>, so they
// are real HTML before this script runs and keyboard operable without it. The script adds the one-open
// rule, the visual swap, the gentle pointer tilt (atelier.js), link checks and the Pause / Resume button.
// Registered as window.ShazammeWidget["better-together"]. No SDK, no network calls.

import type { DudaData } from '../../core/config';
import { flag, safeUrl, text } from '../../core/site-jobs';
import { cleanHref, glueArrow, wireMotion } from '../../core/motion';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export interface Settings {
  openFirst: boolean;
  hoverTilt: boolean;
  showPause: boolean;
  pauseLabel: string;
  resumeLabel: string;
}

export function readSettings(c: Record<string, unknown>): Settings {
  return {
    openFirst: flag(c.openFirst, true),
    hoverTilt: flag(c.hoverTilt, true),
    showPause: flag(c.showPause, true),
    pauseLabel: text(c.pauseLabel) || 'Pause motion',
    resumeLabel: text(c.resumeLabel) || 'Resume motion',
  };
}

const EDITOR_NOTE = 'Better Together: add at least one pair (title and text) in the Content editor.';
const TILT_MIN_WIDTH = 761;
const TILT_X_DEG = 6;
const TILT_Y_DEG = 8;
const teardowns = new WeakMap<HTMLElement, () => void>();

function show(items: HTMLDetailsElement[], visuals: HTMLElement[], index: number, animate: boolean): void {
  items.forEach((d, i) => { d.open = i === index; });
  visuals.forEach((v, i) => {
    const on = i === index;
    v.classList.toggle('is-active', on);
    v.classList.toggle('is-entering', on && animate);
    v.hidden = !on;
  });
}

function wireTilt(root: HTMLElement, canTilt: () => boolean): () => void {
  const win = root.ownerDocument.defaultView;
  const move = (e: PointerEvent) => {
    const art = e.target instanceof Element ? e.target.closest<HTMLElement>('.shm-tg-art') : null;
    if (!art || !canTilt() || e.pointerType === 'touch' || (win && win.innerWidth < TILT_MIN_WIDTH)) return;
    const r = art.getBoundingClientRect();
    if (!r.width || !r.height) return;
    art.style.setProperty('--shm-tg-ry', `${((e.clientX - r.left - r.width / 2) / r.width) * TILT_Y_DEG}deg`);
    art.style.setProperty('--shm-tg-rx', `${(-(e.clientY - r.top - r.height / 2) / r.height) * TILT_X_DEG}deg`);
  };
  const reset = () => root.querySelectorAll<HTMLElement>('.shm-tg-art').forEach((a) => {
    a.style.removeProperty('--shm-tg-rx');
    a.style.removeProperty('--shm-tg-ry');
  });
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', reset);
  return () => {
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', reset);
    reset();
  };
}

export default function betterTogether({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-tg');
  if (!root) return;
  const s = readSettings(data?.config ?? {});
  root.querySelector('.shm-tg-empty')?.remove();

  // A pair with no title has nothing to click: drop it and its visual so the two lists stay aligned.
  const allItems = [...root.querySelectorAll<HTMLDetailsElement>('.shm-tg-item')];
  const allVisuals = [...root.querySelectorAll<HTMLElement>('.shm-tg-visual')];
  allItems.forEach((d, i) => {
    if (text(d.querySelector('.shm-tg-summary')?.textContent)) return;
    d.remove();
    allVisuals[i]?.remove();
  });
  const items = [...root.querySelectorAll<HTMLDetailsElement>('.shm-tg-item')];
  const visuals = [...root.querySelectorAll<HTMLElement>('.shm-tg-visual')];

  if (!items.length) {
    root.classList.add('is-empty', 'is-ready');
    if (data?.inEditor) root.insertAdjacentHTML('afterbegin', `<p class="shm-tg-empty">${EDITOR_NOTE}</p>`);
    return;
  }

  root.querySelectorAll<HTMLAnchorElement>('a.shm-tg-link').forEach((a) => { cleanHref(a, safeUrl); glueArrow(a); });
  root.querySelectorAll<HTMLElement>('.shm-tg-body').forEach((p) => { p.hidden = !text(p.textContent); });
  root.querySelectorAll<HTMLImageElement>('.shm-tg-img').forEach((img) => {
    if (!safeUrl(img.getAttribute('src') ?? '')) img.closest('.shm-tg-art')?.remove();
    else img.addEventListener('error', () => img.closest<HTMLElement>('.shm-tg-art')?.setAttribute('hidden', ''), { once: true });
    // A visual with no description is decoration, as in the Studio.
    if (!text(img.getAttribute('alt'))) img.setAttribute('aria-hidden', 'true');
  });

  const stops: Array<() => void> = [];
  const button = root.querySelector<HTMLButtonElement>('.shm-tg-pause');
  if (button) button.hidden = !s.showPause;
  const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
  stops.push(motion.teardown);

  const openIndex = items.findIndex((d) => d.open);
  show(items, visuals, openIndex >= 0 ? openIndex : s.openFirst ? 0 : -1, false);

  items.forEach((d, i) => {
    const summary = d.querySelector('summary');
    if (!summary) return;
    const click = (e: Event) => {
      e.preventDefault();
      show(items, visuals, i, !motion.isPaused());
    };
    summary.addEventListener('click', click);
    stops.push(() => summary.removeEventListener('click', click));
  });

  if (s.hoverTilt) stops.push(wireTilt(root, () => !motion.isPaused()));
  teardowns.set(element, () => stops.splice(0).forEach((stop) => stop()));
  root.classList.add('is-ready');
}
