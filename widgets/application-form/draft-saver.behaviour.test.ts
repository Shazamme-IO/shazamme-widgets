// @vitest-environment jsdom
// Runs the real isDraftTrackingOn/createDraftSaver bodies: incomplete applications
// are saved only on v2 sites, only once there is an email, files travel once, and
// the real Apply Job waits for an in-flight save so it always completes the draft.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8');

function body(marker: string): string {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error(`marker not found: ${marker}`);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced braces after ${marker}`);
}

function line(marker: string): string {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error(`marker not found: ${marker}`);
  return src.slice(start, src.indexOf('\n', start));
}

type Form = { candidate: Record<string, unknown>; application: Record<string, unknown>; files: Record<string, { name: string; content: string } | null> };
type Saver = { id: () => string | null; schedule: () => void; flush: () => Promise<void>; close: () => Promise<void>; forget: () => void };
type Api = {
  isOn: (d: unknown, sdk: unknown) => boolean;
  create: (o: { sdk: unknown; siteID: string; jobID: string; collect: () => Form; onError?: (e: unknown) => void }) => Saver;
};

const code = [
  line('const DRAFT_SAVE_DELAY_MS'),
  line('const DRAFT_EMAIL'),
  body('function isDraftTrackingOn(d, sdk) {'),
  body('function createDraftSaver(opts) {'),
].join('\n');
// eslint-disable-next-line no-new-func
const api = new Function(`${code}; return { isOn: isDraftTrackingOn, create: createDraftSaver };`)() as Api;

function fakeSdk(version = '2.9.4') {
  const store = new Map<string, string>();
  const sent: Record<string, unknown>[] = [];
  let resolveNext: (() => void) | null = null;
  return {
    sent,
    holdNext() { return new Promise<void>((r) => { resolveNext = r; }); },
    sdk: {
      _v: version,
      uuid: () => 'draft-1',
      store: (k: string, v?: string | null) => {
        if (v === undefined) return store.get(k) ?? null;
        if (v === null) { store.delete(k); return undefined; }
        store.set(k, v);
        return v;
      },
      submit: vi.fn(async (b: Record<string, unknown>) => {
        sent.push(b);
        if (resolveNext) { const r = resolveNext; resolveNext = null; r(); }
        return { status: true };
      }),
    },
  };
}

let form: Form;
const collect = () => form;

beforeEach(() => {
  vi.useFakeTimers();
  form = { candidate: { eMail: 'sam@example.com', firstName: 'Sam' }, application: { referralSource: 'seek' }, files: { resume: null, cover: null } };
});
afterEach(() => vi.useRealTimers());

describe('isDraftTrackingOn', () => {
  const on = { config: { trackIncomplete: true } };
  it('is on for a v2 site with the setting on', () => expect(api.isOn(on, { _v: '2.9.4' })).toBe(true));
  it('is off on the legacy PHP/Vinyl SDK', () => expect(api.isOn(on, { _v: '1.0.6' })).toBe(false));
  it('is off unless the widget turns it on', () => expect(api.isOn({ config: {} }, { _v: '2.9.4' })).toBe(false));
  it('is off in the Duda editor', () => expect(api.isOn({ ...on, inEditor: true }, { _v: '2.9.4' })).toBe(false));
});

describe('createDraftSaver', () => {
  it('saves once after a burst of changes, keyed on a stored draftID', async () => {
    const f = fakeSdk();
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule(); s.schedule(); s.schedule();
    await vi.runAllTimersAsync();
    expect(f.sent).toHaveLength(1);
    expect(f.sent[0]).toMatchObject({
      action: 'Save Draft Application', dudaSiteID: 'duda-1', draftID: 'draft-1',
      application: { jobID: 'job-1', referralSource: 'seek' }, candidate: { eMail: 'sam@example.com' },
    });
    expect(f.sdk.store('applicationDraft:job-1')).toBe('draft-1');
  });

  it('sends nothing until there is a valid email', async () => {
    const f = fakeSdk();
    form.candidate.eMail = 'sam@';
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule();
    await vi.runAllTimersAsync();
    expect(f.sent).toHaveLength(0);
    expect(s.id()).toBeNull();
  });

  it('sends a file once, not on every save', async () => {
    const f = fakeSdk();
    form.files.resume = { name: 'cv.pdf', content: 'QUJD' };
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule();
    await vi.runAllTimersAsync();
    s.schedule();
    await vi.runAllTimersAsync();
    expect(f.sent[0].application).toMatchObject({ resumeFile: 'QUJD', resumeFileName: 'cv.pdf' });
    expect(f.sent[1].application).not.toHaveProperty('resumeFile');
  });

  it('flush sends a pending save straight away (tab hidden)', async () => {
    const f = fakeSdk();
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule();
    await s.flush();
    expect(f.sent).toHaveLength(1);
  });

  it('close waits for an in-flight save and stops any later one', async () => {
    const f = fakeSdk();
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule();
    const landed = f.holdNext();
    await vi.runAllTimersAsync();
    await s.close();
    await landed;
    s.schedule();
    await vi.runAllTimersAsync();
    expect(f.sent).toHaveLength(1);
  });

  it('a failed save is reported, never thrown', async () => {
    const f = fakeSdk();
    f.sdk.submit.mockRejectedValueOnce(new Error('offline'));
    const onError = vi.fn();
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect, onError });
    s.schedule();
    await vi.runAllTimersAsync();
    await expect(s.close()).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('forget drops the draftID so a later application starts a new draft', async () => {
    const f = fakeSdk();
    const s = api.create({ sdk: f.sdk, siteID: 'duda-1', jobID: 'job-1', collect });
    s.schedule();
    await vi.runAllTimersAsync();
    s.forget();
    expect(s.id()).toBeNull();
    expect(f.sdk.store('applicationDraft:job-1')).toBeNull();
  });
});
