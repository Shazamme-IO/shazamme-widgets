// Layout rules RQA-O, RQA-V, RQA-C, RQA-T, RQA-S, RQA-G, ported from Quinn's sweep.mjs probe().
// Each rule returns faults; exemptions are counted in `exempt`, never dropped silently.
import { CAROUSEL, MAPS, TOL, type Dom } from './qa-dom';
import { fault } from './qa-limits';
import type { Exempt, Fault } from './qa-types';

const GUTTER_MIN_WIDTH = 1440;
const GUTTER_PX = 40;
const OVERFLOW_WORST = 5;
const OVERLAP_MAX_ELEMENTS = 300;
const TAP_MIN_PX = 44;
const FOOTER_ICON_PX = 32;
const SMALL_TEXT_PX = 14;
const SMALL_TEXT_BELOW_WIDTH = 768;

// RQA-O: the document is wider than the viewport. Names the elements that stick out the furthest.
export function overflowFaults(d: Dom): Fault[] {
  const sw = (d.doc.scrollingElement || d.doc.documentElement).scrollWidth;
  if (sw <= d.iw) return [];
  const off: { over: number; el: Element }[] = [];
  d.doc.querySelectorAll('body *').forEach((el) => {
    if (!d.vis(el) || d.cs(el).position === 'fixed') return;
    const r = el.getBoundingClientRect();
    if (r.right > d.iw + 1 && !d.hidden(el) && !d.clippedByAncestor(el)) {
      off.push({ over: Math.round(r.right - d.iw), el });
    }
  });
  off.sort((a, b) => b.over - a.over);
  const detail = `scrollWidth ${sw} > ${d.iw}`;
  if (!off.length) return [fault('RQA-O', 'html', detail)];
  return off
    .slice(0, OVERFLOW_WORST)
    .map((o) => fault('RQA-O', d.sel(o.el), `${detail}; ${o.over}px past the edge: ${d.snip(o.el)}`));
}

// RQA-G: at 1440 and wider, a text block within 40px of the viewport edge has lost its content container.
// Reported, never auto-exempted; sectionBg says whether the section is a full-bleed band.
export function gutterFaults(d: Dom): Fault[] {
  if (d.iw < GUTTER_MIN_WIDTH) return [];
  const out: Fault[] = [];
  d.doc.querySelectorAll('#dm_content h1,#dm_content h2,#dm_content h3,#dm_content h4,#dm_content h5,#dm_content h6,#dm_content p').forEach((el) => {
    if (!d.vis(el) || d.hidden(el) || !d.snip(el) || el.closest(CAROUSEL)) return;
    const r = el.getBoundingClientRect();
    if (r.left >= GUTTER_PX && r.right <= d.iw - GUTTER_PX) return;
    const sec = el.closest('section.section');
    const s = sec ? d.cs(sec) : null;
    const sectionBg = s
      ? s.backgroundImage !== 'none' || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor)
      : null;
    out.push(
      fault('RQA-G', d.sel(el), `left ${Math.round(r.left)}, right ${Math.round(r.right)}, width ${Math.round(r.width)}, sectionBg ${sectionBg}: ${d.snip(el)}`, el),
    );
  });
  return out;
}

// RQA-V: overlaps between content elements inside one section; absolute/fixed layers and parent/child pairs are ignored.
// Each element's rect is read once. A section over the cap is not silently cut: one RQA-TRUNCATED says so.
export function overlapFaults(d: Dom): Fault[] {
  const content =
    '.widget-wrapper,p,h1,h2,h3,h4,h5,h6,img,a.dmButtonLink,button,input:not([type=hidden]),select,textarea,video,iframe';
  const bySection = new Map<Element, Element[]>();
  d.doc.querySelectorAll(content).forEach((el) => {
    const sec = el.closest('section.section');
    if (!sec || !d.vis(el) || d.hidden(el) || d.abs(el, sec)) return;
    const list = bySection.get(sec) ?? [];
    list.push(el);
    bySection.set(sec, list);
  });
  const out: Fault[] = [];
  const limited: string[] = [];
  bySection.forEach((els, sec) => {
    if (els.length > OVERLAP_MAX_ELEMENTS) limited.push(d.sel(sec));
    const list = els.slice(0, OVERLAP_MAX_ELEMENTS).map((el) => ({ el, r: el.getBoundingClientRect() }));
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const { el: a, r: ra } = list[i];
        const { el: b, r: rb } = list[j];
        if (a.contains(b) || b.contains(a)) continue;
        const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ox > TOL && oy > TOL) {
          out.push(
            fault('RQA-V', d.sel(a), `overlaps ${d.sel(b)} by ${Math.round(ox)}x${Math.round(oy)}px: "${d.snip(a)}" / "${d.snip(b)}"`),
          );
        }
      }
    }
  });
  if (limited.length) {
    // one RQA-TRUNCATED per page and width, however many sections hit the cap
    out.push(fault('RQA-TRUNCATED', limited[0], `overlap check limited to ${OVERLAP_MAX_ELEMENTS} elements in ${limited.join(', ')}`));
  }
  return out;
}

// RQA-C: overflow hidden/clip with content taller or wider than the box, or a text box past its section's right edge.
export function clippedFaults(d: Dom, exempt: Exempt): Fault[] {
  const out: Fault[] = [];
  d.doc
    .querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,span,a,button,label,div.dmNewParagraph,.widget-wrapper,.flex-element')
    .forEach((node) => {
      const el = node as HTMLElement;
      if (!d.vis(el) || d.hidden(el) || !d.snip(el)) return;
      const s = d.cs(el);
      const r = el.getBoundingClientRect();
      const sec = el.closest('section.section');
      const clipY = /(hidden|clip)/.test(s.overflowY);
      const clipX = /(hidden|clip)/.test(s.overflowX);
      if (clipY && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 2) {
        out.push(fault('RQA-C', d.sel(el), `text cut off: scrollHeight ${el.scrollHeight} > clientHeight ${el.clientHeight}: ${d.snip(el)}`, el));
      } else if (clipX && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && !/^(HTML|BODY|SECTION)$/.test(el.tagName)) {
        if (d.isCarouselBox(el)) exempt.carouselPeek++;
        else out.push(fault('RQA-C', d.sel(el), `text cut off: scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}: ${d.snip(el)}`, el));
      }
      const secRight = sec ? sec.getBoundingClientRect().right : 0;
      const pastSection = !!sec && /^(P|H[1-6]|LI|A|BUTTON|LABEL)$/.test(el.tagName) && r.right > secRight + 2;
      const track = pastSection ? d.clippingCarousel(el) : null;
      if (track) {
        const t = track.getBoundingClientRect();
        if (r.top < t.top - 2 || r.bottom > t.bottom + 2) {
          // text cut top/bottom inside a slide is still a fault
          out.push(fault('RQA-C', d.sel(el), `text cut inside carousel slide by ${Math.round(Math.max(t.top - r.top, r.bottom - t.bottom))}px: ${d.snip(el)}`, el));
        } else {
          exempt.carouselPeek++;
        }
      } else if (pastSection) {
        out.push(fault('RQA-C', d.sel(el), `text ${Math.round(r.right - secRight)}px past its section's right edge: ${d.snip(el)}`, el));
      }
    });
  return out;
}

// Native checkbox/radio: the hit area is the input united with its label (for=, wrapping, or the job-feed filter row).
function unionBox(el: HTMLInputElement) {
  const r = el.getBoundingClientRect();
  let l = r.left, t = r.top, rt = r.right, b = r.bottom;
  const row = el.closest('[data-rel="filter-toggle"]');
  const labels: Element[] = [...Array.from(el.labels ?? []), ...(row ? [row] : [])];
  labels.forEach((lb) => {
    const q = lb.getBoundingClientRect();
    if (q.width > 1 && q.height > 1) {
      l = Math.min(l, q.left);
      t = Math.min(t, q.top);
      rt = Math.max(rt, q.right);
      b = Math.max(b, q.bottom);
    }
  });
  return { width: rt - l, height: b - t };
}

// RQA-T: tap target under 44px. Inline links in running text are exempt; Google Maps is third party (counted);
// footer icons under 32px are not faults: they are counted in the per-width `listed.footerSmallTap`.
export function tapFaults(d: Dom, exempt: Exempt): { faults: Fault[]; footerSmallTap: number } {
  const faults: Fault[] = [];
  let footerSmallTap = 0;
  d.doc.querySelectorAll('a,button,input:not([type=hidden]),select,textarea,[role=button]').forEach((node) => {
    if (!d.vis(node) || d.hidden(node)) return;
    const inline =
      node.tagName === 'A' &&
      d.cs(node).display === 'inline' &&
      !!node.closest('p,li,.dmNewParagraph') &&
      !node.classList.contains('dmButtonLink');
    const input = node as HTMLInputElement;
    const isCheck = node.tagName === 'INPUT' && /^(checkbox|radio)$/.test(input.type);
    const own = isCheck ? input.getBoundingClientRect() : null;
    const r = isCheck ? unionBox(input) : d.box(node);
    if (node.closest(MAPS)) {
      if (!inline && (r.width < TAP_MIN_PX || r.height < TAP_MIN_PX)) exempt.thirdParty++;
      return;
    }
    if (inline || (r.width >= TAP_MIN_PX && r.height >= TAP_MIN_PX)) {
      if (own && (own.width < TAP_MIN_PX || own.height < TAP_MIN_PX)) exempt.checkboxLabel++;
      return;
    }
    const label = (node.getAttribute('aria-label') || node.getAttribute('href') || '');
    let detail = `${Math.round(r.width)}x${Math.round(r.height)}px, under ${TAP_MIN_PX}: ${d.snip(node) || label}`;
    if (isCheck) {
      const lab = input.labels && input.labels.length ? d.snip(input.labels[0]) : node.closest('[data-rel="filter-toggle"]') ? '(filter row)' : '(no label)';
      detail += `; label ${lab}; AA ${r.width >= 24 && r.height >= 24}`;
    }
    const f = fault('RQA-T', d.sel(node), detail);
    if (d.zone(node) === 'footer' && r.width < FOOTER_ICON_PX && r.height < FOOTER_ICON_PX) footerSmallTap++;
    else faults.push(f);
  });
  return { faults, footerSmallTap };
}

// RQA-S: text under 14px at widths below 768.
export function smallTextFaults(d: Dom, exempt: Exempt): Fault[] {
  if (d.iw >= SMALL_TEXT_BELOW_WIDTH) return [];
  const out: Fault[] = [];
  const walker = d.doc.createTreeWalker(d.doc.body, 4 /* NodeFilter.SHOW_TEXT */);
  const seen = new Set<Element>();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    const text = (n.nodeValue ?? '').trim();
    if (!el || text.length < 2 || seen.has(el) || el.closest('script,style,noscript') || !d.vis(el) || d.hidden(el)) continue;
    seen.add(el);
    const px = parseFloat(d.cs(el).fontSize);
    if (px < SMALL_TEXT_PX && el.closest(MAPS)) exempt.thirdParty++;
    else if (px < SMALL_TEXT_PX) out.push(fault('RQA-S', d.sel(el), `${px}px under ${SMALL_TEXT_PX}px: ${text.slice(0, 30)}`));
  }
  return out;
}
