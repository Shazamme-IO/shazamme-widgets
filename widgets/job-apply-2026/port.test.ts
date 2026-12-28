// @vitest-environment jsdom
// Runs the BUILT bundle (dist/job-apply-2026) in jsdom against a fake SDK and a fake
// shazamme-widgets-api, the way Duda's loader stub does.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT_KEYS } from './settings';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'job-apply-2026', VERSION, 'widget.min.js'), 'utf8');
const SHELL = readFileSync(join(here, 'content.hbs'), 'utf8');
const read = (f: string) => readFileSync(join(here, f), 'utf8');
const PROMPTS = ['1-setup', '2-fields', '3-consent', '4-incomplete', '5-wording'].map((p) => read(`duda-ai-prompt-${p}.md`)).join('\n');
const CSS = read('duda-css.reference.css') + read('duda-css.desktop.reference.css') + read('duda-css.mobile.reference.css');

type Win = Record<string, any>;
const win = window as unknown as Win;
win.eval(BUNDLE.replace('"use strict";', ''));

const SITE = 'abcd1234';
const JOB = { data: { jobID: 'J1', jobName: 'Payroll <Officer>', city: 'Sydney', state: 'NSW', workType: 'Full time', screeningTemplateID: '', applicationURL: '' } };
const PARSED = {
  firstName: 'Jane', lastName: 'Citizen', email: 'jane@example.com', phone: '+61 400 000 000', city: 'Sydney', country: 'Australia', countryCode: 'AU',
  headline: 'Payroll Officer', summary: '', linkedIn: '', website: '', skills: ['Payroll', '<b>Xero</b>'],
  experience: [{ title: 'Payroll Officer', company: '<img src=x onerror=alert(1)>', location: '', startDate: '2019', endDate: '', current: true, description: '' }],
  education: [],
};

function fakeSdk(over: Record<string, unknown> = {}) {
  const submit = vi.fn(async (p: Record<string, any>): Promise<any> => {
    if (p.action === 'Get Job Applications') return { status: true, response: { items: [] } };
    return { status: true };
  });
  const store = new Map<string, unknown>();
  return {
    ready: vi.fn(async () => undefined),
    register: vi.fn(() => ({ pub: vi.fn(), sub: vi.fn() })),
    site: vi.fn(async () => ({ siteID: 'S1', isLive: true })),
    fetch: vi.fn(async () => JOB),
    submit,
    user: vi.fn(async () => null),
    uuid: vi.fn(() => `uuid-${Math.random().toString(36).slice(2, 8)}`),
    session: vi.fn(() => undefined),
    store: vi.fn((k: string, v?: unknown) => (v === undefined ? store.get(k) : store.set(k, v))),
    firebase: () => ({ validateEmail: vi.fn(async () => []), create: vi.fn(async () => ({ uid: 'fb-1' })) }),
    script: vi.fn(async () => undefined),
    ...over,
  };
}

let api: ReturnType<typeof vi.fn>;
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function mount(config: Record<string, unknown> = {}, opts: { inEditor?: boolean; sdk?: unknown; url?: string } = {}) {
  window.history.replaceState(null, '', opts.url ?? '/job-application?jobID=J1&utm_source=linkedin');
  const element = document.createElement('div');
  element.innerHTML = SHELL;
  document.body.appendChild(element);
  const sdk = opts.sdk === undefined ? fakeSdk() : opts.sdk;
  await win.ShazammeWidget['job-apply-2026']({ element, data: { config, inEditor: Boolean(opts.inEditor), siteId: SITE }, $: undefined, shazamme: sdk });
  await tick();
  return { element, sdk: sdk as ReturnType<typeof fakeSdk> };
}

const $ = <T extends Element = HTMLElement>(el: HTMLElement, sel: string) => el.querySelector<T>(sel)!;
function type(el: HTMLElement, name: string, value: string) {
  const input = $<HTMLInputElement>(el, `[data-field=${name}]`);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
async function chooseCv(el: HTMLElement, name = 'cv2.docx', body = 'hello') {
  const input = $<HTMLInputElement>(el, '[data-rel=cv-input]');
  Object.defineProperty(input, 'files', { configurable: true, value: [new File([body], name, { type: 'application/octet-stream' })] });
  input.dispatchEvent(new Event('change', { bubbles: true }));
  for (let i = 0; i < 20; i++) await tick(5);
}
async function submit(el: HTMLElement) {
  $(el, 'form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  for (let i = 0; i < 20; i++) await tick(5);
}
const actions = (sdk: ReturnType<typeof fakeSdk>) => sdk.submit.mock.calls.map((c) => c[0].action);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/api/cv-parse')) return new Response(JSON.stringify({ fields: PARSED }), { status: 200 });
    if (url.includes('/api/apply-draft')) {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      return new Response(JSON.stringify(body.action === 'save' ? { id: 'a'.repeat(32) } : { ok: true }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  });
  vi.stubGlobal('fetch', api);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('loading', () => {
  it('shows a working preview in the editor without calling anything', async () => {
    const { element, sdk } = await mount({}, { inEditor: true, sdk: null });
    expect($(element, '.shm-ja26-heading').textContent).toBe('Apply for Senior Payroll Officer');
    expect($(element, '[data-rel=message]').textContent).toContain('only sent from the live site');
    expect(sdk).toBeNull();
    expect(api).not.toHaveBeenCalled();
  });

  it('loads the job and escapes its title', async () => {
    const { element, sdk } = await mount();
    expect(sdk.fetch).toHaveBeenCalledWith({ path: '/job-results/S1/J1', isExternal: true, useCache: true });
    expect($(element, '.shm-ja26-heading').innerHTML).toBe('Apply for Payroll &lt;Officer&gt;');
    expect($(element, '.shm-ja26-jobline').textContent).toContain('Sydney, NSW');
    expect(sdk.register).toHaveBeenCalledWith('job-apply-2026', expect.anything(), true);
  });

  it('says so when there is no job or it has gone', async () => {
    const none = await mount({}, { url: '/job-application' });
    expect(none.element.textContent).toContain('No job is selected');
    const gone = await mount({}, { sdk: fakeSdk({ fetch: vi.fn(async () => ({})) }) });
    expect(gone.element.textContent).toContain('no longer available');
  });

  it("claims the full row in Duda's flex layout, so it never collapses to a sliver", async () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'widget-wrapper';
    wrapper.style.flex = '0 1 auto';
    document.body.appendChild(wrapper);
    const element = document.createElement('div');
    element.innerHTML = SHELL;
    wrapper.appendChild(element);
    await win.ShazammeWidget['job-apply-2026']({ element, data: { config: {}, inEditor: true, siteId: SITE }, $: undefined, shazamme: null });
    for (const el of [element, wrapper]) {
      expect(el.style.getPropertyValue('width')).toBe('100%');
      expect(el.style.getPropertyPriority('width')).toBe('important');
      expect(el.style.getPropertyValue('flex')).toBe('1 1 100%');
    }
  });

  it('offers Google and LinkedIn sign-in through the Login Dialog, and hides them once signed in', async () => {
    const pub = vi.fn();
    const sdk = fakeSdk({ register: vi.fn(() => ({ pub, sub: vi.fn() })) });
    const { element } = await mount({}, { sdk });
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('[data-action=provider]')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Google', 'LinkedIn']);
    buttons[0].click();
    expect(pub).toHaveBeenCalledWith('login-dialog-show', { provider: 'googleProvider', useSoftReg: true });
    const signedIn = await mount({ showFacebookSignIn: 'true' }, { sdk: fakeSdk({ user: vi.fn(async () => ({ candidate: { candidateID: 'C1', firstName: 'Jane', eMail: 'j@x.com' } })) }) });
    expect(signedIn.element.querySelectorAll('[data-action=provider]')).toHaveLength(3);
    expect(signedIn.element.querySelector<HTMLElement>('[data-rel=social]')!.hidden).toBe(true);
  });

  it('honours the Content Editor switches', async () => {
    const { element } = await mount({ showExperience: 'false', showEducation: false, showSkills: 'false', showCoverLetter: 'false', showPhone: 'false', showConfirmEmail: 'true' });
    expect(element.querySelector('[data-section=experience]')).toBeNull();
    expect(element.querySelector('[data-section=cover]')).toBeNull();
    expect(element.querySelector('[data-field=phone]')).toBeNull();
    expect(element.querySelector('[data-field=confirmEmail]')).not.toBeNull();
  });
});

describe('CV', () => {
  it('reads the CV and fills the form, escaping what came out of it', async () => {
    const { element } = await mount();
    type(element, 'firstName', 'Janey');
    await chooseCv(element);
    const call = api.mock.calls.find((c) => String(c[0]).endsWith('/api/cv-parse'))!;
    expect(JSON.parse(String(call[1].body))).toMatchObject({ siteId: SITE, fileName: 'cv2.docx', contentBase64: btoa('hello') });
    expect($<HTMLInputElement>(element, '[data-field=firstName]').value).toBe('Janey');
    expect($<HTMLInputElement>(element, '[data-field=lastName]').value).toBe('Citizen');
    expect($<HTMLInputElement>(element, '[data-field=email]').value).toBe('jane@example.com');
    expect(element.querySelectorAll('[data-rel=experience] .shm-ja26-item')).toHaveLength(1);
    expect(element.querySelector('[data-rel=experience] img')).toBeNull();
    expect(element.querySelector('[data-rel=skills] b')).toBeNull();
    expect($(element, '[data-rel=cv-status]').textContent).toContain('from cv2.docx');
    expect($(element, '.shm-ja26-attached-name').textContent).toBe('cv2.docx');
  });

  it('keeps the file attached when reading fails, and does not read when switched off', async () => {
    api.mockImplementationOnce(async () => new Response(JSON.stringify({ error: 'busy' }), { status: 503 }));
    const { element } = await mount();
    await chooseCv(element);
    expect($(element, '[data-rel=cv-status]').textContent).toContain("couldn't read it");
    expect($(element, '.shm-ja26-attached-name').textContent).toBe('cv2.docx');

    api.mockClear();
    const off = await mount({ readCv: 'false' });
    await chooseCv(off.element);
    expect(api.mock.calls.some((c) => String(c[0]).includes('cv-parse'))).toBe(false);
  });

  it('refuses a file of the wrong type', async () => {
    const { element } = await mount();
    await chooseCv(element, 'virus.exe');
    expect($(element, '[data-rel=cv-status]').textContent).toContain("can't be used");
    expect(element.querySelector('.shm-ja26-attached-name')).toBeNull();
  });

  it('only offers PDF and Word files, and refuses a video or an .odt with the plain message', async () => {
    const { element } = await mount({ allowedResumeTypes: 'pdf,doc,docx,rtf,txt,odt', maxUploadSize: '25' });
    expect($<HTMLInputElement>(element, '[data-rel=cv-input]').accept).toBe('.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect($<HTMLInputElement>(element, '[data-rel=cover-input]').accept).toContain('.docx');
    for (const name of ['my-cv.mp4', 'Blank-Doc.odt']) {
      await chooseCv(element, name);
      expect($(element, '[data-rel=cv-status]').textContent).toContain('Please upload your CV as a PDF or Word document (max 10 MB)');
      expect(element.querySelector('.shm-ja26-attached-name')).toBeNull();
    }
    expect(api.mock.calls.some((c) => String(c[0]).includes('cv-parse'))).toBe(false);
  });

  it('refuses a cover letter of the wrong type', async () => {
    const { element } = await mount();
    const input = $<HTMLInputElement>(element, '[data-rel=cover-input]');
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['x'], 'cover.odt', { type: 'application/vnd.oasis.opendocument.text' })] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 10; i++) await tick(5);
    expect($(element, '[data-rel=cover-name]').textContent).toContain('Please upload your cover letter as a PDF or Word document (max 10 MB)');
  });
});

describe('applying', () => {
  it('stops with clear messages when details are missing', async () => {
    const { element, sdk } = await mount();
    await submit(element);
    expect($(element, '#shm-ja26-firstName-error').textContent).toContain('first name');
    expect($(element, '[data-rel=resume-error]').textContent).toContain('resume');
    expect(sdk.submit).not.toHaveBeenCalled();
  });

  it('a new candidate gets a login and is applied with the CV, profile and UTM', async () => {
    const fb = { validateEmail: vi.fn(async () => []), create: vi.fn(async () => ({ uid: 'fb-9' })) };
    const sdk = fakeSdk({ firebase: () => fb });
    const { element } = await mount({}, { sdk });
    await chooseCv(element);
    await submit(element);
    expect(fb.create).toHaveBeenCalledWith('jane@example.com', expect.any(String));
    const apply = sdk.submit.mock.calls.find((c) => c[0].action === 'Apply Job')![0];
    expect(apply.dudaSiteID).toBe(SITE);
    expect(apply.candidate).toMatchObject({ firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', firebaseUserID: 'fb-9', cVFileName: 'cv2.docx', city: 'Sydney' });
    expect(String(apply.candidate.summary)).toContain('Work history:');
    expect(apply.application).toMatchObject({ jobID: 'J1', referralSource: 'linkedin', resumeFileName: 'cv2.docx' });
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toBeNull();
  });

  it('asks an existing account to sign in, keeping the answers', async () => {
    const pub = vi.fn();
    const sdk = fakeSdk({ _v: '2.0.0', firebase: () => ({ validateEmail: vi.fn(async () => ['password']), create: vi.fn() }), register: vi.fn(() => ({ pub, sub: vi.fn() })) });
    const { element } = await mount({}, { sdk });
    await chooseCv(element);
    await submit(element);
    expect(actions(sdk)).not.toContain('Apply Job');
    expect($(element, '[data-rel=message]').textContent).toContain('already have an account');
    ($(element, '[data-rel=message] [data-action=sign-in]') as HTMLButtonElement).click();
    expect(pub).toHaveBeenCalledWith('login-dialog-show');
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toContain('Citizen');
  });

  it('a signed-in candidate is updated, then applied with their saved CV', async () => {
    const candidate = { candidateID: 'C1', firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', phone: '0400000000', cVFileContent: 'U0FWRUQ=', cVFileName: 'saved.pdf' };
    const sdk = fakeSdk({ user: vi.fn(async () => ({ candidate })) });
    const { element } = await mount({}, { sdk });
    expect($(element, '[data-rel=greeting]').textContent).toBe('Welcome back Jane!');
    expect($<HTMLInputElement>(element, '[data-field=email]').readOnly).toBe(true);
    expect($<HTMLInputElement>(element, '[data-rel=use-saved]').checked).toBe(true);
    await submit(element);
    expect(actions(sdk)).toEqual(['Get Job Applications', 'Edit Candidate Info', 'Apply Job']);
    const apply = sdk.submit.mock.calls.find((c) => c[0].action === 'Apply Job')![0];
    expect(apply.application).toMatchObject({ resumeFile: 'U0FWRUQ=', resumeFileName: 'saved.pdf' });
  });

  it('will not send a saved profile CV in a format the ATS refuses, and asks for a new one', async () => {
    const candidate = { candidateID: 'C1', firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', phone: '0400000000', cVFileContent: 'U0FWRUQ=', cVFileName: 'Blank-Doc.odt' };
    const sdk = fakeSdk({ user: vi.fn(async () => ({ candidate })) });
    const { element } = await mount({}, { sdk });
    await submit(element);
    expect(actions(sdk)).not.toContain('Apply Job');
    expect($(element, '[data-rel=resume-error]').textContent).toContain('Blank-Doc.odt');
    expect($(element, '[data-rel=resume-error]').textContent).toContain('PDF or Word document');
  });

  it('tells a candidate who already applied, without applying again', async () => {
    const sdk = fakeSdk({ user: vi.fn(async () => ({ candidate: { candidateID: 'C1', firstName: 'Jane', surname: 'C', eMail: 'jane@example.com', phone: '1', cVFileContent: 'QQ==' } })) });
    sdk.submit.mockImplementation(async (p: Record<string, unknown>) => (p.action === 'Get Job Applications' ? { status: true, response: { items: [{ jobID: 'J1' }] } } : { status: true }));
    const { element } = await mount({}, { sdk });
    await submit(element);
    expect(actions(sdk)).toEqual(['Get Job Applications']);
    expect($(element, '[data-rel=message]').textContent).toContain('already applied');
  });
});

describe('incomplete applications (v2 only)', () => {
  const v2 = () => fakeSdk({ _v: '2.0.0' });

  it('brings back saved answers and the CV on a v2 site, and can start again', async () => {
    const first = await mount({}, { sdk: v2() });
    await chooseCv(first.element);
    await tick(700);
    const again = await mount({}, { sdk: v2() });
    expect($<HTMLInputElement>(again.element, '[data-field=lastName]').value).toBe('Citizen');
    expect(again.element.querySelector('.shm-ja26-attached-name')).toBeNull();
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).not.toContain(btoa('hello'));
    expect($(again.element, '[data-rel=banner]').textContent).toContain('Add your CV again');
    ($(again.element, '[data-action=start-again]') as HTMLButtonElement).click();
    expect($<HTMLInputElement>(again.element, '[data-field=lastName]').value).toBe('');
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toBeNull();
  });

  it('keeps an incomplete application for the admin and completes it on apply', async () => {
    const sdk = v2();
    const { element } = await mount({}, { sdk });
    await chooseCv(element);
    await tick(1600);
    const draft = sdk.submit.mock.calls.find((c) => c[0].action === 'Save Draft Application')![0];
    expect(draft).toMatchObject({ dudaSiteID: SITE, application: { jobID: 'J1', resumeFileName: 'cv2.docx', referralSource: 'linkedin' }, candidate: { eMail: 'jane@example.com' } });
    await submit(element);
    const apply = sdk.submit.mock.calls.find((c) => c[0].action === 'Apply Job')![0];
    expect(apply.application.draftID).toBe(draft.draftID);
    document.dispatchEvent(new Event('visibilitychange'));
    await tick(700);
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toBeNull();
    expect(sdk.submit.mock.calls.filter((c) => c[0].action === 'Save Draft Application')).toHaveLength(1);
  });

  it('does nothing of this on 1.x sites, not even in the browser', async () => {
    const { element, sdk } = await mount();
    await chooseCv(element);
    await tick(1600);
    expect(actions(sdk)).not.toContain('Save Draft Application');
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toBeNull();
  });

  it('only on v2 when switched off', async () => {
    const sdk = v2();
    const { element } = await mount({ trackIncomplete: 'false', saveProgress: 'false' }, { sdk });
    await chooseCv(element);
    await tick(1600);
    expect(actions(sdk)).not.toContain('Save Draft Application');
    expect(localStorage.getItem(`shm-ja26-draft:${SITE}:J1`)).toBeNull();
  });
});

describe('signed-in profile', () => {
  it("never wipes a saved phone number when the form's phone is hidden", async () => {
    const candidate = { candidateID: 'C1', firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', phone: '0400000000', mobile: '0411111111', cVFileContent: 'QQ==', cVFileName: 'a.pdf' };
    const sdk = fakeSdk({ user: vi.fn(async () => ({ candidate })) });
    const { element } = await mount({ showPhone: 'false' }, { sdk });
    await submit(element);
    const edit = sdk.submit.mock.calls.find((c) => c[0].action === 'Edit Candidate Info')![0];
    expect(edit).toMatchObject({ phone: '0400000000', mobile: '0411111111' });
  });

  it('keeps the saved salutation and never unsubscribes from job alerts', async () => {
    const candidate = { candidateID: 'C1', salutation: 'Dr', firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', phone: '1', isSubscribed: true, cVFileContent: 'QQ==' };
    const sdk = fakeSdk({ user: vi.fn(async () => ({ candidate })) });
    const { element } = await mount({}, { sdk });
    await submit(element);
    const edit = sdk.submit.mock.calls.find((c) => c[0].action === 'Edit Candidate Info')![0];
    expect(edit).toMatchObject({ salutation: 'Dr', isSubscribed: true });
  });
});

describe('package', () => {
  it('the Duda AI prompts list exactly the keys the widget reads', () => {
    const keys = [...PROMPTS.matchAll(/key: (\w+)/g)].map((m) => m[1]).sort();
    expect(keys).toEqual([...CONTENT_KEYS].sort());
  });
  it('every Design Editor selector is styled in the CSS', () => {
    const selectors = [...read('duda-ai-prompt-6-design.md').matchAll(/selector: ([^|]+) \|/g)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
    for (const s of selectors) expect(CSS, s).toContain(s);
  });
  it('the HTML tab never says config.', () => {
    expect(SHELL).not.toContain('config.');
  });
});
