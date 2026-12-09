import { buttonFaults } from './qa-buttons';
import { controlFaults } from './qa-controls';
import { createDom } from './qa-dom';
import { edgeMarginFaults, wordFaults } from './qa-edges';
import { focusFaults } from './qa-focus';
import { clippedFaults, gutterFaults, overflowFaults, overlapFaults, smallTextFaults, tapFaults } from './qa-layout';
import { dedupeFaults, stripNodes } from './qa-limits';
import { widgetFaults } from './qa-widgets';
import type { ButtonStats, Exempt, Fault, Listed, MeasureCtx } from './qa-types';

export interface Measurement {
  faults: Fault[];
  exempt: Exempt;
  listed: Listed;
  buttons: ButtonStats;
}

// RQA-FOCUS for one frame. Run it on its own, one frame at a time with that frame's window focused, and only
// while the pop-up is in front (element.focus() shows no :focus styles otherwise): sibling frames would
// disturb each other's focus.
export function measureFocus(ctx: MeasureCtx): Fault[] {
  try {
    ctx.win.focus();
  } catch {
    // focusing the frame window is best effort
  }
  return stripNodes(focusFaults(createDom(ctx)));
}

// One pass over a loaded document at its current width, without RQA-FOCUS (see measureFocus).
export function measureDocument(ctx: MeasureCtx): Measurement {
  const d = createDom(ctx);
  const exempt: Exempt = { carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 };
  const tap = tapFaults(d, exempt);
  const btn = buttonFaults(d);
  const faults = [
    ...overflowFaults(d),
    ...gutterFaults(d),
    ...overlapFaults(d),
    ...clippedFaults(d, exempt),
    ...tap.faults,
    ...smallTextFaults(d, exempt),
    ...controlFaults(d),
    ...edgeMarginFaults(d, exempt),
    ...wordFaults(d, exempt),
    ...widgetFaults(d),
    ...btn.faults,
  ];
  return {
    faults: stripNodes(dedupeFaults(faults)),
    exempt,
    listed: { footerSmallTap: tap.footerSmallTap },
    buttons: btn.stats,
  };
}
