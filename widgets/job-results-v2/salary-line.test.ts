// @vitest-environment jsdom
// Whitespace-only or zero-or-below salary values count as empty so the card falls back from salaryText to salary.
// Every other value renders exactly as before, and no new salary source is ever read.

import { describe, it, expect } from 'vitest';
import { renderCards } from './cards';
import { cardSalary } from './salary-line';
import { readConfig } from '../../core/config';
import type { Job, QueryResult } from '../../core/types';

const BASE = {
  jobID: 'example-1',
  jobName: 'Example Role',
  city: 'Exampleville',
  category: 'Example Category',
  jobURL: 'https://example.com/jobs/example-role',
};

const RANGE = '¤10,000 - ¤20,000';

function job(fields: Record<string, unknown>): Job {
  return { ...BASE, ...fields } as unknown as Job;
}

function render(fields: Record<string, unknown>, config: Record<string, unknown> = {}): HTMLElement {
  const host = document.createElement('div');
  renderCards(host, { page: [job(fields)], total: 1 } as unknown as QueryResult, readConfig({ config }));
  return host;
}

function modernRow(fields: Record<string, unknown>): string | null {
  const row = render(fields).querySelector('[data-field="salary"]');
  return row ? row.textContent!.trim() : null;
}

function classicRow(fields: Record<string, unknown>): string | null {
  const row = render(fields, { cardTemplate: 'classic' }).querySelector('.shmSalary');
  return row ? row.textContent!.trim() : null;
}

/** What the cards printed before this change: str(salaryText) || str(salary), and str(salary) on the classic card. */
function before(fields: Record<string, unknown>, wording: boolean): string {
  const s = (v: unknown) => (v == null ? '' : String(v));
  return wording ? s(fields.salaryText) || s(fields.salary) : s(fields.salary);
}

describe('blank salaryText falls back to salary', () => {
  it.each([' ', '   ', '\t', '\n '])('modern card shows salary when salaryText is %j', (blank) => {
    expect(modernRow({ salaryText: blank, salary: RANGE })).toBe(RANGE);
  });

  it('draws no salary row, and so no lone icon, when both are whitespace', () => {
    expect(modernRow({ salaryText: ' ', salary: '  ' })).toBeNull();
    expect(classicRow({ salaryText: ' ', salary: '  ' })).toBeNull();
  });
});

describe('output is unchanged for non-blank data', () => {
  const cases: Array<Record<string, unknown>> = [
    { salary: RANGE },
    { salaryText: 'Competitive', salary: RANGE },
    { salaryText: '+ benefits', salary: RANGE },
    { salaryText: 'Competitive' },
    { salary: '¤15,000' },
    { salary: 45000 },
    { salary: '45000' },
    { salaryText: 'Negotiable', salary: '' },
  ];

  it.each(cases)('modern card: %j', (fields) => {
    expect(cardSalary(job(fields), { wording: true })).toBe(before(fields, true));
    expect(modernRow(fields)).toBe(before(fields, true));
  });

  it.each(cases)('classic card: %j', (fields) => {
    expect(cardSalary(job(fields), { wording: false })).toBe(before(fields, false));
    expect(classicRow(fields) ?? '').toBe(before(fields, false));
  });

  it('keeps wording-only salaryText as written beside a range, adding no figures', () => {
    const fields = { salaryText: '+ benefits', salary: '', salaryFrom: 10000, salaryTo: 20000, currencyCode: 'GBP' };

    expect(modernRow(fields)).toBe('+ benefits');
    expect(classicRow(fields)).toBeNull();
  });
});

describe('no new salary source', () => {
  it('never renders salaryFrom / salaryTo when both strings are blank', () => {
    expect(modernRow({ salaryText: ' ', salary: '', salaryFrom: 10000, salaryTo: 20000, currencyCode: 'GBP' })).toBeNull();
  });

  it('never renders realSalaryFrom / realSalaryTo', () => {
    const fields = { salaryText: '', salary: '', realSalaryFrom: 31337, realSalaryTo: 42424, currencyCode: 'GBP' };

    expect(modernRow(fields)).toBeNull();
    expect(classicRow(fields)).toBeNull();
    expect(render(fields).textContent).not.toMatch(/31,?337|42,?424/);
  });
});

describe('zero and below are no amount', () => {
  it.each([0, -1, '0', '-1', ' 0 ', '0.00'])('salary %j renders no row', (v) => {
    expect(modernRow({ salary: v })).toBeNull();
    expect(classicRow({ salary: v })).toBeNull();
  });

  it('falls back past a zero salaryText to the salary', () => {
    expect(modernRow({ salaryText: 0, salary: RANGE })).toBe(RANGE);
  });
});

describe('settings and layout hooks', () => {
  it('hides the salary row when showSalary is off', () => {
    expect(render({ salary: RANGE }, { showSalary: false }).querySelector('[data-field="salary"]')).toBeNull();
  });

  it('keeps the legacy simple-layout class on the salary row', () => {
    const row = render({ salaryText: ' ', salary: RANGE }, { layout: 'simple' }).querySelector('[data-field="salary"]');

    expect(row?.classList.contains('salaryText')).toBe(true);
  });

  it('escapes the salary text', () => {
    const host = render({ salary: '<img src=x onerror=alert(1)>' });

    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('[data-field="salary"]')?.textContent).toContain('<img');
  });
});

describe('hidden salary (isDisplaySalary)', () => {
  it.each([false, 'false', 'FALSE', 0, '0', 'no', 'off', ' Off '])('%j hides the row on both cards', (v) => {
    const fields = { salaryText: 'Competitive', salary: RANGE, isDisplaySalary: v };

    expect(modernRow(fields)).toBeNull();
    expect(classicRow(fields)).toBeNull();
  });

  it.each([true, 'true', 1, '1', 'yes', 'on', '', ' ', null, undefined, 'unexpected'])('%j shows the salary', (v) => {
    expect(modernRow({ salary: RANGE, isDisplaySalary: v })).toBe(RANGE);
    expect(classicRow({ salary: RANGE, isDisplaySalary: v })).toBe(RANGE);
  });
});
