// ATS Floating Gallery: the Studio's orbit-glass panel (spatial-system.css): a gradient glass card with the
// title and lead inside, a grid of ATS logo tiles that lift on hover and focus, two pink orbit rings behind,
// and a slow float (glass-float). Tiles, title and links are rendered by the HTML tab, so they are real
// links before this script runs. The script sets the columns, checks the links (other sites open in a new
// tab, as in the Studio), and wires the Pause / Resume button, the offscreen pause and reduced motion.
// Registered as window.ShazammeWidget["ats-floating-gallery"]. No SDK, no network calls.

import type { DudaData } from '../../core/config';
import { clampInt, flag, pick, safeUrl, text } from '../../core/site-jobs';
import { cleanHref, wireMotion } from '../../core/motion';
import { wireSpatial } from '../../core/spatial';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const FRAMES = ['rings', 'spatial'] as const;

export interface Settings {
  frame: (typeof FRAMES)[number];
  columns: { d: number; t: number; m: number };
  float: boolean;
  showRings: boolean;
  showPause: boolean;
  pauseLabel: string;
  resumeLabel: string;
}

export function readSettings(c: Record<string, unknown>): Settings {
  return {
    frame: pick(c.frame, FRAMES, 'rings'),
    columns: {
      d: clampInt(c.columnsDesktop, 5, 1, 8),
      t: clampInt(c.columnsTablet, 4, 1, 8),
      m: clampInt(c.columnsMobile, 3, 1, 6),
    },
    float: flag(c.float, true),
    showRings: flag(c.showRings, true),
    showPause: flag(c.showPause, true),
    pauseLabel: text(c.pauseLabel) || 'Pause motion',
    resumeLabel: text(c.resumeLabel) || 'Resume motion',
  };
}

const EDITOR_NOTE = 'ATS Floating Gallery: add at least one tile (logo, name and link) in the Content editor.';
const teardowns = new WeakMap<HTMLElement, () => void>();

export default function atsFloatingGallery({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-ats');
  if (!root) return;
  const s = readSettings(data?.config ?? {});
  root.querySelector('.shm-ats-empty')?.remove();

  root.querySelectorAll<HTMLElement>('.shm-ats-cell').forEach((cell) => {
    if (!text(cell.querySelector('.shm-ats-name')?.textContent)) cell.remove();
  });
  root.querySelectorAll<HTMLAnchorElement>('a.shm-ats-tile').forEach((a) => cleanHref(a, safeUrl));
  root.querySelectorAll<HTMLImageElement>('.shm-ats-logo').forEach((img) => {
    if (!safeUrl(img.getAttribute('src') ?? '')) img.remove();
  });

  root.style.setProperty('--shm-ats-cols-d', String(s.columns.d));
  root.style.setProperty('--shm-ats-cols-t', String(s.columns.t));
  root.style.setProperty('--shm-ats-cols-m', String(s.columns.m));
  root.dataset.frame = s.frame;
  root.classList.toggle('no-float', !s.float);
  root.classList.toggle('no-rings', !s.showRings);

  if (!root.querySelector('.shm-ats-cell') && data?.inEditor) {
    root.querySelector('.shm-ats-grid')?.insertAdjacentHTML('beforebegin', `<p class="shm-ats-empty">${EDITOR_NOTE}</p>`);
  }

  const button = root.querySelector<HTMLButtonElement>('.shm-ats-pause');
  const spatial = s.frame === 'spatial';
  if (button) button.hidden = !s.showPause || (!s.float && !spatial);
  const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
  const stopTilt = spatial ? wireSpatial(root, 'shm-ats', motion.isPaused) : () => undefined;
  teardowns.set(element, () => { motion.teardown(); stopTilt(); });
  root.classList.add('is-ready');
}
