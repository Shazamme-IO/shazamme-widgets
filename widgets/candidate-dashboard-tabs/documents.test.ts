// @vitest-environment jsdom
// Add Candidate File answers with the new record itself as `response`, not `response.item`.
// The tabbed dashboard read only `response.item`, so a good upload crashed on an undefined
// record and the file never showed. List actions must also survive a bare array.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'candidate-dashboard-tabs', VERSION, 'widget.min.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');

const PAGE = `
<div id="widget">
  <div data-rel="modal-loading" style="display:none"></div>
  <div data-rel="section-candidate-files"></div>
  <div data-rel="modal-new-file">
    <input type="file">
    <span class="text-file-name"></span>
    <select data-rel="candidate-file-type"><option value="t-cover" selected>Cover Letter</option></select>
    <button data-rel="button-save">Upload</button>
  </div>
</div>`;

const SAVED = { candidateFileID: 'f-new', candidateFileName: 'letter.pdf', siteCandidateFileTypeID: 't-cover' };

type Win = Record<string, any>;

async function save(addAnswer: unknown) {
  const win = window as unknown as Win;
  win.document.body.innerHTML = PAGE;
  win.localStorage.clear();
  if (!win.jQuery) win.eval(JQUERY);
  win.__shazLoadScript = vi.fn(() => Promise.resolve());

  const w = { sub: vi.fn(), unsub: vi.fn(), pub: vi.fn(), bag: () => undefined, config: () => Promise.resolve({}) };
  const auth: any = () => ({ currentUser: null, onAuthStateChanged: vi.fn() });
  auth.EmailAuthProvider = { credential: vi.fn() };
  win.firebase = { auth };
  win.shazamme = {
    ready: vi.fn(() => Promise.resolve()),
    register: vi.fn(() => w),
    user: vi.fn(() => Promise.resolve({ candidate: { candidateID: 'cand-1', isValidated: true, firstName: 'Ada', eMail: 'a@example.com' } })),
    auth: vi.fn(),
    pub: vi.fn(),
    message: { auth: 'site-auth' },
    site: () => Promise.resolve({ siteID: 'site-1' }),
    submit: vi.fn((req: { action: string }) => (req.action === 'Add Candidate File' ? Promise.resolve(addAnswer) : new Promise(() => {}))),
    fetch: () => new Promise(() => {}),
    firebase: () => ({}),
    bag: () => undefined,
    endSession: vi.fn(),
  };

  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['candidate-dashboard-tabs']({
    element: win.document.getElementById('widget')!,
    data: { config: {}, inEditor: false, siteId: 's1', page: 'dashboard' },
    $: win.jQuery,
    shazamme: win.shazamme,
  });

  const input = win.document.querySelector('input[type=file]')!;
  Object.defineProperty(input, 'files', { value: [new win.File(['abc'], 'letter.pdf', { type: 'application/pdf' })] });
  win.jQuery('[data-rel=button-save]')[0].click();

  return { win, $: (s: string) => win.jQuery(s) };
}

describe('candidate-dashboard-tabs uploads', () => {
  it('shows the uploaded file when Add Candidate File returns the record as response', async () => {
    const { $ } = await save({ status: true, response: SAVED });

    await vi.waitFor(() => expect($('[data-rel=item-candidate-file]')).toHaveLength(1));
    expect($('[data-rel=item-candidate-file]').attr('data-id')).toBe('f-new');
    expect($('[data-rel=modal-loading]').css('display')).toBe('none');
  });

  it('still reads the older response.item shape', async () => {
    const { $ } = await save({ status: true, response: { item: SAVED } });

    await vi.waitFor(() => expect($('[data-rel=item-candidate-file]')).toHaveLength(1));
  });

  it('adds nothing, stops the spinner and logs when the upload fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const alertSpy = vi.fn();
    (window as unknown as Win).alert = alertSpy;
    const { $ } = await save({ status: false, response: 'Upload failed' });

    await vi.waitFor(() => expect(error).toHaveBeenCalled());
    expect(alertSpy).toHaveBeenCalledWith('Upload failed (letter.pdf)');
    expect($('[data-rel=item-candidate-file]')).toHaveLength(0);
    expect($('[data-rel=modal-loading]').css('display')).toBe('none');
    error.mockRestore();
  });
});
