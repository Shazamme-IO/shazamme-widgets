// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { clip, dedupeFaults, doneMessage, stripNodes, fault, limitFaults, pageMessage, QA_PROBE_VERSION } from './qa-limits';
import { goodPayload } from './qa-test-helpers';
import type { QaPayload } from './qa-types';

const payload = goodPayload() as unknown as QaPayload;
const exempt = { carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 };
const listed = { footerSmallTap: 0 };

describe('limits', () => {
  it('clips strings to 500 characters', () => {
    expect(clip('x'.repeat(900))).toHaveLength(500);
    expect(clip('short')).toBe('short');
    expect(fault('RQA-O', 'e'.repeat(600), 'd'.repeat(600))).toEqual({ rule: 'RQA-O', element: 'e'.repeat(500), detail: 'd'.repeat(500) });
  });

  it('keeps 200 faults then adds one RQA-TRUNCATED', () => {
    const many = Array.from({ length: 250 }, (_, i) => fault('RQA-T', `#e${i}`, 'd'));
    const out = limitFaults(many);
    expect(out).toHaveLength(201);
    expect(out[200].rule).toBe('RQA-TRUNCATED');
    expect(out[200].detail).toContain('50');
    expect(out.slice(0, 200).every((f) => f.rule === 'RQA-T')).toBe(true);
  });

  it('does not truncate exactly 200', () => {
    const out = limitFaults(Array.from({ length: 200 }, () => fault('RQA-S', 'a', 'b')));
    expect(out).toHaveLength(200);
    expect(out.some((f) => f.rule === 'RQA-TRUNCATED')).toBe(false);
  });

  it('builds the shz-qa-page message exactly as the contract says', () => {
    const msg = pageMessage(payload, '/jobs', [
      { width: 320, faults: [fault('RQA-O', '#dm_content > div', 'scrollWidth 352 > 320')], exempt, listed: { footerSmallTap: 2 }, buttons: { total: 6, failing: 1 } },
    ]);
    expect(msg).toEqual({
      type: 'shz-qa-page',
      v: 1,
      run: payload.run,
      token: payload.token,
      probe: QA_PROBE_VERSION,
      page: '/jobs',
      widths: [
        { width: 320, faults: [{ rule: 'RQA-O', element: '#dm_content > div', detail: 'scrollWidth 352 > 320' }], exempt, listed: { footerSmallTap: 2 }, buttons: { total: 6, failing: 1 } },
      ],
    });
  });

  it('applies the fault limit inside a page message', () => {
    const faults = Array.from({ length: 300 }, () => fault('RQA-T', 'a', 'b'));
    const msg = pageMessage(payload, '/', [{ width: 320, faults, exempt, listed, buttons: { total: 0, failing: 0 } }]);
    expect(msg.widths[0].faults).toHaveLength(201);
  });

  it('builds the shz-qa-done message', () => {
    expect(doneMessage(payload, ['/x at 320px: load timeout'])).toEqual({
      type: 'shz-qa-done',
      v: 1,
      run: payload.run,
      token: payload.token,
      probe: QA_PROBE_VERSION,
      errors: ['/x at 320px: load timeout'],
    });
  });

  it('clips and caps done errors', () => {
    const msg = doneMessage(payload, Array.from({ length: 150 }, () => 'e'.repeat(700)));
    expect(msg.errors).toHaveLength(100);
    expect(msg.errors[0]).toHaveLength(500);
  });

  it('puts the per-width listed counts in the page message', () => {
    const msg = pageMessage(payload, '/', [{ width: 320, faults: [], exempt, listed: { footerSmallTap: 3 }, buttons: { total: 0, failing: 0 } }]);
    expect(msg.widths[0].listed).toEqual({ footerSmallTap: 3 });
  });

  it('reports one element once per rule, keeping both details, and never posts the node', () => {
    const el = document.createElement('p');
    const other = document.createElement('p');
    const out = dedupeFaults([
      fault('RQA-C', 'p', 'cut off', el),
      fault('RQA-C', 'p', 'word too wide', el),
      fault('RQA-C', 'p', 'cut off', other),
      fault('RQA-G', 'p', 'edge', el),
      fault('RQA-V', 'p', 'overlap'),
      fault('RQA-V', 'p', 'overlap'),
    ]);
    expect(out).toHaveLength(5);
    expect(out[0].detail).toBe('cut off; word too wide');
    const clean = stripNodes(out);
    expect(clean.every((f) => !('node' in f))).toBe(true);
    expect(() => structuredClone(clean)).not.toThrow();
  });

  it('dedupe does not mutate the original fault and ends a clipped detail with an ellipsis', () => {
    const el = document.createElement('p');
    const first = fault('RQA-C', 'p', 'a'.repeat(480), el);
    const out = dedupeFaults([first, fault('RQA-C', 'p', 'b'.repeat(100), el)]);
    expect(first.detail).toBe('a'.repeat(480));
    expect(out[0]).not.toBe(first);
    expect(out[0].detail).toHaveLength(500);
    expect(out[0].detail.endsWith('…')).toBe(true);
  });
});
