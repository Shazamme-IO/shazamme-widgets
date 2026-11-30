import { describe, expect, it } from 'vitest';
import { alphaOf, contrastRatio, parseColor, rgbOf } from './qa-color';

describe('colour parsing never guesses', () => {
  it('reads rgb and rgba in comma and space forms', () => {
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ rgb: [10, 20, 30], alpha: 1 });
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual({ rgb: [10, 20, 30], alpha: 0.5 });
    expect(parseColor('rgb(10 20 30 / 50%)')).toEqual({ rgb: [10, 20, 30], alpha: 0.5 });
  });

  it('parses percentage channels and clamps alpha to 0..1', () => {
    expect(parseColor('rgb(100% 0% 0%)')).toEqual({ rgb: [255, 0, 0], alpha: 1 });
    expect(parseColor('rgb(50%, 50%, 50%)')?.rgb[0]).toBeCloseTo(127.5);
    expect(parseColor('rgba(0, 0, 0, 1.5)')?.alpha).toBe(1);
    expect(parseColor('rgba(0, 0, 0, -0.2)')?.alpha).toBe(0);
    expect(parseColor('rgb(0 0 0 / 250%)')?.alpha).toBe(1);
    expect(parseColor('rgb(300, -5, 0)')?.rgb).toEqual([255, 0, 0]);
  });

  it('treats transparent as known and fully transparent', () => {
    expect(alphaOf('rgba(0, 0, 0, 0)')).toBe(0);
    expect(alphaOf('transparent')).toBe(0);
  });

  it.each([
    'oklch(0.7 0.1 200)',
    'lab(50% 40 59)',
    'color(display-p3 1 0 0)',
    'color-mix(in srgb, rgb(0, 0, 0) 50%, white)',
    'var(--brand)',
    'rgb(var(--r), 0, 0)',
    'hsl(10 20% 30%)',
    'currentcolor',
    'rgb(10, 20)',
    'rgb(a, b, c)',
  ])('returns null for %s', (c) => {
    expect(parseColor(c)).toBeNull();
    expect(rgbOf(c)).toBeNull();
    expect(alphaOf(c)).toBeNull();
  });

  it('rgbOf is null for a translucent colour', () => {
    expect(rgbOf('rgba(0, 0, 0, 0.5)')).toBeNull();
    expect(rgbOf('rgb(0, 0, 0)')).toEqual([0, 0, 0]);
  });

  it('computes a contrast ratio', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0);
  });
});
