// The Studio's spatial-system.js: the scene tilts towards the pointer (up to 8deg by 11deg) and lifts up to
// 12px with the scroll, on screens 900px and wider, never on touch, never while paused. Returns a teardown.

const MIN_WIDTH = 900;
const TILT_X = 8;
const TILT_Y = 11;
const LIFT_MAX = 12;
const LIFT_RATE = 0.035;

/** scene: the element that tilts; prefix: its CSS variable prefix, e.g. 'shm-hv' sets --shm-hv-rx, --shm-hv-ry, --shm-hv-lift. */
export function wireSpatial(scene: HTMLElement | null, prefix: string, isPaused: () => boolean): () => void {
  const win = scene?.ownerDocument.defaultView;
  if (!win || !scene) return () => undefined;
  const set = (rx: number, ry: number, lift: number) => {
    scene.style.setProperty(`--${prefix}-rx`, `${rx}deg`);
    scene.style.setProperty(`--${prefix}-ry`, `${ry}deg`);
    scene.style.setProperty(`--${prefix}-lift`, `${lift}px`);
  };
  const reset = () => [`--${prefix}-rx`, `--${prefix}-ry`, `--${prefix}-lift`].forEach((p) => scene.style.removeProperty(p));
  const move = (e: PointerEvent) => {
    if (isPaused() || e.pointerType === 'touch' || win.innerWidth < MIN_WIDTH) return;
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    set((-(e.clientY - r.top - r.height / 2) / r.height) * TILT_X, ((e.clientX - r.left - r.width / 2) / r.width) * TILT_Y, 0);
  };
  let ticking = false;
  const scroll = () => {
    if (ticking || isPaused() || win.innerWidth < MIN_WIDTH) return;
    ticking = true;
    win.requestAnimationFrame(() => {
      ticking = false;
      const r = scene.getBoundingClientRect();
      if (r.bottom > 0 && r.top < win.innerHeight) {
        const lift = Math.max(-LIFT_MAX, Math.min(LIFT_MAX, (win.innerHeight / 2 - r.top - r.height / 2) * LIFT_RATE));
        scene.style.setProperty(`--${prefix}-lift`, `${lift}px`);
      }
    });
  };
  scene.addEventListener('pointermove', move);
  scene.addEventListener('pointerleave', reset);
  win.addEventListener('scroll', scroll, { passive: true });
  return () => {
    scene.removeEventListener('pointermove', move);
    scene.removeEventListener('pointerleave', reset);
    win.removeEventListener('scroll', scroll);
    reset();
  };
}
