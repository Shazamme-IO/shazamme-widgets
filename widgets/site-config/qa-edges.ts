// Ported from six-tests.mjs tests 5 and 6 (Paula's responsive tests), mapped onto the contract's rules:
//   test 5 (text at least 32px from the edge at 1300 to 768, 15px at 480 and below) -> RQA-G
//   test 6 (a word wider than its box) -> RQA-C, (a button label that wraps) -> RQA-BTN
// Tests 1 (drag overflow) is RQA-O. Tests 2 (zoom), 3 (stack spacing) and 4 (column gap) have no rule in the
// contract and are not ported. Unlike six-tests, hidden/off-screen/closed UI is skipped (as sweep.mjs does) and
// carousel peeks are counted as exempt, otherwise every off-screen slide would fault.
import { CAROUSEL, type Dom } from './qa-dom';
import { fault } from './qa-limits';
import type { Exempt, Fault } from './qa-types';

const SMALL_MARGIN_MAX_WIDTH = 480;
const SMALL_MARGIN_PX = 15;
const MID_MARGIN_MAX_WIDTH = 1300;
const MID_MARGIN_PX = 32;
const WRAP_LINE_RATIO = 1.6;
const DEFAULT_LINE_HEIGHT_PX = 20;
const SLACK_PX = 2;

function minMargin(iw: number): number {
  if (iw <= SMALL_MARGIN_MAX_WIDTH) return SMALL_MARGIN_PX;
  if (iw <= MID_MARGIN_MAX_WIDTH) return MID_MARGIN_PX;
  return 0;
}

export function edgeMarginFaults(d: Dom, exempt: Exempt): Fault[] {
  const min = minMargin(d.iw);
  if (!min) return [];
  const out: Fault[] = [];
  d.doc.querySelectorAll('h1,h2,h3,p,li').forEach((t) => {
    if (!d.vis(t) || d.hidden(t) || !(t.textContent ?? '').trim()) return;
    if (t.closest(CAROUSEL)) {
      exempt.carouselPeek++;
      return;
    }
    const r = t.getBoundingClientRect();
    const right = d.iw - r.right;
    if (r.x < min - 0.5 || right < min - 0.5) {
      out.push(fault('RQA-G', d.sel(t), `text ${Math.round(r.x)}px from the left and ${Math.round(right)}px from the right, needs ${min}px: ${d.snip(t)}`, t));
    }
  });
  return out;
}

export function wordFaults(d: Dom, exempt: Exempt): Fault[] {
  const out: Fault[] = [];
  d.doc.querySelectorAll('h1,h2,h3,p,a.dmButtonLink').forEach((node) => {
    const t = node as HTMLElement;
    if (!d.vis(t) || d.hidden(t)) return;
    if (t.closest(CAROUSEL)) {
      exempt.carouselPeek++;
      return;
    }
    if (t.scrollWidth > t.clientWidth + SLACK_PX && t.clientWidth > 0) {
      out.push(fault('RQA-C', d.sel(t), `word wider than its box: scrollWidth ${t.scrollWidth} > clientWidth ${t.clientWidth}: ${d.snip(t)}`, t));
    }
    if (t.matches('a.dmButtonLink')) {
      const lh = parseFloat(d.cs(t).lineHeight) || DEFAULT_LINE_HEIGHT_PX;
      const span = t.querySelector('.text') || t;
      if (span.getBoundingClientRect().height > lh * WRAP_LINE_RATIO) {
        out.push(fault('RQA-BTN', d.sel(t), `button label wraps onto more than one line: ${d.snip(t)}`, t));
      }
    }
  });
  return out;
}
