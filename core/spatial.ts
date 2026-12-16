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
  const setTilt = (rx: number, ry: number) => {
    scene.style.setProperty(`--${prefix}-rx`, `${rx}deg`);
    scene.style.setProperty(`--${prefix}-ry`, `${ry}deg`);
  };
  let frame = 0;
  let visible = true;
  const cancel = () => {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
  };
  /** Pointer leaves: drop the tilt, keep the scroll lift. */
  const resetTilt = () => [`--${prefix}-rx`, `--${prefix}-ry`].forEach((p) => scene.style.removeProperty(p));
  const reset = () => {
    cancel();
    resetTilt();
    scene.style.removeProperty(`--${prefix}-lift`);
  };
  const move = (e: PointerEvent) => {
    if (!visible || isPaused() || e.pointerType === 'touch' || win.innerWidth < MIN_WIDTH) return;
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    setTilt((-(e.clientY - r.top - r.height / 2) / r.height) * TILT_X, ((e.clientX - r.left - r.width / 2) / r.width) * TILT_Y);
  };
  const scroll = () => {
    if (frame || !visible || isPaused() || win.innerWidth < MIN_WIDTH) return;
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      const r = scene.getBoundingClientRect();
      if (r.bottom > 0 && r.top < win.innerHeight) {
        const lift = Math.max(-LIFT_MAX, Math.min(LIFT_MAX, (win.innerHeight / 2 - r.top - r.height / 2) * LIFT_RATE));
        scene.style.setProperty(`--${prefix}-lift`, `${lift}px`);
      }
    });
  };
  scene.addEventListener('pointermove', move);
  scene.addEventListener('pointerleave', resetTilt);
  win.addEventListener('scroll', scroll, { passive: true });
  // Offscreen: no tilt or lift work at all.
  const io = 'IntersectionObserver' in win
    ? new win.IntersectionObserver((entries) => entries.forEach((e) => {
        visible = e.isIntersecting;
        if (!visible) cancel();
      }))
    : null;
  io?.observe(scene);
  return () => {
    scene.removeEventListener('pointermove', move);
    scene.removeEventListener('pointerleave', resetTilt);
    win.removeEventListener('scroll', scroll);
    io?.disconnect();
    reset();
  };
}
