import type { QaPayload } from './qa-types';

export const QA_HASH_PREFIX = '#shz-qa=';
export const QA_ALLOWED_ORIGINS: readonly string[] = [
  'https://mcp.shazamme.com',
  'https://mcp-dev.shazamme.com',
];

const MAX_HASH_CHARS = 32768;
const MAX_PAGES = 100;
const MAX_WIDTHS = 13;
const MIN_WIDTH = 320;
const MAX_WIDTH = 1920;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
const BASE_RE = /^(https:\/\/web\.shazamme\.com)\/site\/([A-Za-z0-9]+)$/;
const BAD_PAGE_CHARS_RE = /[?#\\\s\u0000-\u001f]/;
export const FRAME_QUERY = '?preview=true&shz_qa_frame=1';
const MAX_DECODE_ROUNDS = 3;

function decodeBase64Url(text: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

// A segment is unsafe if it, or any successful percent-decoding of it (up to three rounds), is a dot
// segment or contains a slash, backslash or control character. A malformed escape in the raw path is
// refused; a decode error on a later round (`100%25-guaranteed` -> `100%-guaranteed`) is just a literal %.
function isSafeSegment(segment: string): boolean {
  let current = segment;
  for (let round = 0; round <= MAX_DECODE_ROUNDS; round++) {
    if (current === '.' || current === '..') return false;
    if (/[/\\\u0000-\u001f]/.test(current)) return false;
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return round > 0;
    }
    if (next === current) return true;
    current = next;
  }
  // Still decoding after the last allowed round: deeper encoding could hide a dot segment, so refuse it.
  return false;
}

function isValidPage(page: unknown): page is string {
  return (
    typeof page === 'string' &&
    page.startsWith('/') &&
    !page.includes('//') &&
    !page.includes('://') &&
    !BAD_PAGE_CHARS_RE.test(page) &&
    page.split('/').every(isSafeSegment)
  );
}

// The iframe URL for a page, or null if it would not stay inside this site on this origin.
export function frameUrl(base: string, page: string, loc: { origin: string }): string | null {
  const siteId = BASE_RE.exec(base)?.[2];
  if (!siteId) return null;
  let url: URL;
  try {
    url = new URL(base + page + FRAME_QUERY);
  } catch {
    return null;
  }
  const sitePath = `/site/${siteId}`;
  const inSite = url.pathname === sitePath || url.pathname.startsWith(`${sitePath}/`);
  return url.origin === loc.origin && inSite ? url.href : null;
}

function isValidWidths(widths: unknown): widths is number[] {
  return (
    Array.isArray(widths) &&
    widths.length >= 1 &&
    widths.length <= MAX_WIDTHS &&
    widths.every((w) => Number.isInteger(w) && w >= MIN_WIDTH && w <= MAX_WIDTH)
  );
}

// Returns the payload only when every field is valid for this page; otherwise null.
// `loc` is the origin and pathname of the page the probe runs on: base must be that site.
export function parsePayload(
  hash: string,
  loc: { origin: string; pathname: string },
): QaPayload | null {
  if (!hash.startsWith(QA_HASH_PREFIX) || hash.length > MAX_HASH_CHARS) return null;
  const json = decodeBase64Url(hash.slice(QA_HASH_PREFIX.length));
  if (json === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const p = raw as Record<string, unknown>;

  if (p.v !== 1) return null;
  if (typeof p.run !== 'string' || !UUID_RE.test(p.run)) return null;
  if (typeof p.token !== 'string' || !TOKEN_RE.test(p.token)) return null;
  if (typeof p.origin !== 'string' || !QA_ALLOWED_ORIGINS.includes(p.origin)) return null;
  if (typeof p.base !== 'string') return null;
  const base = BASE_RE.exec(p.base);
  if (!base || base[1] !== loc.origin) return null;
  const sitePath = `/site/${base[2]}`;
  if (loc.pathname !== sitePath && !loc.pathname.startsWith(`${sitePath}/`)) return null;
  if (!Array.isArray(p.pages) || p.pages.length < 1 || p.pages.length > MAX_PAGES) return null;
  if (!p.pages.every(isValidPage)) return null;
  if (!p.pages.every((page: string) => frameUrl(p.base as string, page, loc) !== null)) return null;
  if (!isValidWidths(p.widths)) return null;

  return {
    v: 1,
    run: p.run,
    token: p.token,
    origin: p.origin,
    base: p.base,
    pages: p.pages as string[],
    widths: p.widths,
  };
}
