// @vitest-environment jsdom
// Filter tick boxes were top-aligned and nudged down a fixed 3px, so they sat low on
// some sites and high on others. The widget injects one rule that centres each row.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8').replace(/\r\n/g, '\n');

new Function(readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8'))();
const jQuery = (window as unknown as { jQuery: unknown }).jQuery;

const start = src.indexOf('const FilterTickStyle = ');
const end = src.indexOf('const prettifyClearButtons = ');
const centreFilterTicks = new Function('$', `${src.slice(start, end)} return centreFilterTicks;`)(jQuery) as () => void;

describe('centreFilterTicks', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it('centres every filter row on its label', () => {
    centreFilterTicks();
    const style = document.getElementById('shm-jr-ticks');
    expect(style?.textContent).toMatch(/\.section-job-result-filter \.filter-toggle \{\s*align-items: center;\s*\}/);
  });

  it('adds the rule once however many Job Results widgets are on the page', () => {
    centreFilterTicks();
    centreFilterTicks();
    expect(document.querySelectorAll('#shm-jr-ticks')).toHaveLength(1);
  });

  it('runs when the widget starts', () => {
    expect(src).toMatch(/prettifyClearButtons\(ux\.el\);\n\s+centreFilterTicks\(\);/);
  });
});
