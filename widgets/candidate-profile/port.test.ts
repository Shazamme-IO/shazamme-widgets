// @vitest-environment jsdom
// The candidate dashboard with the Manage Documents tabs ("Candidate Profile") was pasted
// inline in Widget Builder. Add Candidate File answers with the new record itself as
// `response` (not `response.item`), so an upload never showed until a refresh, and a list
// action answering anything but { items } crashed a .map(). Ported, an upload must appear
// straight away and the lists must survive either shape.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'candidate-profile', VERSION, 'widget.min.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');

const PAGE = `
<div id="widget">
  <div class="main-content" style="display:none">
    <div data-rel="section" data-navigation="file">
      <section><div data-rel="collection-file-type"></div></section>
    </div>
  </div>
</div>`;

const TYPE = { candidateFileTypeID: 't-cover', siteCandidateFileTypeID: 't-cover', candidateFileType: 'Cover Letter', disabled: false };
const SAVED = { candidateFileID: 'f-new', candidateFileName: 'letter.pdf', siteCandidateFileTypeID: 't-cover', candidateFileTypeID: null };
const UPLOAD = { name: 'letter.pdf', type: 't-cover', content: 'QUJD' };

type Win = Record<string, any>;
type Answers = Record<string, unknown>;

async function mount(answers: Answers) {
  const win = window as unknown as Win;
  win.document.body.innerHTML = PAGE;
  win.localStorage.clear();
  if (!win.jQuery) win.eval(JQUERY);

  win.__shazLoadScript = vi.fn(() => Promise.resolve());

  const subs: Record<string, (...a: unknown[]) => void> = {};
  const w = {
    sub: vi.fn((name: string, fn: () => void) => { subs[name] = fn; }),
    unsub: vi.fn(),
    pub: vi.fn(),
    config: () => Promise.resolve({}),
    bag: () => undefined,
  };
  const submit = vi.fn((req: { action: string }) =>
    req.action in answers ? Promise.resolve(answers[req.action]) : new Promise(() => {}));
  const uploadDialog = {
    message: { uploadShow: 'upload-show', uploadSubmit: 'upload-submit', uploadCancel: 'upload-cancel' },
    configuration: {},
  };

  win.shazamme = {
    ready: vi.fn(() => Promise.resolve()),
    register: vi.fn(() => w),
    user: vi.fn(() => Promise.resolve({ candidate: { candidateID: 'cand-1', isValidated: true, firstName: 'Ada' }, candidateID: 'cand-1' })),
    sub: vi.fn(),
    pub: vi.fn(),
    message: { auth: 'site-auth' },
    site: () => Promise.resolve({ siteID: 'site-1', documentUri: 'https://docs.example.com' }),
    submit,
    fetch: () => new Promise(() => {}),
    firebase: () => ({}),
    bag: (key: string) => (key === 'upload-dialog' ? uploadDialog : undefined),
  };
  win.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: vi.fn() }) };

  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['candidate-profile']({
    element: win.document.getElementById('widget')!,
    data: { config: {}, inEditor: false, siteId: 's1', page: 'dashboard', locale: 'en' },
    $: win.jQuery,
    shazamme: win.shazamme,
  });

  await vi.waitFor(() => expect(subs['upload-dialog-ready']).toBeDefined());
  subs['upload-dialog-ready']();

  const $ = (s: string) => win.jQuery(s);
  await vi.waitFor(() => expect($('[data-rel=button-file]')).toHaveLength(1));

  return { win, w, subs, submit, $, uploadDialog };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function upload(subs: Record<string, (...a: unknown[]) => void>, $: (s: string) => any) {
  $('[data-rel=button-file]')[0].click();
  subs['upload-submit']([UPLOAD]);
}

const LISTS = (files: unknown, types: unknown = { status: true, response: { items: [TYPE] } }) => ({
  'Get Candidate Files': files,
  'Get Candidate File Types': types,
});

describe('candidate-profile port', () => {
  it('loads the SDK through the shared loader and registers as candidate-profile', async () => {
    const { win } = await mount(LISTS({ status: true, response: { items: [] } }));

    expect(win.__shazLoadScript).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/sdk\.shazamme\.io\/js\/shazamme-1\.0\.\d+\.min\.js$/));
    expect(win.shazamme.register).toHaveBeenCalledWith('candidate-profile', expect.anything());
  });

  describe('Manage Documents after an upload (#403)', () => {
    const SAVE = { status: true, response: SAVED };

    it('shows the uploaded file at once when Add Candidate File returns the record as response', async () => {
      const { subs, $ } = await mount({ ...LISTS({ status: true, response: { items: [] } }), 'Add Candidate File': SAVE });

      upload(subs, $);

      await vi.waitFor(() => expect($('[data-rel=collection-file] [data-rel=item-candidate-file]')).toHaveLength(1));
      const item = $('[data-rel=item-candidate-file]');
      expect(item.attr('data-id')).toBe('f-new');
      expect(item.find('a').text()).toBe('letter.pdf');
      expect(item.find('a').attr('href')).toBe('https://docs.example.com/t-cover/f-new');
      expect(item.find('.text-type').text()).toBe('Cover Letter');
    });

    it('still reads the older response.item shape', async () => {
      const { subs, $ } = await mount({ ...LISTS({ status: true, response: { items: [] } }), 'Add Candidate File': { status: true, response: { item: SAVED } } });

      upload(subs, $);

      await vi.waitFor(() => expect($('[data-rel=item-candidate-file]')).toHaveLength(1));
    });

    it('hides the empty message once the first file lands', async () => {
      const { subs, $ } = await mount({ ...LISTS({ status: true, response: { items: [] } }), 'Add Candidate File': SAVE });
      $('[data-rel=message-empty]').removeClass('hidden');

      upload(subs, $);

      await vi.waitFor(() => expect($('[data-rel=item-candidate-file]')).toHaveLength(1));
      expect($('[data-rel=message-empty]').hasClass('hidden')).toBe(true);
    });

    it('adds a file under the type it was uploaded to when the record omits the type', async () => {
      const { subs, $ } = await mount({
        ...LISTS({ status: true, response: { items: [] } }),
        'Add Candidate File': { status: true, response: { ...SAVED, siteCandidateFileTypeID: null } },
      });

      upload(subs, $);

      await vi.waitFor(() => expect($('[data-collection-file=t-cover] [data-rel=item-candidate-file]')).toHaveLength(1));
    });

    it('adds nothing and logs when the upload fails', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { subs, $ } = await mount({ ...LISTS({ status: true, response: { items: [] } }), 'Add Candidate File': { status: false, response: 'Upload failed' } });

      upload(subs, $);
      await flush();
      await flush();

      expect($('[data-rel=item-candidate-file]')).toHaveLength(0);
      expect(error).toHaveBeenCalled();
      error.mockRestore();
    });

    it('lists the files already saved on load', async () => {
      const { $ } = await mount(LISTS({ status: true, response: { items: [{ data: SAVED }] } }));

      await vi.waitFor(() => expect($('[data-rel=item-candidate-file]')).toHaveLength(1));
    });
  });

  describe('list actions that do not answer { items } (the .map() crash)', () => {
    it.each([
      ['a bare array', [{ data: SAVED }], [TYPE]],
      ['a response that is a bare array', { status: true, response: [{ data: SAVED }] }, { status: true, response: [TYPE] }],
      ['an error string', { status: false, response: 'Boom' }, { status: true, response: { items: [TYPE] } }],
      ['an empty response', {}, { status: true, response: { items: [TYPE] } }],
    ])('renders the tabs when Get Candidate Files answers %s', async (_, files, types) => {
      const { $ } = await mount(LISTS(files, types));

      expect($('[data-rel=button-file]')).toHaveLength(1);
    });

    it('does not throw when Get Candidate File Types answers a bare array', async () => {
      const unhandled = vi.fn();
      process.on('unhandledRejection', unhandled);

      const { $ } = await mount(LISTS({ status: true, response: { items: [] } }, [TYPE]));
      await flush();

      expect($('[data-rel=button-file]')).toHaveLength(1);
      expect(unhandled).not.toHaveBeenCalled();
      process.off('unhandledRejection', unhandled);
    });
  });
});
