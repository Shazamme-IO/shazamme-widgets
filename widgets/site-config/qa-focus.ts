// RQA-FOCUS (Quinn check 20). For each focusable element, compare its computed outline, box-shadow, border and
// background before and after el.focus({ preventScroll: true }). No visible change AND outline none/0 = fault.
//
// LIMIT: a real Tab-key traversal cannot be simulated by script. A script focus() is the closest a page can
// get: it triggers :focus (and, in Chromium, :focus-visible when the user has not clicked yet) but it cannot
// prove focus order, keyboard traps, or that menus open and close from the keyboard. Quinn's check 20 still
// needs a person or Playwright's keyboard.press('Tab') for those. The pop-up window must be in the foreground
// for :focus styles to apply.
import { MAPS, type Dom } from './qa-dom';
import { fault } from './qa-limits';
import type { Fault } from './qa-types';

const FOCUSABLE =
  'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex],[contenteditable=""],[contenteditable="true"]';
const MAX_FOCUSABLE = 500;

// outline-offset is left out on purpose: Chromium nudges it by 1px on focus even when the outline is none.
function focusStyle(s: CSSStyleDeclaration): string {
  return [
    s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow,
    s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor,
    s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth,
    s.backgroundColor, s.backgroundImage,
  ].join('|');
}

function outlineRemoved(s: CSSStyleDeclaration): boolean {
  return s.outlineStyle === 'none' || s.outlineStyle === 'hidden' || parseFloat(s.outlineWidth) === 0;
}

export function focusFaults(d: Dom): Fault[] {
  const out: Fault[] = [];
  const els = Array.from(d.doc.querySelectorAll(FOCUSABLE)).filter((el) => {
    const h = el as HTMLElement;
    if ((h as HTMLInputElement).disabled || h.tabIndex < 0 || typeof h.focus !== 'function') return false;
    return d.vis(el) && !d.hidden(el) && !el.closest(MAPS);
  });
  for (const el of els.slice(0, MAX_FOCUSABLE) as HTMLElement[]) {
    const before = focusStyle(d.cs(el));
    el.focus({ preventScroll: true });
    if (d.doc.activeElement !== el) continue;
    const afterStyle = d.cs(el);
    const after = focusStyle(afterStyle);
    if (before === after && outlineRemoved(afterStyle)) {
      out.push(fault('RQA-FOCUS', d.sel(el), `no visible focus change (outline ${afterStyle.outlineStyle} ${afterStyle.outlineWidth}): ${d.snip(el) || el.getAttribute('aria-label') || ''}`));
    }
    el.blur();
  }
  return out;
}
