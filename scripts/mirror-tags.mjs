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
// overwrites a key that already exists (S3 conditional put), never deletes,
// never invalidates CloudFront. Re-running resumes: existing keys are skipped.
// DEFAULTS TO DRY-RUN. A --run finishes by running verify-mirror.mjs --cdn.

import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { BUCKET, PROFILE, REGION, CONCURRENCY, mirrorKey, jsdelivrUrl, mapPool } from './mirror-config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_TYPE = 'application/javascript';
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const BUNDLE_PATH = /^dist\/([^/]+)\/([^/]+)\/widget\.min\.js$/;
const MIN_AWS_CLI = [2, 22]; // first v2 release with s3api put-object --if-none-match

const run = process.argv.includes('--run');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
const awsArgs = (args) => [...args, '--profile', PROFILE, '--region', REGION];
const aws = (...args) => execFileSync('aws', awsArgs(args), { maxBuffer: 64 << 20 }).toString();
const awsAsync = promisify(execFile);

function checkAwsCli() {
  const out = execFileSync('aws', ['--version']).toString();
  const [, major, minor] = /aws-cli\/(\d+)\.(\d+)/.exec(out) || [];
  const tooOld = !major || +major < MIN_AWS_CLI[0] || (+major === MIN_AWS_CLI[0] && +minor < MIN_AWS_CLI[1]);
  if (tooOld) throw new Error(`AWS CLI ${MIN_AWS_CLI.join('.')}+ needed for --if-none-match; found: ${out.trim()}`);
}

function plannedObjects() {
  const tags = git('tag', '-l', 'v*').toString().split('\n').filter(Boolean);
  const objects = [];
  for (const tag of tags) {
    const byName = new Map();
    for (const path of git('ls-tree', '-r', '--name-only', tag, 'dist/').toString().split('\n')) {
      const match = BUNDLE_PATH.exec(path);
      if (match) byName.set(match[1], [...(byName.get(match[1]) || []), path]);
    }
    for (const [name, paths] of byName) {
      // The key holds one bundle per widget per tag. Stop before any upload
      // rather than guess which version a live stub points at.
      if (paths.length > 1) throw new Error(`${tag}: ${name} has ${paths.length} bundle versions (${paths.join(', ')}); decide which to mirror before running`);
      objects.push({ tag, name, path: paths[0], key: mirrorKey(name, tag) });
    }
  }
  return objects;
}

function existingKeys() {
  // CLI v2 follows every page itself and applies --query to the merged result.
  const out = aws('s3api', 'list-objects-v2', '--bucket', BUCKET, '--prefix', 'js/widget/', '--query', 'Contents[].Key', '--output', 'json');
  return new Set(JSON.parse(out) || []);
}

async function download(o) {
  const res = await fetch(jsdelivrUrl(o.tag, o.path));
  if (!res.ok) throw new Error(`${o.tag}/${o.path}: jsDelivr HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  const body = Buffer.from(await res.arrayBuffer());
  if (!type.includes('javascript') || body.length === 0) throw new Error(`${o.tag}/${o.path}: jsDelivr sent ${body.length} bytes of ${type}`);
  const gitHash = sha(git('show', `${o.tag}:${o.path}`));
  return { ...o, body, movedTag: sha(body) !== gitHash };
}

checkAwsCli();
const objects = plannedObjects();
const existing = existingKeys();
const toUpload = objects.filter((o) => !existing.has(o.key));

console.log(`Mirror ${objects.length} bundles from ${new Set(objects.map((o) => o.tag)).size} tags  (${run ? 'LIVE --run' : 'DRY RUN'})`);
console.log(`  already in S3 (skipped, never overwritten): ${objects.length - toUpload.length}`);
console.log(`  to upload: ${toUpload.length}  -> s3://${BUCKET}/js/widget/<name>/<tag>/widget.min.js`);
for (const o of toUpload.slice(0, 5)) console.log(`    ${o.tag}:${o.path} -> ${o.key}`);
if (toUpload.length > 5) console.log(`    ... and ${toUpload.length - 5} more`);

if (!run) {
  console.log('\n(dry run: nothing uploaded. Re-run with --run to upload.)');
  process.exit(0);
}

// Download and check everything first: any failure stops before the first upload.
const downloads = await mapPool(toUpload, CONCURRENCY, download);
for (const d of downloads.filter((d) => d.movedTag)) console.log(`  note: ${d.name}@${d.tag} differs from git (tag moved); mirroring jsDelivr's copy`);

const stage = mkdtempSync(join(tmpdir(), 'widget-mirror-'));
let done = 0;
let failed = false; // stop starting new uploads once one fails
try {
  await mapPool(downloads, CONCURRENCY, async (d, i) => {
    if (failed) return;
    const file = join(stage, `${i}.js`);
    writeFileSync(file, d.body);
    try {
      await awsAsync('aws', awsArgs(['s3api', 'put-object', '--bucket', BUCKET, '--key', d.key, '--body', file,
        '--content-type', CONTENT_TYPE, '--cache-control', CACHE_CONTROL, '--if-none-match', '*']));
    } catch (e) {
      failed = true;
      throw new Error(`upload failed at ${d.key} after ${done} of ${downloads.length}; re-run to resume.\n${e.stderr || e.message}`);
    }
    if (++done % 50 === 0) console.log(`  uploaded ${done}/${downloads.length}`);
  });
} finally {
  rmSync(stage, { recursive: true, force: true });
}
console.log(`Uploaded ${done}. Verifying against jsDelivr...\n`);
execFileSync('node', [join(ROOT, 'scripts', 'verify-mirror.mjs'), '--cdn'], { stdio: 'inherit' });
