// A Default filter (e.g. Default Country "United Kingdom,Scotland,Ireland") made the
// matching side-filter values unclickable and removed their tick box, so visitors
// could not filter on them. Runs the real narrowToDefault and mergedFilters from
// legacy.js, plus source checks on the render path.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8').replace(/\r\n/g, '\n');

function extract(marker: string): string {
  const start = src.indexOf(marker);
  expect(start, `${marker} not found`).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`${marker} not terminated`);
}

type Filters = Record<string, unknown[]>;

const helpers = `
  ${src.match(/const sideFilterTypes = .*;/)![0]}
  ${extract('const narrowToDefault = (selected, defaults) =>')};
`;

const narrowToDefault = new Function(`${helpers} return narrowToDefault;`)() as (
  selected: unknown[] | undefined,
  defaults: unknown[] | undefined,
) => unknown[];

const mergedFilters = (activeFilter: Filters, defaultFilter: Filters): Filters =>
  new Function(
    'activeFilter',
    'defaultFilter',
    `${helpers} return (${extract('let mergedFilters = () =>').replace('let mergedFilters = ', '')})();`,
  )(activeFilter, defaultFilter);

const ukDefaults = ['United Kingdom', 'Scotland', 'Ireland'];

describe('narrowToDefault', () => {
  it('ticking a default value narrows to it', () => {
    expect(narrowToDefault(['Ireland'], ukDefaults)).toEqual(['Ireland']);
  });

  it('ignores case and spaces around the configured values', () => {
    expect(narrowToDefault(['Ireland'], ['United Kingdom', ' ireland'])).toEqual(['Ireland']);
  });

  it('no overlap keeps the visitor values plus the defaults', () => {
    expect(narrowToDefault(['France'], ukDefaults)).toEqual(['France', ...ukDefaults]);
  });

  it('nothing ticked leaves the defaults', () => {
    expect(narrowToDefault(undefined, ukDefaults)).toEqual(ukDefaults);
  });
});

describe('mergedFilters', () => {
  it('a ticked default country narrows the search to it', () => {
    expect(mergedFilters({ country: ['Ireland'] }, { country: ukDefaults }).country).toEqual(['Ireland']);
  });

  it('nothing ticked searches all the defaults', () => {
    expect(mergedFilters({}, { country: ukDefaults }).country).toEqual(ukDefaults);
  });

  it('a typed keyword is still added to the default keyword, not narrowed', () => {
    expect(mergedFilters({ keyword: ['nurse', 'icu'] }, { keyword: ['nurse'] }).keyword).toEqual(['nurse', 'icu', 'nurse']);
  });
});

describe('side-filter rendering', () => {
  it('every filter value is clickable, default or not', () => {
    expect(src).not.toMatch(/data-rel="\$\{!defaultFilter\[type\]/);
  });

  it('tick boxes are never stripped from active values', () => {
    expect(src).not.toContain(`.not('[data-rel=filter-toggle]').find('input[type=checkbox]').remove()`);
  });

  it('ticked state comes from the visitor selections, not the merged defaults', () => {
    expect(src).not.toMatch(/ux\.show(Sub)?Filters\([^\n]*,\s*active(,\s*\[\])?\);/);
  });
});
