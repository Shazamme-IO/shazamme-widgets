export type Rgb = [number, number, number];

function parts(c: string): number[] | null {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return null;
  return m[1].split(/[,/]|\s+/).map((x) => x.trim()).filter(Boolean).map((x) => parseFloat(x));
}

export function alphaOf(c: string): number {
  const v = parts(c);
  if (!v) return 0;
  return v.length > 3 ? v[3] : 1;
}

// Opaque-enough colour as [r,g,b], or null when it is transparent or not an rgb() value.
export function rgbOf(c: string): Rgb | null {
  const v = parts(c);
  if (!v || v.length < 3) return null;
  if (v.length > 3 && v[3] < 0.9) return null;
  return [v[0], v[1], v[2]];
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

// Colour a button's label sits on: its own fill, or the first opaque ancestor fill. Null when a
// gradient or image is involved (cannot be measured from computed colours), so the check is skipped.
export function effectiveBackground(
  el: Element,
  styleOf: (e: Element) => CSSStyleDeclaration,
): Rgb | null {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const s = styleOf(n);
    if (s.backgroundImage !== 'none' && s.backgroundImage !== '') return null;
    const rgb = rgbOf(s.backgroundColor);
    if (rgb) return rgb;
    if (alphaOf(s.backgroundColor) > 0) return null;
  }
  return [255, 255, 255];
}
