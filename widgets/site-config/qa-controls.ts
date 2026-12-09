// RQA-K (control faults), ported from sweep.mjs checkControls() (Probe CX 26 Nov 2026, lesson 564).
import { MAPS, type Dom } from './qa-dom';
import { alphaOf, contrastRatio, rgbOf } from './qa-color';
import { fault } from './qa-limits';
import type { Fault } from './qa-types';

const LABEL_TOLERANCE_PX = 4;
const LABEL_MAX_GAP_PX = 120;
const RANGE_MAX_FILLED_PX = 16;
export const BUTTON_MIN_CONTRAST = 3;

function textRects(d: Dom, root: Element, skip?: Element): DOMRect[] {
  const rects: DOMRect[] = [];
  const w = d.doc.createTreeWalker(root, 4);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!(n.nodeValue ?? '').trim() || (skip && skip.contains(n)) || !n.parentElement || !d.vis(n.parentElement)) continue;
    const rg = d.doc.createRange();
    rg.selectNodeContents(n);
    for (const q of Array.from(rg.getClientRects())) if (q.height > 0) rects.push(q);
  }
  return rects;
}

// The box is aligned when centred on the label's first line or on the whole label block (multi-line labels).
function labelOffset(d: Dom, inp: Element, lab: Element): number | null {
  const r = inp.getBoundingClientRect();
  const rects = textRects(d, lab, inp);
  if (!rects.length || Math.abs(rects[0].left - r.right) > LABEL_MAX_GAP_PX) return null;
  const first = rects[0];
  const near = rects.filter((q) => Math.abs(q.left - first.left) < 200);
  const blockCentre = (Math.min(...near.map((q) => q.top)) + Math.max(...near.map((q) => q.bottom))) / 2;
  const c = r.top + r.height / 2;
  return Math.min(Math.abs(c - (first.top + first.height / 2)), Math.abs(c - blockCentre));
}

export function controlFaults(d: Dom): Fault[] {
  const out: Fault[] = [];

  d.doc.querySelectorAll('input[type=checkbox],input[type=radio]').forEach((inp) => {
    if (!d.vis(inp) || d.hidden(inp) || inp.closest(MAPS)) return;
    const id = (inp as HTMLInputElement).id;
    const winCss = (d.win as Window & { CSS?: { escape?: (v: string) => string } }).CSS;
    const css = winCss && winCss.escape ? winCss.escape(id) : id.replace(/(["\\])/g, '\\$1');
    const lab = (id && d.doc.querySelector(`label[for="${css}"]`)) || inp.closest('label') || inp.parentElement;
    const off = lab ? labelOffset(d, inp, lab) : null;
    if (lab && off !== null && off > LABEL_TOLERANCE_PX) {
      out.push(fault('RQA-K', d.sel(inp), `checkbox/radio ${Math.round(off)}px off-centre from its label: ${d.snip(lab)}`));
    }
  });

  // a tall range input is fine as a tap target only while its own fill is transparent; a filled one reads as a pill
  d.doc.querySelectorAll('input[type=range]').forEach((inp) => {
    if (!d.vis(inp) || d.hidden(inp)) return;
    const h = inp.getBoundingClientRect().height;
    const fill = alphaOf(d.cs(inp).backgroundColor);
    if (h > RANGE_MAX_FILLED_PX && fill !== null && fill > 0.1) {
      out.push(fault('RQA-K', d.sel(inp), `range input drawn as a filled pill, ${Math.round(h)}px tall`));
    }
  });

  d.doc.querySelectorAll('button, a[class*=utton], a[class*=btn], .dmButtonLink').forEach((b) => {
    if (!d.vis(b) || d.hidden(b) || !d.snip(b)) return;
    const bg = rgbOf(d.cs(b).backgroundColor);
    if (!bg) return;
    const tn = [b, ...Array.from(b.querySelectorAll('*'))].find(
      (e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim()) && d.vis(e),
    );
    const fg = tn && rgbOf(d.cs(tn).color);
    if (!fg) return;
    const ratio = contrastRatio(fg, bg);
    if (ratio < BUTTON_MIN_CONTRAST) {
      out.push(fault('RQA-K', d.sel(b), `button text contrast ${Math.round(ratio * 100) / 100}:1 under ${BUTTON_MIN_CONTRAST}:1: ${d.snip(b)}`));
    }
  });
  return out;
}
