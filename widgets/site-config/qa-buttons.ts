// RQA-BTN: the Shazamme button standard, ported from platform/standards/BUTTONS.md section 4.
// Height >= 44, side padding >= 20, top padding >= 8, label contrast >= 4.5:1.
import { effectiveBackground, contrastRatio, rgbOf } from './qa-color';
import type { Dom } from './qa-dom';
import { fault } from './qa-limits';
import type { ButtonStats, Fault } from './qa-types';

const BTN_SELECTOR =
  'a.dmButtonLink[data-element-type="dButtonLinkId"], .shm-btn, [class*="-loadmore"], [class*="-chip"]';
const MIN_HEIGHT = 44;
const MIN_SIDE_PAD = 20;
const MIN_VERT_PAD = 8;
const MIN_LABEL_CONTRAST = 4.5;

export function buttonFaults(d: Dom): { faults: Fault[]; stats: ButtonStats } {
  const faults: Fault[] = [];
  let total = 0;
  let failing = 0;
  d.doc.querySelectorAll(BTN_SELECTOR).forEach((b) => {
    if (!b.getClientRects().length || d.cs(b).visibility === 'hidden' || d.hidden(b)) return;
    total++;
    const s = d.cs(b);
    const r = b.getBoundingClientRect();
    const text = ((b as HTMLElement).innerText ?? b.textContent ?? '').trim();
    const t = b.querySelector('.text') || b;
    const tr = t.getBoundingClientRect();
    // padding is measured from the button edge to its .text span, so it is right wherever Duda puts the padding
    const hasIcon = !!b.querySelector('svg,img,i');
    const padL = t === b ? parseFloat(s.paddingLeft) : tr.left - r.left;
    const padR = t === b ? parseFloat(s.paddingRight) : r.right - tr.right;
    const padT = t === b ? parseFloat(s.paddingTop) : tr.top - r.top;
    const padB = t === b ? parseFloat(s.paddingBottom) : r.bottom - tr.bottom;
    const side = hasIcon ? padL : Math.min(padL, padR);
    const vert = Math.min(padT, padB);
    const iconOnly = !text;
    const fails: string[] = [];
    if (r.height < MIN_HEIGHT) fails.push(`height ${Math.round(r.height)} under ${MIN_HEIGHT}`);
    if (iconOnly && r.width < MIN_HEIGHT) fails.push(`width ${Math.round(r.width)} under ${MIN_HEIGHT}`);
    if (!iconOnly && side < MIN_SIDE_PAD) fails.push(`side padding ${Math.round(side)} under ${MIN_SIDE_PAD}`);
    if (!iconOnly && vert < MIN_VERT_PAD) fails.push(`top/bottom padding ${Math.round(vert)} under ${MIN_VERT_PAD}`);
    if (!iconOnly) {
      const fg = rgbOf(s.color);
      const bg = effectiveBackground(b, d.cs);
      if (fg && bg) {
        const ratio = contrastRatio(fg, bg);
        if (ratio < MIN_LABEL_CONTRAST) fails.push(`label contrast ${Math.round(ratio * 100) / 100}:1 under ${MIN_LABEL_CONTRAST}:1`);
      }
    }
    if (fails.length) {
      failing++;
      faults.push(fault('RQA-BTN', d.sel(b), `${fails.join('; ')}: ${text.slice(0, 40)}`, b));
    }
  });
  return { faults, stats: { total, failing } };
}
