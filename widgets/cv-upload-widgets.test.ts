// @vitest-environment jsdom
// Every candidate CV / cover letter upload follows the shared rule in core/cv-upload.ts (Rick, 28 Dec 2026):
// PDF, DOC or DOCX up to 10 MB. NGO Recruitment got an .mp4 "CV"; JoH and WSR got .odt files TrackerRMS refused.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as shmCv from '../core/cv-upload';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')).version as string;
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');
const source = (name: string) => readFileSync(join(here, name, 'legacy.js'), 'utf8').replace(/\r\n/g, '\n');
const bundle = (name: string) => readFileSync(join(here, '..', 'dist', name, VERSION, 'widget.min.js'), 'utf8');

const ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MESSAGE = 'Please upload your CV as a PDF or Word document (max 10 MB).';
const MB = 1024 * 1024;

type Win = Record<string, any>;
const win = window as unknown as Win;
if (!win.jQuery) win.eval(JQUERY);

function body(src: string, marker: string): string {
  const start = src.indexOf(marker);
  if (start < 0) throw new Error(`marker not found: ${marker}`);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced braces after ${marker}`);
}

function fileInput(name: string, size: number, type = ''): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'file';
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  let files: File[] = [file];
  Object.defineProperty(input, 'files', { configurable: true, get: () => files });
  Object.defineProperty(input, 'value', { configurable: true, get: () => (files.length ? `C:\\fakepath\\${name}` : ''), set: (v: string) => { if (!v) files = []; } });
  document.body.appendChild(input);
  return input;
}

const ALERT_WIDGETS = ['job-app-sq-linkout', 'job-app-sq-sr', 'candidate-dashboard', 'candidate-dashboard-tabs'];

function cvRejectedFrom(name: string, config: Record<string, unknown> = {}) {
  const src = source(name);
  const rule = /const cvRule = [^\n]+\n/.exec(src)![0];
  const alert = vi.fn();
  // eslint-disable-next-line no-new-func
  const fn = new Function('$', 'shmCv', 'data', 'alert', `${rule}${body(src, 'function cvRejected(input, kind) {')}; return cvRejected;`)(
    win.jQuery, shmCv, { config }, alert,
  ) as (input: HTMLInputElement, kind: string) => boolean;
  return { cvRejected: fn, alert };
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe.each(ALERT_WIDGETS)('%s resume and cover letter fields', (name) => {
  it('refuses .odt and .mp4 files with the plain message and empties the field', () => {
    const { cvRejected, alert } = cvRejectedFrom(name);
    for (const [file, type] of [['Blank-Doc.odt', 'application/vnd.oasis.opendocument.text'], ['cv.mp4', 'video/mp4']]) {
      const input = fileInput(file, 1000, type);
      expect(cvRejected(input, 'cv')).toBe(true);
      expect(input.files).toHaveLength(0);
    }
    expect(alert).toHaveBeenCalledWith(MESSAGE);
  });

  it('keeps PDF and Word files, and an empty field is not refused', () => {
    const { cvRejected, alert } = cvRejectedFrom(name);
    expect(cvRejected(fileInput('cv.pdf', MB, 'application/pdf'), 'cv')).toBe(false);
    expect(cvRejected(fileInput('cover.docx', MB, ''), 'cover')).toBe(false);
    const empty = document.createElement('input');
    empty.type = 'file';
    expect(cvRejected(empty, 'cv')).toBe(false);
    expect(alert).not.toHaveBeenCalled();
  });

  it('caps the size at 10 MB even when the site allows more, using the site size wording when set', () => {
    const { cvRejected, alert } = cvRejectedFrom(name, { maxUploadSize: '25', resumeSizeWarning: 'Too big!' });
    expect(cvRejected(fileInput('cv.pdf', 11 * MB, 'application/pdf'), 'cv')).toBe(true);
    expect(alert).toHaveBeenCalledWith('Too big!');
  });

  it('words a cover letter refusal as a cover letter', () => {
    const { cvRejected, alert } = cvRejectedFrom(name);
    cvRejected(fileInput('cover.odt', 10), 'cover');
    expect(alert).toHaveBeenCalledWith('Please upload your cover letter as a PDF or Word document (max 10 MB).');
  });

  it('checks every resume and cover letter pick, sets the accept list, and the bundle carries the rule', () => {
    const src = source(name);
    expect(src).not.toMatch(/if \(size > maxUploadSize\)/);
    expect(src.match(/cvRejected\([^)]*'(cv|cover)'\)/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(src).toMatch(/\.attr\('accept', shmCv\.cvAccept\(cvRule\)\)/);
    expect(bundle(name)).toContain('wordprocessingml.document');
  });
});

describe('job-app-sq screening File questions', () => {
  it.each(['job-app-sq-linkout', 'job-app-sq-sr'])('%s: a CV question gets the accept list and is checked on pick and submit', (name) => {
    const src = source(name);
    expect(src).toContain('shmCv.isCvQuestion(q.question) ? `data-cv="1" accept="${shmCv.cvAccept(cvRule)}"`');
    expect(src).toContain("'[data-rel=screening-fields] input[type=file][data-cv]'");
    expect(src).toContain("field.is('[data-cv]') && shmCv.cvFileProblem(field.get(0).files[0], cvRule)");
    expect(src).toContain('if (cvRejected(element, file == "resume" ? \'cv\' : \'cover\')) {');
  });
});

describe('application-form', () => {
  const src = source('application-form');

  function allowed(config: Record<string, unknown> = {}) {
    // eslint-disable-next-line no-new-func
    return new Function('shmCv', 'data', `${/const cvRule = [^\n]+\n/.exec(src)![0]}${body(src, 'function isAllowedResumeFile(file) {')}; return isAllowedResumeFile;`)(
      shmCv, { config },
    ) as (f: { name: string; type?: string }) => boolean;
  }

  it('allows PDF and Word only, whatever the old allowedResumeTypes setting says', () => {
    const ok = allowed({ allowedResumeTypes: 'pdf,doc,docx,rtf,txt,odt' });
    expect(ok({ name: 'cv.pdf', type: 'application/pdf' })).toBe(true);
    expect(ok({ name: 'cv.DOCX' })).toBe(true);
    expect(ok({ name: 'Blank-Doc.odt' })).toBe(false);
    expect(ok({ name: 'cv.txt', type: 'text/plain' })).toBe(false);
    expect(ok({ name: 'cv.pdf', type: 'video/mp4' })).toBe(false);
  });

  it('a site can narrow the list', () => {
    expect(allowed({ allowedResumeTypes: 'pdf' })({ name: 'cv.docx' })).toBe(false);
  });

  it('sets the accept list, words refusals plainly, and checks the files again on submit', () => {
    expect(src).toContain("$(element).find('input#resume, input#cover').attr('accept', shmCv.cvAccept(cvRule));");
    expect(src).toContain("`${shmCv.cvMessage(isCover ? 'cover' : 'cv', cvRule)}.`");
    expect(src).toMatch(/if \(uploadBlocked\(\)\) \{\n\s*return;/);
    expect(bundle('application-form')).toContain('wordprocessingml.document');
  });
});

describe('upload-dialog (Candidate Profile documents and screening File questions)', () => {
  const DIALOG = `<div id="w"><section class="hidden"><div data-rel="dialog" data-dialog="file">
    <div class="tab-bar hidden"></div><select data-rel="candidate-file-type"></select>
    <label class="file-button"><input type="file" accept=".png"></label>
    <div data-rel="list-files"></div><div data-rel="candidate-file-collection"></div>
    <button data-rel="button-save" class="disabled"></button><button data-rel="button-cancel"></button>
    <div data-rel="modal-loading"></div></div></section></div>`;

  async function mount(config: Record<string, unknown> = {}) {
    document.body.innerHTML = DIALOG;
    const subs = new Map<string, (o?: unknown) => void>();
    const pub = vi.fn();
    const w = { sub: (m: string, f: (o?: unknown) => void) => subs.set(m, f), unsub: vi.fn(), pub, bag: vi.fn(), config: () => Promise.resolve({}), ex: vi.fn(), warn: vi.fn() };
    win.shazamme = {
      ready: () => Promise.resolve(),
      register: () => w,
      bag: () => undefined,
      user: () => Promise.resolve(null),
      site: () => Promise.resolve({ siteID: 'S1' }),
      submit: () => new Promise(() => {}),
      fetch: () => new Promise(() => {}),
      pub: vi.fn(),
      sub: vi.fn(),
    };
    win.__shazLoadScript = () => Promise.resolve();
    vi.spyOn(win.jQuery, 'getScript').mockImplementation(((_: string, ok: () => void) => { ok(); }) as never);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    delete win.ShazammeWidget;
    win.eval(bundle('upload-dialog'));
    win.ShazammeWidget['upload-dialog']({ element: document.getElementById('w')!, data: { config, inEditor: false, siteId: 's1', page: 'p' }, $: win.jQuery, shazamme: win.shazamme });
    await vi.waitFor(() => expect(subs.has('upload-dialog-file-show')).toBe(true));
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    const pick = (name: string, type = '', size = 1000) => {
      const file = new File(['x'], name, { type });
      Object.defineProperty(file, 'size', { value: size });
      Object.defineProperty(input, 'files', { configurable: true, value: [file] });
      win.jQuery(input).trigger('change');
    };
    const listed = () => document.querySelectorAll('[data-rel=list-files] .item-file').length;
    return { show: (o: unknown) => subs.get('upload-dialog-file-show')!(o), input, pick, listed, alert };
  }

  const TYPES = [
    { siteCandidateFileTypeID: 'T-CV', candidateFileType: 'Resume', isResume: true },
    { siteCandidateFileTypeID: 'T-CERT', candidateFileType: 'Certificates' },
  ];

  it('a CV type takes PDF and Word only and says why', async () => {
    const d = await mount();
    d.show({ types: TYPES, defaultType: 'T-CV' });
    expect(d.input.getAttribute('accept')).toBe(ACCEPT);
    d.pick('Blank-Doc.odt', 'application/vnd.oasis.opendocument.text');
    expect(d.listed()).toBe(0);
    expect(d.alert).toHaveBeenCalledWith(MESSAGE);
    d.pick('cv.pdf', 'application/pdf');
    expect(d.listed()).toBe(1);
  });

  it('a type set as the resume or cover letter type in the panel counts as a CV type', async () => {
    const d = await mount({ coverLetterFileType: 'T-CERT' });
    d.show({ types: TYPES, defaultType: 'T-CERT' });
    d.pick('cover.mp4', 'video/mp4');
    expect(d.alert).toHaveBeenCalledWith('Please upload your cover letter as a PDF or Word document (max 10 MB).');
  });

  it('other document types are unchanged, and get back the accept list the page had', async () => {
    const d = await mount();
    d.show({ types: TYPES, defaultType: 'T-CERT' });
    expect(d.input.getAttribute('accept')).toBe('.png');
    d.pick('licence.jpg', 'image/jpeg');
    expect(d.listed()).toBe(1);
    expect(d.alert).not.toHaveBeenCalled();
  });

  it('a screening plugin asking for a CV (allow: cv) gets the rule whatever the type', async () => {
    const d = await mount();
    d.show({ types: TYPES, defaultType: 'T-CERT', allow: 'cv', showFiles: true });
    expect(d.input.getAttribute('accept')).toBe(ACCEPT);
    d.pick('my-cv.mp4', 'video/mp4');
    expect(d.listed()).toBe(0);
  });

  it("a form's Resume field (CV default type, no type list) keeps the rule when the candidate switches type", async () => {
    const d = await mount({ resumeFileType: 'T-CV' });
    d.show({ defaultType: 'T-CV', showFiles: true });
    win.jQuery('[data-rel=candidate-file-type]').val('T-CERT').trigger('change');
    expect(d.input.getAttribute('accept')).toBe(ACCEPT);
    d.pick('my-cv.mp4', 'video/mp4');
    expect(d.listed()).toBe(0);
    expect(d.alert).toHaveBeenCalledWith(MESSAGE);
  });

  it("a form's Cover Letter field words the refusal as a cover letter", async () => {
    const d = await mount({ resumeFileType: 'T-CV', coverLetterFileType: 'T-COVER' });
    d.show({ defaultType: 'T-COVER', showFiles: true });
    d.pick('cover.odt');
    expect(d.alert).toHaveBeenCalledWith('Please upload your cover letter as a PDF or Word document (max 10 MB).');
  });

  it('checks the files again on save when the type was switched to a CV type', async () => {
    const d = await mount();
    d.show({ types: TYPES, defaultType: 'T-CERT' });
    d.pick('notes.odt');
    expect(d.listed()).toBe(1);
    win.jQuery('[data-rel=candidate-file-type]').val('T-CV').trigger('change');
    win.jQuery('[data-rel=button-save]').trigger('click');
    expect(d.alert).toHaveBeenCalledWith(MESSAGE);
    expect(document.querySelector<HTMLElement>('[data-rel=modal-loading]')!.style.display).not.toBe('block');
  });

  it('shows a file name as text, not HTML', async () => {
    const d = await mount();
    d.show({ types: TYPES, defaultType: 'T-CERT' });
    d.pick('<img src=x onerror=alert(1)>.pdf');
    expect(document.querySelector('[data-rel=list-files] img')).toBeNull();
  });
});

describe('site-config file dialog', () => {
  it('applies the CV rule only when the caller asks for a CV', () => {
    const src = source('site-config');
    expect(src).toContain("cvOnly = o?.allow === 'cv';");
    expect(src).toMatch(/if \(!cvOnly \|\| !shmCv\.cvFileProblem\(f, cvRule\)\) \{\n\s*return false;/);
    expect(bundle('site-config')).toContain('wordprocessingml.document');
  });
});
