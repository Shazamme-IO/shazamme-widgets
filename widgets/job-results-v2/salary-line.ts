// The salary line on both job cards, so the two cannot drift. Whitespace-only and zero-or-below values count as
// empty (core/salary shownText), which lets the existing fallback from salaryText to salary run. It adds no new
// source: salaryFrom / salaryTo and realSalaryFrom / realSalaryTo are never read here.
// A job whose isDisplaySalary is false (core/salary isSalaryHidden) shows no salary line on either card.

import type { Job } from '../../core/types';
import { isSalaryHidden, shownText } from '../../core/salary';

export interface SalaryOptions {
  /** The modern card puts the recruiter's wording (salaryText) first; the classic card has only ever shown salary. */
  wording: boolean;
}

export function cardSalary(job: Job, { wording }: SalaryOptions): string {
  const row = job as Record<string, unknown>;
  if (isSalaryHidden(row)) return '';
  const salary = shownText(row.salary);
  return wording ? shownText(row.salaryText) || salary : salary;
}
