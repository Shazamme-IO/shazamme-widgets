// Shared by mirror-tags.mjs and verify-mirror.mjs so the upload path and the
// verified path can never drift apart.

export const REPO = 'Shazamme-IO/shazamme-widgets';
export const BUCKET = 'shazamme.io-us-east-1-public-file';
export const PROFILE = 'sdk-deployer';
export const REGION = 'us-east-1';
export const JSDELIVR = `https://cdn.jsdelivr.net/gh/${REPO}`;
export const JSDELIVR_STATS = `https://data.jsdelivr.com/v1/stats/packages/gh/${REPO}`;
export const CDN_ORIGIN = 'https://sdk.shazamme.io';
export const CONCURRENCY = 8;

export const mirrorKey = (name, tag) => `js/widget/${name}/${tag}/widget.min.js`;
export const cdnUrl = (name, tag) => `${CDN_ORIGIN}/${mirrorKey(name, tag)}`;
export const jsdelivrUrl = (tag, path) => `${JSDELIVR}@${tag}/${path}`;

// Run fn over items with at most `limit` in flight; results keep input order.
export async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
