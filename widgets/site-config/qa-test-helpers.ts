export const RUN = '123e4567-e89b-42d3-a456-426614174000';
export const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789ABCD';
export const SITE = 'https://web.shazamme.com/site/abc123';

export function goodPayload(over: Record<string, unknown> = {}) {
  return {
    v: 1,
    run: RUN,
    token: TOKEN,
    origin: 'https://mcp.shazamme.com',
    base: SITE,
    pages: ['/', '/jobs'],
    widths: [1920, 768, 320],
    ...over,
  };
}

export function encodePayload(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return '#shz-qa=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const LOC = { origin: 'https://web.shazamme.com', pathname: '/site/abc123/home' };
