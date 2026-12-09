// Ported from widget-probe.mjs (test 7): custom widgets, #flex-header and #flex-footer. Narrow or cut-off cards,
// long headings, clipped or split text, overlap with the next element, a lone card off centre.
//
// The contract has no rule code for widget card layout, so problems map onto the nearest rule:
//   outside the window -> RQA-O, overlaps next element -> RQA-V, clipped/split/cut-off text -> RQA-C,
//   narrow cards / orphan row / long heading / lone card off centre -> CARD_LAYOUT_RULE (RQA-V).
import type { Dom } from './qa-dom';
import { fault } from './qa-limits';
import type { Fault } from './qa-types';

export const CARD_LAYOUT_RULE = 'RQA-V';
const NARROW_CARD = 200;
const MAX_HEADING_LINES = 3;
const CENTRE_TOL = 8;
const OVERLAP_TOL = 2;
const MIN_CARD_PX = 40;
const SLACK_PX = 2;
const EDGE_SLACK_PX = 4;
const ROW_SAME_Y_PX = 12;
const MIN_SPLIT_WORD_CHARS = 3;
const STATE = /\b(is-[\w-]+|slick-(active|current|cloned|center)|hydrated|active|selected)\b/g;

interface Problem {
  rule: string;
  text: string;
}

export function widgetFaults(d: Dom): Fault[] {
  const { doc, iw: W, vis, cs } = d;
  const cls = (e: Element) => (typeof e.className === 'string' ? e.className : '');
  const desc = (e: Element) =>
    e.id ? '#' + e.id : e.tagName.toLowerCase() + (cls(e).trim() ? '.' + cls(e).trim().split(/\s+/)[0] : '');
  const flow = (e: Element) => !['fixed', 'absolute'].includes(cs(e).position);
  const hasOwnText = (e: Element) =>
    Array.from(e.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim());
  const isHeader = (e: Element) => e.id === 'flex-header';
  const isFooter = (e: Element) => e.id === 'flex-footer';

  const lines = (e: Element) => {
    const rg = doc.createRange();
    rg.selectNodeContents(e);
    const tops: number[] = [];
    for (const r of Array.from(rg.getClientRects())) {
      if (r.width > 0 && !tops.some((t) => Math.abs(t - r.top) < r.height * 0.5)) tops.push(r.top);
    }
    return Math.max(1, tops.length);
  };

  const nextSibling = (el: Element) => {
    let n: Element | null = el;
    for (let i = 0; i < 4 && n && n !== doc.body; i++, n = n.parentElement) {
      for (let s = n.nextElementSibling; s; s = s.nextElementSibling) if (vis(s) && flow(s)) return s;
    }
    return null;
  };

  const paints = (e: Element, s: CSSStyleDeclaration) =>
    /^(IMG|SVG|VIDEO|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA)$/i.test(e.tagName) ||
    s.backgroundImage !== 'none' ||
    !/rgba\(.*, 0\)|transparent/.test(s.backgroundColor) ||
    s.boxShadow !== 'none' ||
    parseFloat(s.borderBottomWidth) > 0 ||
    hasOwnText(e);

  const contentBottom = (el: Element) => {
    let b = el.getBoundingClientRect().bottom;
    let from = el;
    for (const e of Array.from(el.querySelectorAll('*'))) {
      const s = cs(e);
      if (s.position === 'fixed' || s.opacity === '0' || !paints(e, s)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.left > W || r.right < 0 || !vis(e)) continue;
      let bottom = r.bottom;
      for (let p = e.parentElement; p && p !== el.parentElement; p = p.parentElement) {
        const oy = cs(p).overflowY;
        if (oy !== 'visible' && oy !== '') bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
      }
      if (bottom > b) {
        b = bottom;
        from = e;
      }
    }
    return { b, from };
  };

  const sig = (c: Element) =>
    c.tagName + '.' + cls(c).replace(STATE, '').split(/\s+/).filter(Boolean).sort().join('.');

  const cardGroup = (w: Element, wr: DOMRect) => {
    const inWin = (c: Element) => {
      const r = c.getBoundingClientRect();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      return r.width >= MIN_CARD_PX && r.height >= MIN_CARD_PX && vis(c) && cx >= wr.left && cx <= wr.right && cy >= wr.top && cy <= wr.bottom;
    };
    let best: { sel: string; cards: Element[] } | null = null;
    const known = Array.from(w.querySelectorAll('.splide__slide,.slick-slide,.consultList-consultant,.testimonial')).filter(inWin);
    if (known.length) best = { sel: 'known', cards: known.filter((c) => !known.some((o) => o !== c && o.contains(c))) };
    if (!best) {
      for (const p of Array.from(w.querySelectorAll('*'))) {
        if (p.children.length < 2) continue;
        const groups: Record<string, Element[]> = {};
        for (const c of Array.from(p.children)) if (inWin(c)) (groups[sig(c)] ??= []).push(c);
        for (const [s, cardsInGroup] of Object.entries(groups)) {
          if (cardsInGroup.length >= 2 && (!best || cardsInGroup.length > best.cards.length)) best = { sel: s, cards: cardsInGroup };
        }
      }
    }
    return best;
  };

  const textLeaves = (card: Element) =>
    Array.from(card.querySelectorAll('*')).filter((e) => vis(e) && hasOwnText(e)) as HTMLElement[];

  const face = (card: Element) => {
    let l = Infinity;
    let r = -Infinity;
    const add = (e: Element) => {
      const q = e.getBoundingClientRect();
      if (q.width > 0 && q.height > 0) {
        l = Math.min(l, q.left);
        r = Math.max(r, q.right);
      }
    };
    for (const e of Array.from(card.querySelectorAll('*'))) {
      if (!vis(e)) continue;
      const s = cs(e);
      const p = e.tagName === 'IMG' || e.tagName === 'SVG' || s.backgroundImage !== 'none' || !/rgba\(.*, 0\)|transparent/.test(s.backgroundColor) || s.boxShadow !== 'none';
      if (p || hasOwnText(e)) add(e);
    }
    if (l === Infinity) add(card);
    return { left: l, right: r, width: r - l };
  };

  const splitWords = (card: Element) => {
    const out: string[] = [];
    const walker = doc.createTreeWalker(card, 4);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.parentElement || !vis(n.parentElement)) continue;
      const text = n.textContent ?? '';
      const re = /\S+/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const rg = doc.createRange();
        rg.setStart(n, m.index);
        rg.setEnd(n, m.index + m[0].length);
        const tops = Array.from(rg.getClientRects()).map((r) => Math.round(r.top));
        if (m[0].length > MIN_SPLIT_WORD_CHARS && !/[-‐-―/]/.test(m[0]) && tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 4) {
          out.push(m[0].slice(0, 24));
        }
      }
    }
    return out;
  };

  const cardProblems = (w: Element, wr: DOMRect): Problem[] => {
    const problems: Problem[] = [];
    const group = cardGroup(w, wr);
    if (!group) return problems;
    const cards = group.cards;
    const rects = cards.map((c) => c.getBoundingClientRect());
    const rows: { y: number; n: number }[] = [];
    rects.forEach((r) => {
      const row = rows.find((x) => Math.abs(x.y - r.y) < ROW_SAME_Y_PX);
      if (row) row.n++;
      else rows.push({ y: r.y, n: 1 });
    });
    rows.sort((a, b) => a.y - b.y);
    const widthsC = rects.map((r) => r.width).sort((a, b) => a - b);
    const cardW = Math.round(widthsC[Math.floor(widthsC.length / 2)]);
    const perRow = Math.max(...rows.map((r) => r.n));
    let clip: DOMRect = wr;
    for (let p = cards[0].parentElement; p && p !== w.parentElement; p = p.parentElement) {
      if (/hidden|clip/.test(cs(p).overflowX)) {
        clip = p.getBoundingClientRect();
        break;
      }
    }
    const hasText = cards.some((c) => ((c as HTMLElement).innerText || c.textContent || '').trim().length > 2);
    if (hasText && cardW < NARROW_CARD && cards.length > 1) {
      problems.push({ rule: CARD_LAYOUT_RULE, text: `narrow cards: ${cardW}px x ${perRow} per row` });
    }
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].n === 1 && rows[i - 1].n >= 3) {
        problems.push({ rule: CARD_LAYOUT_RULE, text: `orphan card row ${rows.map((r) => r.n).join('+')}` });
        break;
      }
    }
    if (cards.length === 1 && cards[0].matches('.slick-slide,.splide__slide')) {
      const f = face(cards[0]);
      const off = f.left + f.width / 2 - (wr.left + wr.width / 2);
      if (Math.abs(off) >= CENTRE_TOL) {
        problems.push({ rule: CARD_LAYOUT_RULE, text: `single card not centred (${Math.round(off)}px off the widget centre)` });
      }
    }
    let maxLines = 0;
    const clipped: string[] = [];
    const split: string[] = [];
    let cut = 0;
    cards.forEach((c, i) => {
      const r = rects[i];
      const f = face(c);
      if (hasText && (f.left < clip.left - EDGE_SLACK_PX || f.right > clip.right + EDGE_SLACK_PX)) cut++;
      for (const h of Array.from(c.querySelectorAll('h1,h2,h3,h4,h5,h6,[class*="name"],[class*="title"]')) as HTMLElement[]) {
        if (vis(h) && h.children.length < 3 && (h.innerText || h.textContent || '').trim()) maxLines = Math.max(maxLines, lines(h));
      }
      for (const t of textLeaves(c)) {
        const tr = t.getBoundingClientRect();
        if (t.scrollWidth > t.clientWidth + SLACK_PX || tr.right > r.right + SLACK_PX) {
          clipped.push((t.innerText || t.textContent || '').trim().slice(0, 24));
        }
      }
      split.push(...splitWords(c));
    });
    if (maxLines > MAX_HEADING_LINES) problems.push({ rule: CARD_LAYOUT_RULE, text: `heading/name wraps to ${maxLines} lines` });
    if (clipped.length) problems.push({ rule: 'RQA-C', text: `clipped text: ${Array.from(new Set(clipped)).slice(0, 3).join(' | ')}` });
    if (split.length) problems.push({ rule: 'RQA-C', text: `words split across lines: ${Array.from(new Set(split)).slice(0, 4).join(', ')}` });
    if (cut) problems.push({ rule: 'RQA-C', text: `${cut} card(s) cut off at the edge` });
    return problems;
  };

  const out: Fault[] = [];
  const targets = Array.from(doc.querySelectorAll('.dmCustomWidget,#flex-header,#flex-footer')).filter(
    (e) => vis(e) && !(e.parentElement && e.parentElement.closest('.dmCustomWidget')),
  );
  for (const w of targets) {
    const wr = w.getBoundingClientRect();
    if (wr.bottom <= 0) continue;
    const chrome = isHeader(w) || isFooter(w);
    const inChrome = !chrome && !!w.closest('#flex-header,#flex-footer');
    const problems: Problem[] = chrome ? [] : cardProblems(w, wr);
    if (wr.left < -2 || wr.right > W + 2) {
      problems.push({ rule: 'RQA-O', text: `widget extends outside the window (${Math.round(wr.left)} to ${Math.round(wr.right)})` });
    }
    if (!chrome && !inChrome) {
      const next = nextSibling(w);
      const { b: cb, from } = contentBottom(w);
      if (next && cb > next.getBoundingClientRect().top + OVERLAP_TOL) {
        problems.push({ rule: 'RQA-V', text: `overlaps next element ${desc(next)} by ${Math.round(cb - next.getBoundingClientRect().top)}px (content ends in ${desc(from)})` });
      }
    }
    if (chrome) {
      for (const t of textLeaves(w)) {
        if (t.scrollWidth > t.clientWidth + SLACK_PX && !/hidden|auto|scroll/.test(cs(t).overflowX)) {
          problems.push({ rule: 'RQA-C', text: `clipped text: ${(t.innerText || t.textContent || '').trim().slice(0, 24)}` });
        }
      }
    }
    for (const p of problems) out.push(fault(p.rule, desc(w), `widget: ${p.text}`));
  }
  return out;
}
