#!/usr/bin/env node
// Prove the tag mirror is byte-identical to what live sites load from jsDelivr.
//
//   node scripts/verify-mirror.mjs          git tag blob    vs jsDelivr (before upload)
//   node scripts/verify-mirror.mjs --cdn    sdk.shazamme.io vs jsDelivr (after upload)
//
// Checks every widget bundle jsDelivr served in the last 30 days, across all
// stats pages. Exits 1 on any mismatch, missing file or live non-tag ref
// (a stub pinned to a branch or commit is never mirrored, so it must be found).
// Read-only: no AWS credentials needed.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDELIVR_STATS, CONCURRENCY, cdnUrl, jsdelivrUrl, mapPool } from './mirror-config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE_FILE = /^\/dist\/([^/]+)\/[^/]+\/widget\.min\.js$/;
const SEMVER = /^v?\d+\.\d+\.\d+$/;
const PAGE_SIZE = 100;
const RETRIES = 3;

const useCdn = process.argv.includes('--cdn');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (attempt >= RETRIES || (res.status !== 429 && res.status < 500)) throw new Error(`${url} -> HTTP ${res.status}`);
    await sleep(1000 * 2 ** attempt);
  }
}

async function getAllPages(url) {
  const all = [];
  for (let page = 1; ; page++) {
    const rows = await getJson(`${url}${url.includes('?') ? '&' : '?'}limit=${PAGE_SIZE}&page=${page}`);
    all.push(...rows);
    if (rows.length < PAGE_SIZE) return all;
  }
}

async function getBytes(url) {
  const res = await fetch(url);
  if (!res.ok) return { status: res.status };
  return { status: res.status, hash: sha(Buffer.from(await res.arrayBuffer())) };
}

async function liveBundles() {
  const versions = await getAllPages(`${JSDELIVR_STATS}/versions?period=month`);
  const perVersion = await mapPool(versions, CONCURRENCY, async ({ version }) => {
    const files = await getAllPages(`${JSDELIVR_STATS}@${version}/files?period=month`);
    // jsDelivr stats drop a tag's leading "v"; sites request @v<version>.
    const isTag = SEMVER.test(version);
    const ref = isTag && !version.startsWith('v') ? `v${version}` : version;
    return files
      .filter((f) => BUNDLE_FILE.test(f.name) && f.hits.total > 0)
      .map((f) => ({ ref, isTag, name: BUNDLE_FILE.exec(f.name)[1], path: f.name.slice(1), hits: f.hits.total }));
  });
  return perVersion.flat().sort((a, b) => b.hits - a.hits);
}

function gitHash({ ref, path }) {
  try {
    return { status: 200, hash: sha(execFileSync('git', ['show', `${ref}:${path}`], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })) };
  } catch {
    return { status: 'missing in git' };
  }
}

async function check(b) {
  if (!b.isTag) return { ...b, ok: false, detail: 'live on a non-tag ref; not mirrored, switch this stub to a tag' };
  const [source, mirror] = await Promise.all([getBytes(jsdelivrUrl(b.ref, b.path)), useCdn ? getBytes(cdnUrl(b.name, b.ref)) : gitHash(b)]);
  const ok = Boolean(source.hash) && source.hash === mirror.hash;
  const detail = ok ? source.hash.slice(0, 12) : `jsDelivr ${source.status} ${source.hash?.slice(0, 12) ?? ''} / mirror ${mirror.status} ${mirror.hash?.slice(0, 12) ?? ''}`;
  return { ...b, ok, detail };
}

const bundles = await liveBundles();
console.log(`Checking ${bundles.length} live bundles: jsDelivr vs ${useCdn ? 'sdk.shazamme.io' : 'git tags'}\n`);
const results = await mapPool(bundles, CONCURRENCY, check);
for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${String(r.hits).padStart(7)}  ${r.name}@${r.ref}  ${r.detail}`);
const failures = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failures}/${results.length} identical`);
process.exit(failures ? 1 : 0);
