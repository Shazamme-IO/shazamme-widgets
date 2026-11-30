import { buttonFaults } from './qa-buttons';
import { controlFaults } from './qa-controls';
import { createDom } from './qa-dom';
import { edgeMarginFaults, wordFaults } from './qa-edges';
import { focusFaults } from './qa-focus';
import { clippedFaults, gutterFaults, overflowFaults, overlapFaults, smallTextFaults, tapFaults } from './qa-layout';
import { widgetFaults } from './qa-widgets';
import type { ButtonStats, Exempt, Fault, MeasureCtx } from './qa-types';

export interface Measurement {
  faults: Fault[];
  exempt: Exempt;
  buttons: ButtonStats;
}

// One pass over a loaded document at its current width. RQA-FOCUS runs last because focusing can change page state.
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
    ...focusFaults(d),
  ];
  return { faults, exempt, buttons: btn.stats };
}
