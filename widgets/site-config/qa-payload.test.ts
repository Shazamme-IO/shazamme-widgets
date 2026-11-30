import { describe, expect, it } from 'vitest';
import { frameUrl, parsePayload } from './qa-payload';
import { encodePayload, goodPayload, LOC } from './qa-test-helpers';

const parse = (over: Record<string, unknown>, loc = LOC) => parsePayload(encodePayload(goodPayload(over)), loc);

describe('parsePayload', () => {
  it('accepts a good payload', () => {
    const p = parse({});
    expect(p).not.toBeNull();
    expect(p?.pages).toEqual(['/', '/jobs']);
    expect(p?.widths).toEqual([1920, 768, 320]);
  });

  it('rejects a hash without the prefix', () => {
    expect(parsePayload('#other=abc', LOC)).toBeNull();
    expect(parsePayload('', LOC)).toBeNull();
  });

  it('rejects bad base64url and bad JSON', () => {
    expect(parsePayload('#shz-qa=***', LOC)).toBeNull();
    expect(parsePayload('#shz-qa=' + btoa('not json').replace(/=+$/, ''), LOC)).toBeNull();
    expect(parsePayload(encodePayload([1, 2]), LOC)).toBeNull();
  });

  it.each([
    ['version', { v: 2 }],
    ['run not a UUID', { run: 'nope' }],
    ['token too short', { token: 'a'.repeat(31) }],
    ['token too long', { token: 'a'.repeat(129) }],
    ['token bad chars', { token: 'a'.repeat(31) + '+' }],
    ['token not a string', { token: 12345 }],
    ['origin not allowlisted', { origin: 'https://evil.example.com' }],
    ['origin wildcard', { origin: '*' }],
    ['origin lookalike', { origin: 'https://mcp.shazamme.com.evil.com' }],
    ['base other host', { base: 'https://evil.example.com/site/abc123' }],
    ['base other site id', { base: 'https://web.shazamme.com/site/zzz999' }],
    ['base non alnum id', { base: 'https://web.shazamme.com/site/abc-123' }],
    ['base with trailing path', { base: 'https://web.shazamme.com/site/abc123/x' }],
    ['pages empty', { pages: [] }],
    ['pages too many', { pages: Array.from({ length: 101 }, (_, i) => `/p${i}`) }],
    ['page without slash', { pages: ['jobs'] }],
    ['page with //', { pages: ['//evil.com'] }],
    ['page with scheme', { pages: ['/redirect/https://evil.com'] }],
    ['page with query', { pages: ['/a?b=1'] }],
    ['page with hash', { pages: ['/a#b'] }],
    ['page not a string', { pages: [5] }],
    ['widths empty', { widths: [] }],
    ['widths too many', { widths: Array.from({ length: 14 }, (_, i) => 320 + i) }],
    ['width too small', { widths: [319] }],
    ['width too large', { widths: [1921] }],
    ['dot segment ..', { pages: ['/../../site/OTHERID/home'] }],
    ['dot segment .', { pages: ['/a/./b'] }],
    ['encoded dot segments', { pages: ['/%2e%2e/x'] }],
    ['encoded dot segments upper', { pages: ['/%2E%2E/x'] }],
    ['mixed encoded dot', { pages: ['/.%2e/x'] }],
    ['double encoded dot segments', { pages: ['/%252e%252e/x'] }],
    ['encoded slash', { pages: ['/a%2fb'] }],
    ['encoded backslash', { pages: ['/a%5cb'] }],
    ['bad percent escape in the raw path', { pages: ['/a%zz'] }],
    ['dot segment hidden behind a later round', { pages: ['/%252e%252e%252f'] }],
    ['dot segment encoded deeper than the decode rounds', { pages: ['/%25252525252e%25252525252e/x'] }],
    ['raw backslash', { pages: ['/a\\b'] }],
    ['width not an integer', { widths: [500.5] }],
    ['width as string', { widths: ['500'] }],
  ])('rejects %s', (_name, over) => {
    expect(parse(over)).toBeNull();
  });

  it('accepts 100 pages and 13 widths', () => {
    const pages = Array.from({ length: 100 }, (_, i) => `/p${i}`);
    const widths = [1920, 1440, 1300, 1200, 1100, 1024, 925, 870, 768, 650, 480, 375, 320];
    expect(parse({ pages, widths })).not.toBeNull();
  });

  it('accepts the dev origin', () => {
    expect(parse({ origin: 'https://mcp-dev.shazamme.com' })).not.toBeNull();
  });

  it('rejects when the current page is not on the payload site', () => {
    expect(parse({}, { origin: 'https://web.shazamme.com', pathname: '/site/other1/home' })).toBeNull();
    expect(parse({}, { origin: 'https://example.com', pathname: '/site/abc123/home' })).toBeNull();
    expect(parse({}, { origin: 'https://web.shazamme.com', pathname: '/site/abc1234' })).toBeNull();
  });

  it('accepts the site root path', () => {
    expect(parse({}, { origin: 'https://web.shazamme.com', pathname: '/site/abc123' })).not.toBeNull();
  });

  it('accepts ordinary and percent-encoded page names', () => {
    expect(parse({ pages: ['/', '/about-us', '/jobs/sales%20manager', '/a.b/c', '/100%25-guaranteed'] })).not.toBeNull();
  });
});

describe('frameUrl', () => {
  const base = 'https://web.shazamme.com/site/abc123';
  const loc = { origin: 'https://web.shazamme.com' };

  it('builds the frame URL for a page', () => {
    expect(frameUrl(base, '/jobs', loc)).toBe('https://web.shazamme.com/site/abc123/jobs?preview=true&shz_qa_frame=1');
    expect(frameUrl(base, '/', loc)).toBe('https://web.shazamme.com/site/abc123/?preview=true&shz_qa_frame=1');
  });

  it('refuses a URL that leaves the site once the browser normalises it', () => {
    expect(frameUrl(base, '/../../site/OTHERID/home', loc)).toBeNull();
    expect(frameUrl(base, '/%2e%2e/x', loc)).toBeNull();
    expect(frameUrl(base, '/..', loc)).toBeNull();
  });

  it('refuses a different origin', () => {
    expect(frameUrl(base, '/x', { origin: 'https://evil.example.com' })).toBeNull();
  });
});
