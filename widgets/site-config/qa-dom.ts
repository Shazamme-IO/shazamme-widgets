import type { MeasureCtx } from './qa-types';

export const TOL = 4;

// Carousel track/list containers clip the next slide on purpose; Google Maps UI is third-party.
export const CAROUSEL =
  '.slick-list,.slick-track,.slick-slider,.splide__track,.splide__list,.swiper,.swiper-container,.swiper-wrapper,.owl-stage-outer,.flickity-viewport,.dmSlideshow,[data-element-type="slideshow"]';
export const MAPS =
  '.gm-style,.gmnoprint,.gm-style-cc,iframe[src*="google.com/maps"],iframe[src*="maps.google"]';
const CLOSED_UI =
  '.unifiednav__container--sub-nav,.unifiednav__container_sub-nav,[data-sub-nav],.dmPopup,.hamburger-menu-closed,[aria-hidden="true"]';

export interface Dom {
  doc: Document;
  win: Window;
  iw: number;
  vis: (el: Element) => boolean;
  hidden: (el: Element) => boolean;
  sel: (el: Element) => string;
  snip: (el: Element) => string;
  box: (el: Element) => { width: number; height: number };
  zone: (el: Element) => 'footer' | 'header' | 'body';
  abs: (el: Element, stop: Element) => boolean;
  clippingCarousel: (el: Element) => Element | null;
  isCarouselBox: (el: Element) => boolean;
  clippedByAncestor: (el: Element) => boolean;
  cs: (el: Element) => CSSStyleDeclaration;
}

// Ported from sweep.mjs probe(): the shared helpers every layout rule uses.
export function createDom(ctx: MeasureCtx): Dom {
  const { doc, win } = ctx;
  const iw = win.innerWidth;
  const cs = (el: Element) => win.getComputedStyle(el);

  const vis = (el: Element) => {
    const s = cs(el);
    if (s.display === 'none' || s.visibility === 'hidden' || (s.opacity !== '' && +s.opacity === 0)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  const hidden = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.right <= 0 || r.left >= iw) return true;
    for (let n: Element | null = el; n && n !== doc.body; n = n.parentElement) {
      const s = cs(n);
      if (s.display === 'none' || s.visibility === 'hidden' || n.matches(CLOSED_UI)) return true;
      if (n !== el && /(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY)) {
        // fully clipped away by an ancestor: closed accordion, off-screen carousel slide
        const a = n.getBoundingClientRect();
        if (r.right <= a.left + 1 || r.left >= a.right - 1 || r.bottom <= a.top + 1 || r.top >= a.bottom - 1) {
          return true;
        }
      }
    }
    return false;
  };

  const sel = (el: Element) => {
    let s = el.tagName.toLowerCase();
    const c =
      typeof el.className === 'string'
        ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.')
        : '';
    if (el.id) s += '#' + el.id;
    if (c) s += '.' + c;
    const w = el.closest('.widget-wrapper');
    const sec = el.closest('section.section');
    if (w && w !== el && w.id) s += ' @w#' + w.id;
    if (sec && sec !== el && sec.id) s += ' @s#' + sec.id;
    return s;
  };

  const snip = (el: Element) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);

  // tap area = own box united with the images and icons inside it
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    el.querySelectorAll('img,svg,i,span').forEach((c) => {
      const q = c.getBoundingClientRect();
      if (q.width > 1 && q.height > 1) {
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        rt = Math.max(rt, q.right);
        b = Math.max(b, q.bottom);
      }
    });
    return { width: rt - l, height: b - t };
  };

  const zone = (el: Element) =>
    el.closest('footer,[data-footer],#footer-main,.dmFooterContainer')
      ? 'footer'
      : el.closest('header,[data-header],#hcontainer,.dmHeaderContainer')
        ? 'header'
        : 'body';

  const abs = (el: Element, stop: Element) => {
    for (let n: Element | null = el; n && n !== stop; n = n.parentElement) {
      const p = cs(n).position;
      if (p === 'absolute' || p === 'fixed') return true;
    }
    return false;
  };

  // the carousel ancestor that clips the next slide (overflow hidden/clip), if any
  const clippingCarousel = (el: Element) => {
    for (
      let n = el.closest(CAROUSEL);
      n;
      n = n.parentElement ? n.parentElement.closest(CAROUSEL) : null
    ) {
      if (/(hidden|clip)/.test(cs(n).overflowX)) return n;
    }
    return null;
  };

  // the carousel itself, or a Duda wrapper whose only wide child is a carousel track
  const isCarouselBox = (el: Element) =>
    el.matches(CAROUSEL) || (/^(DIV|SECTION)$/.test(el.tagName) && !!el.querySelector(CAROUSEL));

  // under an overflow hidden/clip ancestor an element cannot widen the document
  const clippedByAncestor = (el: Element) => {
    for (let n = el.parentElement; n && n !== doc.body; n = n.parentElement) {
      if (/(hidden|clip)/.test(cs(n).overflowX)) return true;
    }
    return false;
  };

  return { doc, win, iw, vis, hidden, sel, snip, box, zone, abs, clippingCarousel, isCarouselBox, clippedByAncestor, cs };
}
