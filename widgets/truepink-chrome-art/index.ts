// TruePink Chrome Art: the transparent chrome ribbon from the Shazamme 2027 Studio, with its slow drift
// (chrome-drift) and the reflective sweep masked to the artwork's own alpha (chrome-shine). The image is
// in the HTML tab so it paints before this script (it is the hero's LCP); the script adds the sweep mask,
// the Pause / Resume button, the offscreen pause and the reduced-motion start. No SDK, no network calls.
// Registered as window.ShazammeWidget["truepink-chrome-art"].

import type { DudaData } from '../../core/config';
import { clampInt, flag, safeUrl, text } from '../../core/site-jobs';
import { mediaUrl, wireMotion } from '../../core/motion';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const DEFAULT_IMAGE = 'https://irp.cdn-website.com/aa27d590/dms3rep/multi/ribbon-floating.webp';
export const DEFAULT_ALT = 'Fluid chrome sculpture with silver, blue and pink reflections';

export interface Settings {
  image: string;
  alt: string;
  imageWidth: number;
  imageHeight: number;
  maxWidth: number;
  drift: boolean;
  sweep: boolean;
  showPause: boolean;
  pauseLabel: string;
  resumeLabel: string;
}

export function readSettings(c: Record<string, unknown>): Settings {
  return {
    image: safeUrl(mediaUrl(c.image)) || DEFAULT_IMAGE,
    alt: text(c.alt) || DEFAULT_ALT,
    imageWidth: clampInt(c.imageWidth, 711, 1, 6000),
    imageHeight: clampInt(c.imageHeight, 275, 1, 6000),
    maxWidth: clampInt(c.maxWidth, 880, 120, 2400),
    drift: flag(c.drift, true),
    sweep: flag(c.sweep, true),
    showPause: flag(c.showPause, true),
    pauseLabel: text(c.pauseLabel) || 'Pause artwork motion',
    resumeLabel: text(c.resumeLabel) || 'Enable artwork motion',
  };
}

const teardowns = new WeakMap<HTMLElement, () => void>();

/** A CSS url() value; quotes, backslashes and line breaks are percent-encoded so the value cannot break out. */
export const cssUrl = (u: string): string => `url("${u.replace(/["\\\n\r]/g, (ch) => encodeURIComponent(ch))}")`;

export default function truepinkChromeArt({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-tpca');
  if (!root) return;
  const s = readSettings(data?.config ?? {});

  const img = root.querySelector<HTMLImageElement>('.shm-tpca-img');
  if (img) {
    if (img.getAttribute('src') !== s.image) img.setAttribute('src', s.image);
    img.alt = s.alt;
    img.width = s.imageWidth;
    img.height = s.imageHeight;
  }
  root.querySelector<HTMLElement>('.shm-tpca-frame')?.style.setProperty('max-width', `${s.maxWidth}px`);
  root.querySelector<HTMLElement>('.shm-tpca-shine')?.style.setProperty('--shm-tpca-mask', cssUrl(s.image));
  root.classList.toggle('no-drift', !s.drift);
  root.classList.toggle('no-sweep', !s.sweep);

  const button = root.querySelector<HTMLButtonElement>('.shm-tpca-pause');
  const hasMotion = s.drift || s.sweep;
  if (button) button.hidden = !s.showPause || !hasMotion;
  const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
  teardowns.set(element, motion.teardown);
  root.classList.add('is-ready');
}
