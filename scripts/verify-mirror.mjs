#!/usr/bin/env node
// Prove the tag mirror is byte-identical to what live sites load from jsDelivr.
//
//   node scripts/verify-mirror.mjs          git tag blob   vs jsDelivr  (before upload)
//   node scripts/verify-mirror.mjs --cdn    sdk.shazamme.io vs jsDelivr (after upload)
//
// Checks every widget bundle jsDelivr served in the last 30 days. Exits 1 on
// any mismatch or missing file. Read-only: no AWS credentials needed.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'Shazamme-IO/shazamme-widgets';
const STATS = `https://data.jsdelivr.com/v1/stats/packages/gh/${REPO}`;
const JSDELIVR = `https://cdn.jsdelivr.net/gh/${REPO}`;
const CDN = 'https://sdk.shazamme.io/js/widget';
const BUNDLE_FILE = /^\/dist\/([^/]+)\/[^/]+\/widget\.min\.js$/;

const useCdn = process.argv.includes('--cdn');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function getBytes(url) {
  const res = await fetch(url);
  if (!res.ok) return { status: res.status };
  return { status: res.status, hash: sha(Buffer.from(await res.arrayBuffer())) };
}

async function liveBundles() {
  const versions = await getJson(`${STATS}/versions?period=month&limit=100`);
  const bundles = [];
  for (const { version } of versions) {
    const files = await getJson(`${STATS}@${version}/files?period=month&limit=100`);
    for (const f of files) {
      const match = BUNDLE_FILE.exec(f.name);
      // jsDelivr stats drop the tag's leading "v"; sites request @v<version>.
      const tag = version.startsWith('v') ? version : `v${version}`;
      if (match && f.hits.total > 0) bundles.push({ tag, name: match[1], file: f.name, hits: f.hits.total });
    }
  }
  return bundles.sort((a, b) => b.hits - a.hits);
}

function mirrorHash({ tag, name, file }) {
  if (!useCdn) {
    try {
      const blob = execFileSync('git', ['show', `${tag}:${file.slice(1)}`], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
      return { status: 200, hash: sha(blob) };
    } catch {
      return { status: 'missing in git' };
    }
  }
  return getBytes(`${CDN}/${name}/${tag}/widget.min.js`);
}

const bundles = await liveBundles();
console.log(`Checking ${bundles.length} live bundles: jsDelivr vs ${useCdn ? 'sdk.shazamme.io' : 'git tags'}\n`);
let failures = 0;
for (const b of bundles) {
  const [source, mirror] = await Promise.all([getBytes(`${JSDELIVR}@${b.tag}${b.file}`), mirrorHash(b)]);
  const ok = source.hash && source.hash === mirror.hash;
  if (!ok) failures++;
  const detail = ok ? source.hash.slice(0, 12) : `jsDelivr ${source.status} ${source.hash?.slice(0, 12) ?? ''} / mirror ${mirror.status} ${mirror.hash?.slice(0, 12) ?? ''}`;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${String(b.hits).padStart(7)}  ${b.name}@${b.tag}  ${detail}`);
}
console.log(`\n${bundles.length - failures}/${bundles.length} identical`);
process.exit(failures ? 1 : 0);
