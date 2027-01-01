// Shared motion control for widgets that move on their own: a Pause / Resume button (aria-pressed),
// a pause while the widget is offscreen, and a paused start for visitors who ask for reduced motion.
// State is written as classes on the widget root, so the CSS decides what stops:
//   is-paused     the visitor paused it, or prefers reduced motion and has not resumed it
//   is-resumed    the visitor pressed Resume while their system asks for reduced motion
//   is-offscreen  the widget is out of the viewport
// Returns a teardown, because the Duda editor re-runs a widget on every settings change.

export interface MotionOptions {
  root: HTMLElement;
  button: HTMLButtonElement | null;
  pauseLabel: string;
  resumeLabel: string;
  onChange?: (paused: boolean) => void;
}

export interface MotionControl {
  isPaused: () => boolean;
  teardown: () => void;
}

const OFFSCREEN_MARGIN = '80px';

export function wireMotion(o: MotionOptions): MotionControl {
  const { root, button } = o;
  const win = root.ownerDocument.defaultView;
  const reduce = win?.matchMedia?.('(prefers-reduced-motion: reduce)');
  let paused = !!reduce?.matches;
  const stops: Array<() => void> = [];

  const sync = () => {
    root.classList.toggle('is-paused', paused);
    root.classList.toggle('is-resumed', !paused && !!reduce?.matches);
    if (button) {
      button.setAttribute('aria-pressed', String(paused));
      button.textContent = paused ? o.resumeLabel : o.pauseLabel;
    }
    o.onChange?.(paused);
  };

  if (button) {
    const click = () => {
      paused = !paused;
      sync();
    };
    button.addEventListener('click', click);
    stops.push(() => button.removeEventListener('click', click));
  }

  if (reduce) {
    const change = () => {
      paused = reduce.matches;
      sync();
    };
    // Older Safari only has addListener/removeListener.
    if (reduce.addEventListener) reduce.addEventListener('change', change);
    else reduce.addListener(change);
    stops.push(() => (reduce.removeEventListener ? reduce.removeEventListener('change', change) : reduce.removeListener(change)));
  }

  if (win && 'IntersectionObserver' in win) {
    const io = new win.IntersectionObserver(
      (entries) => entries.forEach((e) => root.classList.toggle('is-offscreen', !e.isIntersecting)),
      { rootMargin: OFFSCREEN_MARGIN },
    );
    io.observe(root);
    stops.push(() => io.disconnect());
  }

  sync();
  return {
    isPaused: () => paused,
    teardown: () => stops.splice(0).forEach((stop) => stop()),
  };
}

/** Duda hands an image over as a URL string or as an object holding one. */
export function mediaUrl(v: unknown): string {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return mediaUrl(o.url ?? o.src ?? o.href ?? '');
  }
  return typeof v === 'string' ? v.trim() : '';
}

/** A link the template printed: http(s), a site path or an #anchor stays; anything else loses its href. */
const ARROW_TAIL = /[ \t]+([↗→↘›»])\s*$/;

// Keep a trailing arrow (↗) on the same line as the word before it, so a wrapped link never leaves the
// arrow alone on its own line (Studio links end in " ↗").
export function glueArrow(el: HTMLElement): void {
  const walker = el.ownerDocument.createTreeWalker(el, 4);
  let last: Text | null = null;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n as Text).data.trim()) last = n as Text;
  if (last && ARROW_TAIL.test(last.data)) last.data = last.data.replace(ARROW_TAIL, '\u00a0$1');
}

export function cleanHref(a: HTMLAnchorElement, isSafe: (v: string) => string): void {
  const href = (a.getAttribute('href') ?? '').trim();
  if (/^#[\w-]*$/.test(href) && href.length > 1) return;
  const safe = isSafe(href);
  if (!safe) {
    a.removeAttribute('href');
    a.classList.add('is-unlinked');
    return;
  }
  const win = a.ownerDocument.defaultView;
  let host = '';
  try {
    host = /^https?:\/\//i.test(safe) ? new URL(safe).host : '';
  } catch {
    a.removeAttribute('href');
    a.classList.add('is-unlinked');
    return;
  }
  if (host && !!win && host !== win.location.host) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
}
