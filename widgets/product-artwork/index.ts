// Product Artwork: the Studio's product artworks and signature cards. The artwork is the Studio's own markup
// (artworks.ts, generated from the Studio), so it looks identical; every word in it is a slot the site builder
// can replace (artTexts, one line per slot). The card copy (kicker, heading, text, feature list, link) renders
// in the HTML tab, so it is real HTML before this script runs. The script places the artwork, applies the
// Studio panel classes for the layout (editorial card, wide or standard signature panel, artwork only), and
// wires the pointer tilt (atelier.js and signature.js), the Pause / Resume button and the motion pauses.
// Registered as window.ShazammeWidget["product-artwork"]. No SDK, no network calls.

import type { DudaData } from '../../core/config';
import { esc, flag, pick, safeUrl, text } from '../../core/site-jobs';
import { cleanHref, glueArrow, mediaUrl, wireMotion } from '../../core/motion';
import { ARTWORKS, type Artwork } from './artworks';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const LAYOUTS = ['editorial', 'wide', 'card', 'art'] as const;
export const THEMES = ['auto', 'light', 'dark'] as const;
const ARTWORK_KEYS = Object.keys(ARTWORKS);
const TILT_MIN_WIDTH = 761;
const SLOT = /⟦(\d+|IMG)⟧/g;
const teardowns = new WeakMap<HTMLElement, () => void>();
let uid = 0;

export interface Settings {
  artwork: string;
  layout: (typeof LAYOUTS)[number];
  theme: (typeof THEMES)[number];
  label: string;
  words: string[];
  image: string;
  hoverTilt: boolean;
  showPause: boolean;
  pauseLabel: string;
  resumeLabel: string;
}

export function readSettings(c: Record<string, unknown>, wordsFromHtml = ''): Settings {
  // Not text(): it trims, and a leading blank line means "keep the Studio wording" for the first slot.
  const typed = typeof c.artTexts === 'string' && c.artTexts.trim() ? c.artTexts : wordsFromHtml;
  const words = typed.split(/\r?\n/).map((w) => w.trim());
  return {
    artwork: pick(c.artwork, ARTWORK_KEYS, 'crm-workspace'),
    layout: pick(c.layout, LAYOUTS, 'editorial'),
    theme: pick(c.theme, THEMES, 'auto'),
    label: text(c.artLabel),
    words,
    image: safeUrl(mediaUrl(c.artImage)),
    hoverTilt: flag(c.hoverTilt, true),
    showPause: flag(c.showPause, true),
    pauseLabel: text(c.pauseLabel) || 'Pause motion',
    resumeLabel: text(c.resumeLabel) || 'Resume motion',
  };
}

/** The Studio markup with each slot filled: a typed line where one is given, else the Studio wording. */
export function artworkHtml(art: Artwork, words: readonly string[], image: string): string {
  const n = ++uid;
  return art.html
    .replace(SLOT, (_, slot: string) => (slot === 'IMG' ? esc(image || art.image) : esc(words[Number(slot)] || art.texts[Number(slot)] || '')))
    .replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${id}-${n}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${id}-${n})`);
}

function isDark(art: Artwork, s: Settings): boolean {
  return s.theme === 'auto' ? art.night : s.theme === 'dark';
}

function applyLayout(root: HTMLElement, art: Artwork, s: Settings): void {
  const frame = root.querySelector<HTMLElement>('.shm-pa-frame');
  const card = root.querySelector<HTMLElement>('.shm-pa-card');
  const copy = root.querySelector<HTMLElement>('.shm-pa-copy');
  if (!frame || !card || !copy) return;
  const dark = isDark(art, s);
  const tones = art.tone.split(' ').filter(Boolean);
  frame.className = 'shm-pa-frame' + (s.layout === 'editorial' ? ' editorial-grid' : '');
  card.className = 'shm-pa-card';
  card.removeAttribute('style');
  if (s.layout === 'editorial') {
    card.classList.add('editorial-card', dark ? 'night' : 'light', ...tones);
    if (art.vars) card.setAttribute('style', art.vars);
    copy.className = 'shm-pa-copy block-copy';
    copy.querySelector('.shm-pa-over')?.setAttribute('class', 'shm-pa-over block-kicker');
    copy.querySelector('.shm-pa-head')?.setAttribute('class', 'shm-pa-head');
  } else {
    card.classList.add('sig-panel', ...tones);
    if (s.layout === 'wide') card.classList.add('sig-wide');
    if (dark) card.classList.add('sig-dark');
    copy.className = 'shm-pa-copy sig-copy';
    copy.querySelector('.shm-pa-over')?.setAttribute('class', 'shm-pa-over sig-over');
    copy.querySelector('.shm-pa-head')?.setAttribute('class', 'shm-pa-head sig-head');
  }
  copy.hidden = s.layout === 'art' || !copy.textContent?.trim();
  const features = copy.querySelector<HTMLElement>('.sig-features');
  if (features) features.hidden = s.layout === 'editorial' || !features.children.length;
}

function wireTilt(root: HTMLElement, canTilt: () => boolean): () => void {
  const win = root.ownerDocument.defaultView;
  const target = (e: Event) => {
    const host = e.target instanceof Element ? e.target.closest<HTMLElement>('.atelier-art, .sig-art') : null;
    if (!host) return null;
    const isSig = host.classList.contains('sig-art');
    const stage = host.querySelector<HTMLElement>(isSig ? '.sig-art-stage' : '.scene');
    return stage ? { host, stage, prefix: isSig ? '--sig' : '--art', x: isSig ? 8 : 6, y: isSig ? 10 : 8 } : null;
  };
  const move = (e: PointerEvent) => {
    const t = target(e);
    if (!t || !canTilt() || e.pointerType === 'touch' || (win && win.innerWidth < TILT_MIN_WIDTH)) return;
    const r = t.host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    t.stage.style.setProperty(`${t.prefix}-ry`, `${((e.clientX - r.left - r.width / 2) / r.width) * t.y}deg`);
    t.stage.style.setProperty(`${t.prefix}-rx`, `${(-(e.clientY - r.top - r.height / 2) / r.height) * t.x}deg`);
  };
  const reset = () => root.querySelectorAll<HTMLElement>('.scene, .sig-art-stage').forEach((st) => {
    ['--art-rx', '--art-ry', '--sig-rx', '--sig-ry'].forEach((p) => st.style.removeProperty(p));
  });
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', reset);
  return () => {
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', reset);
    reset();
  };
}

export default function productArtwork({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-pa');
  const slot = root?.querySelector<HTMLElement>('.shm-pa-art');
  if (!root || !slot) return;
  const s = readSettings(data?.config ?? {}, root.querySelector('.shm-pa-words')?.textContent ?? '');
  const art = ARTWORKS[s.artwork];
  root.dataset.artwork = s.artwork;
  root.dataset.layout = s.layout;

  slot.innerHTML = artworkHtml(art, s.words, s.image);
  // A label makes the artwork one image for screen readers; without one it stays decoration, as in the Studio.
  const drawn = slot.firstElementChild;
  if (s.label && drawn) {
    slot.removeAttribute('aria-hidden');
    drawn.removeAttribute('aria-hidden');
    drawn.setAttribute('role', 'img');
    drawn.setAttribute('aria-label', s.label);
  } else {
    slot.setAttribute('aria-hidden', 'true');
  }
  applyLayout(root, art, s);
  root.querySelectorAll<HTMLAnchorElement>('a.shm-pa-link').forEach((a) => { cleanHref(a, safeUrl); glueArrow(a); });

  const stops: Array<() => void> = [];
  const button = root.querySelector<HTMLButtonElement>('.shm-pa-pause');
  if (button) button.hidden = !s.showPause || !s.hoverTilt;
  const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
  stops.push(motion.teardown);
  if (s.hoverTilt) stops.push(wireTilt(root, () => !motion.isPaused()));
  teardowns.set(element, () => stops.splice(0).forEach((stop) => stop()));
  root.classList.add('is-ready');
}
