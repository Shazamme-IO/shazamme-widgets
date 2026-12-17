// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { wireSpatial } from './spatial';

describe('wireSpatial', () => {
  let scene: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = '<div id="s"></div>';
    scene = document.getElementById('s')!;
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    scene.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
  });
  const pointer = (type: string, x: number, y: number) => {
    const e = new Event(type) as PointerEvent;
    Object.assign(e, { clientX: x, clientY: y, pointerType: 'mouse' });
    scene.dispatchEvent(e);
  };

  it('pointer leave drops the tilt but keeps the scroll lift', () => {
    const stop = wireSpatial(scene, 'x', () => false);
    scene.style.setProperty('--x-lift', '5px');
    pointer('pointermove', 200, 0);
    expect(scene.style.getPropertyValue('--x-ry')).toBe('5.5deg');
    expect(scene.style.getPropertyValue('--x-lift')).toBe('5px');
    pointer('pointerleave', 0, 0);
    expect(scene.style.getPropertyValue('--x-ry')).toBe('');
    expect(scene.style.getPropertyValue('--x-lift')).toBe('5px');
    stop();
  });

  it('teardown cancels a pending frame and removes every variable; paused does nothing', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 7);
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const stop = wireSpatial(scene, 'x', () => false);
    window.dispatchEvent(new Event('scroll'));
    expect(raf).toHaveBeenCalledTimes(1);
    stop();
    expect(caf).toHaveBeenCalledWith(7);
    expect(scene.getAttribute('style') ?? '').toBe('');
    const paused = wireSpatial(scene, 'x', () => true);
    pointer('pointermove', 200, 0);
    window.dispatchEvent(new Event('scroll'));
    expect(scene.style.getPropertyValue('--x-ry')).toBe('');
    expect(raf).toHaveBeenCalledTimes(1);
    paused();
    raf.mockRestore();
    caf.mockRestore();
  });
});
