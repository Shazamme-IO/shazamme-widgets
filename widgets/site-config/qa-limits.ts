import type { Fault, QaPayload, WidthResult } from './qa-types';

export const QA_PROBE_VERSION = 'site-config-qa-1';
export const MAX_FAULTS_PER_WIDTH = 200;
export const MAX_FIELD_CHARS = 500;
export const MAX_DONE_ERRORS = 100;

export function clip(value: unknown, max = MAX_FIELD_CHARS): string {
  const text = typeof value === 'string' ? value : String(value ?? '');
  return text.length > max ? text.slice(0, max) : text;
}

export function fault(rule: string, element: unknown, detail: unknown): Fault {
  return { rule, element: clip(element), detail: clip(detail) };
}

// At most 200 faults per page and width, then one RQA-TRUNCATED saying how many were cut.
export function limitFaults(faults: Fault[]): Fault[] {
  const clipped = faults.map((f) => fault(f.rule, f.element, f.detail));
  if (clipped.length <= MAX_FAULTS_PER_WIDTH) return clipped;
  const dropped = clipped.length - MAX_FAULTS_PER_WIDTH;
  return [
    ...clipped.slice(0, MAX_FAULTS_PER_WIDTH),
    fault('RQA-TRUNCATED', '', `${dropped} more faults not listed`),
  ];
}

export function pageMessage(payload: QaPayload, page: string, widths: WidthResult[]) {
  return {
    type: 'shz-qa-page',
    v: 1,
    run: payload.run,
    token: payload.token,
    probe: QA_PROBE_VERSION,
    page,
    widths: widths.map((w) => ({
      width: w.width,
      faults: limitFaults(w.faults),
      exempt: w.exempt,
      buttons: w.buttons,
    })),
  };
}

export function doneMessage(payload: QaPayload, errors: string[]) {
  return {
    type: 'shz-qa-done',
    v: 1,
    run: payload.run,
    token: payload.token,
    probe: QA_PROBE_VERSION,
    errors: errors.slice(0, MAX_DONE_ERRORS).map((e) => clip(e)),
  };
}
