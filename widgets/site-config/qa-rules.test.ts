// @vitest-environment jsdom
// jsdom has no layout, so every box is mocked with getBoundingClientRect and styles are inline.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buttonFaults } from './qa-buttons';
import { controlFaults } from './qa-controls';
import { createDom, type Dom } from './qa-dom';
import { edgeMarginFaults, wordFaults } from './qa-edges';
import { focusFaults } from './qa-focus';
import { clippedFaults, gutterFaults, overflowFaults, overlapFaults, smallTextFaults, tapFaults } from './qa-layout';
import { measureDocument, measureFocus } from './qa-measure';
import { widgetFaults } from './qa-widgets';
import type { Exempt } from './qa-types';

const fresh = (): Exempt => ({ carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 });

function place<T extends Element>(el: T, left: number, top: number, width: number, height: number): T {
  const rect = { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) };
  (el as unknown as { getBoundingClientRect: () => typeof rect }).getBoundingClientRect = () => rect;
  (el as unknown as { getClientRects: () => unknown[] }).getClientRects = () => [rect];
  return el;
}

function add(html: string, parent: Element = document.body): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  const el = t.content.firstElementChild as HTMLElement;
  parent.appendChild(el);
  return el;
}

function viewport(width: number): Dom {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  return createDom({ doc: document, win: window });
}

function define(el: Element, props: Record<string, number>) {
  for (const [k, v] of Object.entries(props)) Object.defineProperty(el, k, { value: v, configurable: true });
}

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  Object.defineProperty(document.documentElement, 'scrollWidth', { value: 0, configurable: true });
});

describe('RQA-O overflow', () => {
  it('passes when the document fits the viewport', () => {
    const d = viewport(320);
    define(document.documentElement, { scrollWidth: 320 });
    expect(overflowFaults(d)).toEqual([]);
  });

  it('fails and names the element that sticks out', () => {
    const d = viewport(320);
    define(document.documentElement, { scrollWidth: 352 });
    place(add('<div id="wide" style="width:352px">x</div>'), 0, 0, 352, 50);
    const f = overflowFaults(d);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ rule: 'RQA-O', element: 'div#wide' });
    expect(f[0].detail).toContain('scrollWidth 352 > 320');
  });
});

describe('RQA-G gutter', () => {
  const setup = () => {
    const main = add('<div id="dm_content"><section class="section"></section></div>');
    return main.firstElementChild as HTMLElement;
  };

  it('passes a text block inside the 40px gutter at 1440', () => {
    const sec = setup();
    place(add('<p>Hello there</p>', sec), 120, 0, 1200, 30);
    expect(gutterFaults(viewport(1440))).toEqual([]);
  });

  it('fails a text block within 40px of the edge at 1440', () => {
    const sec = setup();
    place(add('<h2>Lost container</h2>', sec), 10, 0, 1420, 30);
    const f = gutterFaults(viewport(1440));
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-G');
  });

  it('does nothing below 1440', () => {
    const sec = setup();
    place(add('<p>Edge</p>', sec), 0, 0, 1000, 30);
    expect(gutterFaults(viewport(1200))).toEqual([]);
  });
});

describe('RQA-V overlap', () => {
  it('passes stacked blocks', () => {
    const sec = add('<section class="section"></section>');
    place(add('<p>one</p>', sec), 0, 0, 300, 40);
    place(add('<p>two</p>', sec), 0, 60, 300, 40);
    expect(overlapFaults(viewport(1024))).toEqual([]);
  });

  it('fails text blocks that overlap', () => {
    const sec = add('<section class="section"></section>');
    place(add('<p>one</p>', sec), 0, 0, 300, 40);
    place(add('<p>two</p>', sec), 100, 20, 300, 40);
    const f = overlapFaults(viewport(1024));
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-V');
  });
});

describe('overlap cap and duplicates', () => {
  it('says so with one RQA-TRUNCATED when a section has more than 300 elements', () => {
    const sec = add('<section class="section" id="big"></section>');
    for (let i = 0; i < 305; i++) place(add(`<p>row ${i}</p>`, sec), 0, i * 30, 300, 20);
    const f = overlapFaults(viewport(1024));
    const cut = f.filter((x) => x.rule === 'RQA-TRUNCATED');
    expect(cut).toHaveLength(1);
    expect(cut[0].detail).toBe('overlap check limited to 300 elements in section#big.section');
    expect(f.filter((x) => x.rule === 'RQA-V')).toEqual([]);
  });

  it('reads each rect once per width', () => {
    const sec = add('<section class="section"></section>');
    const els = [0, 1, 2].map((i) => place(add(`<p>p${i}</p>`, sec), 0, i * 50, 100, 20));
    const spies = els.map((el) => {
      const orig = el.getBoundingClientRect;
      const fn = vi.fn(orig);
      el.getBoundingClientRect = fn;
      return fn;
    });
    overlapFaults(viewport(1024));
    const reads = spies.map((s) => s.mock.calls.length);
    expect(Math.max(...reads)).toBeLessThanOrEqual(3);
  });

  it('measureDocument reports a clipped word-box once', () => {
    const p = place(add('<p style="overflow-x:hidden;overflow-y:hidden">Cut</p>'), 0, 0, 100, 30);
    define(p, { clientWidth: 100, scrollWidth: 180, clientHeight: 30, scrollHeight: 30 });
    const m = measureDocument({ doc: document, win: window });
    expect(m.faults.filter((f) => f.rule === 'RQA-C')).toHaveLength(1);
    expect(m.faults.every((f) => !('node' in f))).toBe(true);
  });

  it('measureDocument never runs RQA-FOCUS; measureFocus does, on its own', () => {
    place(add('<button style="outline-style:none;outline-width:0">Menu</button>'), 0, 0, 100, 44);
    const m = measureDocument({ doc: document, win: window });
    expect(m.faults.some((f) => f.rule === 'RQA-FOCUS')).toBe(false);
    expect(m.listed).toEqual({ footerSmallTap: 0 });
    const focus = measureFocus({ doc: document, win: window });
    expect(focus.map((f) => f.rule)).toEqual(['RQA-FOCUS']);
    expect(focus.every((f) => !('node' in f))).toBe(true);
  });

  it('aggregates every over-cap section into one RQA-TRUNCATED', () => {
    for (const id of ['s1', 's2']) {
      const sec = add(`<section class="section" id="${id}"></section>`);
      for (let i = 0; i < 302; i++) place(add(`<p>row ${i}</p>`, sec), 0, i * 30, 300, 20);
    }
    const cut = overlapFaults(viewport(1024)).filter((x) => x.rule === 'RQA-TRUNCATED');
    expect(cut).toHaveLength(1);
    expect(cut[0].detail).toBe('overlap check limited to 300 elements in section#s1.section, section#s2.section');
  });
});

describe('RQA-C clipped text', () => {
  it('passes when the content fits', () => {
    const p = place(add('<p style="overflow-x:hidden;overflow-y:hidden">Fits</p>'), 0, 0, 200, 40);
    define(p, { clientHeight: 40, scrollHeight: 40 });
    expect(clippedFaults(viewport(1024), fresh())).toEqual([]);
  });

  it('fails text cut off by overflow hidden', () => {
    const p = place(add('<p style="overflow-x:hidden;overflow-y:hidden">Cut off text</p>'), 0, 0, 200, 40);
    define(p, { clientHeight: 40, scrollHeight: 90 });
    const f = clippedFaults(viewport(1024), fresh());
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-C');
  });

  it('counts a clipped carousel as a carouselPeek exemption', () => {
    const car = place(add('<div class="slick-list flex-element" style="overflow-x:hidden;overflow-y:hidden"><span>Slide</span></div>'), 0, 0, 200, 40);
    define(car, { clientWidth: 200, scrollWidth: 600 });
    const ex = fresh();
    expect(clippedFaults(viewport(1024), ex)).toEqual([]);
    expect(ex.carouselPeek).toBe(1);
  });
});

describe('RQA-T tap targets', () => {
  it('passes a 48px button', () => {
    place(add('<button>Apply</button>'), 0, 0, 120, 48);
    expect(tapFaults(viewport(1024), fresh()).faults).toEqual([]);
  });

  it('fails a 30px link', () => {
    place(add('<a href="/x">Go</a>'), 0, 0, 30, 30);
    const { faults } = tapFaults(viewport(1024), fresh());
    expect(faults).toHaveLength(1);
    expect(faults[0].rule).toBe('RQA-T');
  });

  it('exempts an inline link in running text', () => {
    const p = add('<p>Read <a href="/x" style="display:inline">more</a></p>');
    place(p.querySelector('a')!, 0, 0, 30, 18);
    expect(tapFaults(viewport(1024), fresh()).faults).toEqual([]);
  });

  it('counts small footer icons as listed, not as faults', () => {
    const footer = add('<footer></footer>');
    place(add('<a href="/fb">fb</a>', footer), 0, 0, 24, 24);
    const r = tapFaults(viewport(1024), fresh());
    expect(r.faults).toEqual([]);
    expect(r.footerSmallTap).toBe(1);
  });

  it('counts a checkbox that passes once its label is included', () => {
    const wrap = add('<label><input type="checkbox"> Remember me</label>');
    place(wrap, 0, 0, 200, 48);
    place(wrap.querySelector('input')!, 0, 17, 13, 13);
    const ex = fresh();
    expect(tapFaults(viewport(1024), ex).faults).toEqual([]);
    expect(ex.checkboxLabel).toBe(1);
  });
});

describe('RQA-S small text', () => {
  it('passes 16px text on mobile', () => {
    place(add('<p style="font-size:16px">Readable text</p>'), 0, 0, 300, 24);
    expect(smallTextFaults(viewport(375), fresh())).toEqual([]);
  });

  it('fails 12px text under 768', () => {
    place(add('<p style="font-size:12px">Tiny text</p>'), 0, 0, 300, 24);
    const f = smallTextFaults(viewport(375), fresh());
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-S');
  });

  it('is off at 768 and wider', () => {
    place(add('<p style="font-size:12px">Tiny text</p>'), 0, 0, 300, 24);
    expect(smallTextFaults(viewport(768), fresh())).toEqual([]);
  });
});

describe('RQA-K controls', () => {
  it('passes a button with readable text', () => {
    const b = place(add('<a class="dmButtonLink" style="background-color:rgb(0,0,0);color:rgb(255,255,255)">Apply</a>'), 0, 0, 120, 48);
    expect(b).toBeTruthy();
    expect(controlFaults(viewport(1024))).toEqual([]);
  });

  it('fails a button whose text is unreadable on its fill', () => {
    place(add('<a class="dmButtonLink" style="background-color:rgb(255,255,255);color:rgb(240,240,240)">Apply</a>'), 0, 0, 120, 48);
    const f = controlFaults(viewport(1024));
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-K');
    expect(f[0].detail).toContain('contrast');
  });

  it('skips the contrast check when a colour is not rgb (oklch, color-mix)', () => {
    const a = place(add('<a class="dmButtonLink" style="background-color:rgb(255,255,255);color:rgb(240,240,240)">Apply</a>'), 0, 0, 120, 48);
    const d = viewport(1024);
    const real = window.getComputedStyle.bind(window);
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) => {
      const s = real(el);
      return el === a ? new Proxy(s, { get: (t, k) => (k === 'color' ? 'oklch(0.9 0 0)' : (t as any)[k]) }) : s;
    });
    expect(controlFaults(d)).toEqual([]);
    expect(buttonFaults(d).faults.some((f) => /contrast/.test(f.detail))).toBe(false);
    spy.mockRestore();
  });

  it('fails a range input drawn as a filled pill', () => {
    place(add('<input type="range" style="background-color:rgb(200,0,0)">'), 0, 0, 200, 44);
    const f = controlFaults(viewport(1024));
    expect(f.map((x) => x.rule)).toEqual(['RQA-K']);
    expect(f[0].detail).toContain('pill');
  });

  it('passes a range input with a transparent fill', () => {
    place(add('<input type="range" style="background-color:transparent">'), 0, 0, 200, 44);
    expect(controlFaults(viewport(1024))).toEqual([]);
  });
});

describe('RQA-BTN button standard', () => {
  const btn = (style: string, h: number, w = 160) =>
    place(add(`<a class="dmButtonLink" data-element-type="dButtonLinkId" style="${style}">Apply now</a>`), 0, 0, w, h);

  it('passes a 48px button with padding and good contrast', () => {
    btn('padding:12px 24px;background-color:rgb(0,0,0);color:rgb(255,255,255)', 48);
    const r = buttonFaults(viewport(1024));
    expect(r.faults).toEqual([]);
    expect(r.stats).toEqual({ total: 1, failing: 0 });
  });

  it('fails a short, tight, low-contrast button', () => {
    btn('padding:2px 8px;background-color:rgb(255,255,255);color:rgb(230,230,230)', 36);
    const r = buttonFaults(viewport(1024));
    expect(r.stats).toEqual({ total: 1, failing: 1 });
    expect(r.faults).toHaveLength(1);
    expect(r.faults[0].rule).toBe('RQA-BTN');
    expect(r.faults[0].detail).toMatch(/height 36/);
    expect(r.faults[0].detail).toMatch(/side padding 8/);
    expect(r.faults[0].detail).toMatch(/label contrast/);
  });

  it('ignores a hidden button', () => {
    btn('display:none', 10);
    expect(buttonFaults(viewport(1024)).stats.total).toBe(0);
  });
});

describe('RQA-FOCUS keyboard focus', () => {
  it('passes an element whose focus style changes', () => {
    // jsdom does not apply :focus rules to computed style, so a focus handler stands in for the site's :focus CSS.
    const b = place(add('<button style="outline-style:none;outline-width:0">Menu</button>'), 0, 0, 100, 44);
    b.addEventListener('focus', () => {
      b.style.outlineStyle = 'solid';
      b.style.outlineWidth = '2px';
    });
    expect(focusFaults(viewport(1024))).toEqual([]);
  });

  it('passes an element whose background changes on focus even with outline none', () => {
    const b = place(add('<a href="/x" style="outline-style:none;outline-width:0;background-color:rgb(255,255,255)">Link</a>'), 0, 0, 100, 44);
    b.addEventListener('focus', () => {
      b.style.backgroundColor = 'rgb(0, 0, 255)';
    });
    expect(focusFaults(viewport(1024))).toEqual([]);
  });

  it('fails an element that shows nothing on focus and has no outline', () => {
    place(add('<button style="outline-style:none;outline-width:0">Menu</button>'), 0, 0, 100, 44);
    const f = focusFaults(viewport(1024));
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-FOCUS');
  });

  it('skips disabled and tabindex -1 elements', () => {
    place(add('<button disabled style="outline-style:none;outline-width:0">Off</button>'), 0, 0, 100, 44);
    place(add('<a href="/x" tabindex="-1" style="outline-style:none;outline-width:0">Skip</a>'), 0, 60, 100, 44);
    expect(focusFaults(viewport(1024))).toEqual([]);
  });
});

describe('six-tests edge and word rules', () => {
  it('RQA-G: text under 32px from the edge at 768 fails, 40px passes', () => {
    place(add('<p>Too close</p>'), 10, 0, 700, 24);
    place(add('<p>Fine margin</p>'), 40, 40, 680, 24);
    const f = edgeMarginFaults(viewport(768), fresh());
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-G');
  });

  it('RQA-G: no edge rule above 1300', () => {
    place(add('<p>Wide</p>'), 0, 0, 1400, 24);
    expect(edgeMarginFaults(viewport(1440), fresh())).toEqual([]);
  });

  it('RQA-C: a word wider than its box fails', () => {
    const h = place(add('<h2>Supercalifragilistic</h2>'), 0, 0, 100, 30);
    define(h, { clientWidth: 100, scrollWidth: 180 });
    const f = wordFaults(viewport(375), fresh());
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('RQA-C');
  });

  it('RQA-BTN: a button label wrapping onto two lines fails', () => {
    const b = place(add('<a class="dmButtonLink" style="line-height:20px"><span class="text">Long label</span></a>'), 0, 0, 100, 80);
    place(b.querySelector('.text')!, 0, 0, 80, 60);
    const f = wordFaults(viewport(375), fresh());
    expect(f.map((x) => x.rule)).toContain('RQA-BTN');
  });
});

describe('widget probe', () => {
  it('flags a widget that extends outside the window as RQA-O', () => {
    const w = add('<div class="dmCustomWidget" id="w1"></div>');
    place(w, -20, 0, 500, 200);
    const f = widgetFaults(viewport(375));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ rule: 'RQA-O', element: '#w1' });
  });

  it('passes a widget inside the window', () => {
    const w = add('<div class="dmCustomWidget" id="w1"></div>');
    place(w, 0, 0, 375, 200);
    expect(widgetFaults(viewport(375))).toEqual([]);
  });

  it('flags a widget whose content runs into the next element', () => {
    const w = add('<div class="dmCustomWidget" id="w1"><p style="font-size:16px">content</p></div>');
    place(w, 0, 0, 375, 100);
    place(w.querySelector('p')!, 0, 0, 375, 160);
    place(add('<div id="next"></div>'), 0, 100, 375, 50);
    const f = widgetFaults(viewport(375));
    expect(f.map((x) => x.rule)).toEqual(['RQA-V']);
    expect(f[0].detail).toContain('overlaps next element #next');
  });
});

describe('measureDocument', () => {
  it('returns all three result parts and a clean page has no faults', () => {
    const d = viewport(1024);
    expect(d.iw).toBe(1024);
    place(add('<button>OK</button>'), 0, 0, 120, 48);
    document.body.querySelector('button')!.setAttribute('style', 'outline-style:solid;outline-width:2px');
    const m = measureDocument({ doc: document, win: window });
    expect(m.exempt).toEqual({ carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 });
    expect(m.buttons).toEqual({ total: 0, failing: 0 });
    expect(m.faults.filter((f) => f.rule !== 'RQA-FOCUS')).toEqual([]);
  });
});
