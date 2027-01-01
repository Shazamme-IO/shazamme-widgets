// Showcase Filter: the Studio's client website gallery (customer-showcase and website designs pages, .gallery
// .tile) and the home portfolio (.workgrid .work), with filters by market and by type. Every card, name and
// link renders in the HTML tab, so the whole showcase is indexable before this script runs. The script builds
// two button groups (aria-pressed) from the cards' own markets and types, hides cards that do not match both,
// and announces the count in a polite live region. No SDK, no network calls, nothing moves on its own.
// Registered as window.ShazammeWidget["showcase-filter"].

import type { DudaData } from '../../core/config';
import { esc, flag, pick, safeUrl, text } from '../../core/site-jobs';
import { cleanHref, glueArrow } from '../../core/motion';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const STYLES = ['tiles', 'work'] as const;
const ALL = '__all__';
const EDITOR_NOTE = 'Showcase Filter: add at least one website (name, market and link) in the Content editor.';
const teardowns = new WeakMap<HTMLElement, () => void>();

export interface Settings {
  style: (typeof STYLES)[number];
  showMarket: boolean;
  showType: boolean;
  allLabel: string;
  marketGroupLabel: string;
  typeGroupLabel: string;
  statusText: string;
  emptyText: string;
}

export function readSettings(c: Record<string, unknown>): Settings {
  return {
    style: pick(c.style, STYLES, 'tiles'),
    showMarket: flag(c.showMarketFilter, true),
    showType: flag(c.showTypeFilter, true),
    allLabel: text(c.allLabel) || 'All',
    marketGroupLabel: text(c.marketGroupLabel) || 'Filter by market',
    typeGroupLabel: text(c.typeGroupLabel) || 'Filter by type',
    statusText: text(c.statusText) || 'Showing {shown} of {total} websites',
    emptyText: text(c.emptyText) || 'No websites match. Choose another filter.',
  };
}

/** Distinct values in first-seen order, ignoring case and spaces. */
export function distinct(values: readonly string[]): string[] {
  const seen = new Map<string, string>();
  for (const v of values) {
    const k = v.trim().toLowerCase();
    if (k && !seen.has(k)) seen.set(k, v.trim());
  }
  return [...seen.values()];
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function groupHtml(kind: 'market' | 'type', label: string, values: string[], allLabel: string): string {
  const buttons = [`<button type="button" class="shm-sf-filter" data-kind="${kind}" data-value="${ALL}" aria-pressed="true">${esc(allLabel)}</button>`]
    .concat(values.map((v) => `<button type="button" class="shm-sf-filter" data-kind="${kind}" data-value="${esc(v)}" aria-pressed="false">${esc(v)}</button>`))
    .join('');
  return `<div class="shm-sf-group" role="group" aria-label="${esc(label)}">${buttons}</div>`;
}

export default function showcaseFilter({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-sf');
  const filters = root?.querySelector<HTMLElement>('.shm-sf-filters');
  const status = root?.querySelector<HTMLElement>('.shm-sf-status');
  if (!root || !filters || !status) return;
  const s = readSettings(data?.config ?? {});
  root.dataset.style = s.style;
  root.querySelector('.shm-sf-empty')?.remove();

  root.querySelectorAll<HTMLElement>('.shm-sf-item').forEach((li) => {
    if (!text(li.querySelector('.shm-sf-name')?.textContent)) return void li.remove();
    const meta = li.querySelector<HTMLElement>('.shm-sf-meta');
    const type = text(li.dataset.type);
    if (meta && !type) meta.textContent = text(li.dataset.market);
    if (meta && !text(meta.textContent)) meta.remove();
  });
  root.querySelectorAll<HTMLAnchorElement>('.shm-sf-item a').forEach((a) => { cleanHref(a, safeUrl); glueArrow(a); });
  root.querySelectorAll<HTMLImageElement>('.shm-sf-pic').forEach((img) => {
    if (!safeUrl(img.getAttribute('src') ?? '')) img.closest('.shm-sf-picwrap')?.remove();
  });

  const items = [...root.querySelectorAll<HTMLElement>('.shm-sf-item')];
  if (!items.length) {
    filters.innerHTML = '';
    status.textContent = '';
    if (data?.inEditor) root.insertAdjacentHTML('afterbegin', `<p class="shm-sf-empty">${EDITOR_NOTE}</p>`);
    return void root.classList.add('is-ready');
  }

  const markets = distinct(items.map((li) => li.dataset.market ?? ''));
  const types = distinct(items.map((li) => li.dataset.type ?? ''));
  filters.innerHTML =
    (s.showMarket && markets.length > 1 ? groupHtml('market', s.marketGroupLabel, markets, s.allLabel) : '') +
    (s.showType && types.length > 1 ? groupHtml('type', s.typeGroupLabel, types, s.allLabel) : '');

  const chosen = { market: ALL, type: ALL };
  const apply = (announce: boolean) => {
    let shown = 0;
    items.forEach((li) => {
      const ok = (chosen.market === ALL || same(li.dataset.market ?? '', chosen.market)) && (chosen.type === ALL || same(li.dataset.type ?? '', chosen.type));
      li.hidden = !ok;
      if (ok) shown += 1;
    });
    if (announce) status.textContent = shown ? s.statusText.replace('{shown}', String(shown)).replace('{total}', String(items.length)) : s.emptyText;
    root.classList.toggle('is-filtered', chosen.market !== ALL || chosen.type !== ALL);
  };
  const click = (e: Event) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('.shm-sf-filter') : null;
    if (!b) return;
    const kind = b.dataset.kind === 'type' ? 'type' : 'market';
    chosen[kind] = b.dataset.value ?? ALL;
    filters.querySelectorAll<HTMLButtonElement>(`.shm-sf-filter[data-kind="${kind}"]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    apply(true);
  };
  filters.addEventListener('click', click);
  teardowns.set(element, () => filters.removeEventListener('click', click));
  apply(false);
  root.classList.add('is-ready');
}
