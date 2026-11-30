export type Rgb = [number, number, number];

export interface ParsedColor {
  rgb: Rgb;
  alpha: number;
}

const OPAQUE_ALPHA = 0.9;
const RGB_RE = /^rgba?\(([^()]*)\)$/;

// Only plain rgb()/rgba() values are understood. oklch, lab, color(), color-mix(), var() and anything else
// return null, and every check built on a null colour is skipped: the probe never guesses a contrast.
// The keyword `transparent` (and an empty value, which jsdom returns) is a known fully transparent colour.
export function parseColor(c: string): ParsedColor | null {
  const text = c.trim().toLowerCase();
  if (text === 'transparent' || text === '') return { rgb: [0, 0, 0], alpha: 0 };
  const m = RGB_RE.exec(text);
  if (!m) return null;
  const v = m[1].split(/[,/]|\s+/).map((x) => x.trim()).filter(Boolean);
  if (v.length !== 3 && v.length !== 4) return null;
  const nums = v.map((x) => (/^-?\d*\.?\d+(e-?\d+)?%?$/i.test(x) ? parseFloat(x) : NaN));
  if (nums.some((n) => Number.isNaN(n)) || v.slice(0, 3).some((x) => x.endsWith('%'))) return null;
  const alpha = v.length === 4 ? (v[3].endsWith('%') ? nums[3] / 100 : nums[3]) : 1;
  return { rgb: [nums[0], nums[1], nums[2]], alpha };
}

// Alpha of a colour, or null when it cannot be read.
export function alphaOf(c: string): number | null {
  return parseColor(c)?.alpha ?? null;
}

// Opaque-enough colour as [r,g,b], or null when it is transparent, translucent or unreadable.
export function rgbOf(c: string): Rgb | null {
  const p = parseColor(c);
  return p && p.alpha >= OPAQUE_ALPHA ? p.rgb : null;
}

export function luminance(v: Rgb): number {
  const f = v.map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Colour a button's label sits on: its own fill, or the first opaque ancestor fill. Null when a gradient,
// image, translucent or unreadable colour is involved, so the contrast check is skipped.
export function effectiveBackground(
  el: Element,
  styleOf: (e: Element) => CSSStyleDeclaration,
): Rgb | null {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const s = styleOf(n);
    if (s.backgroundImage !== 'none' && s.backgroundImage !== '') return null;
    const p = parseColor(s.backgroundColor);
    if (!p) return null;
    if (p.alpha >= OPAQUE_ALPHA) return p.rgb;
    if (p.alpha > 0) return null;
  }
  return [255, 255, 255];
}
