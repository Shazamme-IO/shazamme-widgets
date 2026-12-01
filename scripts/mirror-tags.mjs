#!/usr/bin/env node
// Mirror every released tag's widget bundles to S3, byte for byte, at a
// tag-pinned key, so Duda stubs can move off jsDelivr without any code change.
//
//   node scripts/mirror-tags.mjs [--run]
//
// For each tag v* and each dist/<name>/<ver>/widget.min.js in that tag:
//   cdn.jsdelivr.net/gh/<repo>@<tag>/dist/<name>/<ver>/widget.min.js
//     -> s3://<bucket>/js/widget/<name>/<tag>/widget.min.js
//
// Bytes come from jsDelivr, not git: a few tags were moved after jsDelivr
// cached them, and live sites run jsDelivr's copy. Git only lists what exists.
//
// ADDITIVE ONLY. It never writes the stable pointer js/widget/<name>/widget.min.js
// (site-config, login-dialog and upload-dialog serve live from it), never
// overwrites a key that already exists, never deletes, never invalidates
// CloudFront. DEFAULTS TO DRY-RUN.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUCKET = 'shazamme.io-us-east-1-public-file';
const PROFILE = 'sdk-deployer';
const REGION = 'us-east-1';
const PREFIX = 'js/widget/';
const CONTENT_TYPE = 'application/javascript';
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const JSDELIVR = 'https://cdn.jsdelivr.net/gh/Shazamme-IO/shazamme-widgets';
const BUNDLE_PATH = /^dist\/([^/]+)\/([^/]+)\/widget\.min\.js$/;

const run = process.argv.includes('--run');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 64 << 20 });
const aws = (...args) =>
  execFileSync('aws', [...args, '--profile', PROFILE, '--region', REGION], { maxBuffer: 64 << 20 }).toString();

function plannedObjects() {
  const tags = git('tag', '-l', 'v*').toString().split('\n').filter(Boolean);
  const objects = [];
  for (const tag of tags) {
    const seen = new Set();
    const paths = git('ls-tree', '-r', '--name-only', tag, 'dist/').toString().split('\n');
    for (const path of paths) {
      const match = BUNDLE_PATH.exec(path);
      if (!match) continue;
      const [, name] = match;
      if (seen.has(name)) throw new Error(`${tag}: more than one bundle version for ${name}; key would be ambiguous`);
      seen.add(name);
      objects.push({ tag, name, path, key: `${PREFIX}${name}/${tag}/widget.min.js` });
    }
  }
  return objects;
}

function existingKeys() {
  const out = aws('s3api', 'list-objects-v2', '--bucket', BUCKET, '--prefix', PREFIX, '--query', 'Contents[].Key', '--output', 'json');
  return new Set(JSON.parse(out) || []);
}

const objects = plannedObjects();
const existing = existingKeys();
const toUpload = objects.filter((o) => !existing.has(o.key));
const tags = new Set(objects.map((o) => o.tag));

console.log(`Mirror ${objects.length} bundles from ${tags.size} tags  (${run ? 'LIVE --run' : 'DRY RUN'})`);
console.log(`  already in S3 (skipped, never overwritten): ${objects.length - toUpload.length}`);
console.log(`  to upload: ${toUpload.length}  -> s3://${BUCKET}/${PREFIX}<name>/<tag>/widget.min.js`);
for (const o of toUpload.slice(0, 5)) console.log(`    ${o.tag}:${o.path} -> ${o.key}`);
if (toUpload.length > 5) console.log(`    ... and ${toUpload.length - 5} more`);

if (!run) {
  console.log('\n(dry run: nothing uploaded. Re-run with --run to upload.)');
  process.exit(0);
}

const stage = mkdtempSync(join(tmpdir(), 'widget-mirror-'));
try {
  for (const o of toUpload) {
    const file = join(stage, o.key);
    mkdirSync(dirname(file), { recursive: true });
    const res = await fetch(`${JSDELIVR}@${o.tag}/${o.path}`);
    if (!res.ok) throw new Error(`${o.tag}/${o.path}: jsDelivr HTTP ${res.status}; nothing uploaded`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  for (const o of toUpload) {
    aws('s3api', 'put-object', '--bucket', BUCKET, '--key', o.key, '--body', join(stage, o.key),
      '--content-type', CONTENT_TYPE, '--cache-control', CACHE_CONTROL, '--if-none-match', '*');
    process.stdout.write('.');
  }
  console.log(`\nUploaded ${toUpload.length}. Now run: node scripts/verify-mirror.mjs --cdn`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
