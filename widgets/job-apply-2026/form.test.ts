import { describe, expect, it } from 'vitest';
import { emptyState, hasContent, linkedInUrl, mergeParsed, profileSummary, stateFromStored } from './form';
import { checkFile, safeFileName } from './cv';
import { extensionList, localPath, readSettings, CONTENT_KEYS } from './settings';
import { application, candidateFields, jobIdFrom, referral, textFile } from './submit';
import { isV2, v2Drafts } from './v2-draft';
import { sitePath } from './index';

const parsed = {
  firstName: 'Jane', lastName: 'Citizen', email: 'jane@example.com', phone: '+61 400 000 000', city: 'Sydney', country: 'Australia',
  linkedIn: 'https://www.linkedin.com/in/jane', headline: 'Payroll Officer', summary: 'Ten years in payroll.',
  skills: ['Payroll', 'Xero'],
  experience: [{ title: 'Payroll Officer', company: 'Example Health', location: 'Sydney', startDate: '2019-03', endDate: '', current: true, description: 'Ran payroll.' }],
  education: [{ qualification: 'Bachelor of Commerce', institution: 'UNSW', fieldOfStudy: 'Accounting', startDate: '2010', endDate: '2013' }],
};

function recorder() {
  const calls: Record<string, unknown>[] = [];
  const fn = async (p: Record<string, unknown>) => { calls.push(p); return { status: true }; };
  return Object.assign(fn, { calls });
}

describe('filling the form from a CV', () => {
  it('fills empty fields and lists, and says what it filled', () => {
    const { state, filled } = mergeParsed(emptyState(), parsed);
    expect(state.fields.firstName).toBe('Jane');
    expect(state.experience).toHaveLength(1);
    expect(filled).toEqual(expect.arrayContaining(['firstName', 'email', 'experience', 'education', 'skills']));
  });
  it('never overwrites what the candidate typed', () => {
    const typed = { ...emptyState(), fields: { ...emptyState().fields, firstName: 'Janey', email: 'me@mine.com' }, skills: ['Typed'] };
    const { state, filled } = mergeParsed(typed, parsed);
    expect(state.fields.firstName).toBe('Janey');
    expect(state.fields.email).toBe('me@mine.com');
    expect(state.skills).toEqual(['Typed']);
    expect(filled).not.toContain('firstName');
  });
  it('drops malformed stored drafts instead of trusting them', () => {
    const s = stateFromStored({ fields: { firstName: 42, email: 'a@b.co' }, experience: [null, { title: 'x'.repeat(500), current: 'yes' }], skills: 'nope' });
    expect(s.fields.firstName).toBe('');
    expect(s.fields.email).toBe('a@b.co');
    expect(s.experience[1].title).toHaveLength(120);
    expect(s.experience[1].current).toBe(false);
    expect(s.skills).toEqual([]);
    expect(hasContent(emptyState())).toBe(false);
  });
  it('writes a readable profile for the ATS summary', () => {
    const { state } = mergeParsed(emptyState(), parsed);
    expect(profileSummary(state)).toBe('Payroll Officer\n\nTen years in payroll.\n\nWork history:\n- Payroll Officer, Example Health (2019-03 to present)\n\nEducation:\n- Bachelor of Commerce, Accounting, UNSW (2010 to 2013)');
  });
  it('only keeps real LinkedIn links', () => {
    expect(linkedInUrl('linkedin.com/in/jane')).toBe('https://linkedin.com/in/jane');
    expect(linkedInUrl('http://au.linkedin.com/in/jane')).toBe('https://au.linkedin.com/in/jane');
    expect(linkedInUrl('evil.com/linkedin.com/')).toBe('');
  });
});

describe('settings', () => {
  it('works with nothing filled in', () => {
    const s = readSettings(undefined);
    expect(s.thankYouPage).toBe('/thank-you');
    expect(s.readCv).toBe(true);
    expect(s.allowedResumeTypes).toEqual(['pdf', 'doc', 'docx']);
    expect(s.maxUploadSize).toBe(10);
    expect(s.trackIncomplete).toBe(true);
  });
  it('coerces Duda strings and refuses unsafe values', () => {
    const s = readSettings({ readCv: 'false', maxUploadSize: '99', thankYouPage: 'javascript:alert(1)', privacyPolicyLink: 'https://x.com/privacy', apiBase: 'http://evil', defaultPhoneCountry: 'nz' });
    expect(s.readCv).toBe(false);
    expect(s.maxUploadSize).toBe(10);
    expect(s.thankYouPage).toBe('/thank-you');
    expect(s.privacyPolicyLink).toBe('https://x.com/privacy');
    expect(s.apiBase).toBe('https://shazamme-widgets-api.vercel.app');
    expect(s.defaultPhoneCountry).toBe('NZ');
    expect(localPath('thanks', '/x')).toBe('/thanks');
    expect(extensionList('.PDF, docx;bad!!')).toEqual(['pdf', 'docx']);
    expect(readSettings({ allowedResumeTypes: 'pdf,doc,docx,rtf,txt,odt' }).allowedResumeTypes).toEqual(['pdf', 'doc', 'docx']);
    expect(readSettings({ allowedResumeTypes: 'odt' }).allowedResumeTypes).toEqual(['pdf', 'doc', 'docx']);
    expect(readSettings({ maxUploadSize: '5' }).maxUploadSize).toBe(5);
  });
  it('lists every key once', () => {
    expect(new Set(CONTENT_KEYS).size).toBe(CONTENT_KEYS.length);
  });
});

describe('files', () => {
  it('checks type and size like the old form', () => {
    expect(checkFile({ name: 'cv.PDF', size: 10 }, ['pdf'], 10)).toBeNull();
    expect(checkFile({ name: 'cv.exe', size: 10 }, ['pdf'], 10)).toBe('type');
    expect(checkFile({ name: 'cv.pdf', size: 11 * 1024 * 1024 }, ['pdf'], 10)).toBe('size');
    expect(checkFile({ name: 'cv.pdf', size: 1, type: 'video/mp4' }, ['pdf'], 10)).toBe('type');
    expect(checkFile({ name: 'Blank-Doc.odt', size: 1 }, ['pdf', 'doc', 'docx', 'odt'], 10)).toBe('type');
    expect(checkFile({ name: 'cv.pdf', size: 11 * 1024 * 1024 }, ['pdf'], 25)).toBe('size');
    expect(safeFileName('My CV (final)!.docx')).toBe('My-CV-final-.docx');
  });
});

describe('payload', () => {
  const s = readSettings({});
  const { state } = mergeParsed(emptyState(), parsed);
  const sdk = { session: (k: string) => (k === 'referralSource' ? 'session-src' : undefined), store: () => null };

  it('candidate carries the profile only in real Candidate columns', () => {
    const c = candidateFields(state, s, { subscribe: true, cv: { name: 'cv.pdf', base64: 'QUJD', size: 3 } }, 'abcd1234');
    expect(c).toMatchObject({ firstName: 'Jane', surname: 'Citizen', eMail: 'jane@example.com', city: 'Sydney', country: 'Australia', skillTags: 'Payroll, Xero', cVFileContent: 'QUJD', isSubscribed: true, validatePhone: true, defaultPhoneCountry: 'AU' });
    expect(String(c.summary)).toContain('LinkedIn: https://www.linkedin.com/in/jane');
    const off = candidateFields(state, readSettings({ profileToSummary: 'false', showLocation: 'false' }), { subscribe: false, cv: null }, 'abcd1234');
    expect(off.summary).toBeUndefined();
    expect(off.city).toBeUndefined();
  });

  it('application keeps UTM, the CV and a typed cover letter as a .txt file', () => {
    const typed = { ...state, fields: { ...state.fields, coverText: 'Héllo' } };
    const a = application(sdk, { jobId: 'J1', href: 'https://x.com/apply?jobID=J1&utm_medium=email', state: typed, s, cv: { name: 'cv.pdf', base64: 'QUJD', size: 3 }, savedCv: null, coverFile: null, screeningAnswers: [{ a: 1 }], screeningTemplateID: 'T1' });
    expect(a).toMatchObject({ jobID: 'J1', referralSource: 'session-src', referralMedium: 'email', resumeFile: 'QUJD', JobScreeningTemplateID: 'T1', coverLetterFileName: 'Jane-Citizen-cover-letter.txt' });
    expect(Buffer.from(String(a.coverLetterFile), 'base64').toString('utf8')).toBe('Héllo');
    expect(textFile('a')).toBe('YQ==');
    expect(referral('https://x.com/?utm_source=a', sdk).referralSource).toBe('a');
  });

  it('job id comes from the link, then the fixed job, then the SDK store', () => {
    expect(jobIdFrom('https://x.com/a?jobID=J9', s, sdk)).toBe('J9');
    expect(jobIdFrom('https://x.com/a', readSettings({ useSingleJob: 'true', jobID: 'FIX' }), sdk)).toBe('FIX');
    expect(jobIdFrom('https://x.com/a?jobID=<x>', s, sdk)).toBe('');
  });
});

describe('links', () => {
  it('keeps the Duda preview prefix and flags', () => {
    expect(sitePath('/thank-you', 'abcd1234', { pathname: '/site/abcd1234/job-application', search: '?preview=true&dm_device=desktop&jobID=1' })).toBe('/site/abcd1234/thank-you?preview=true&dm_device=desktop');
    expect(sitePath('/thank-you', 'abcd1234', { pathname: '/job-application', search: '' })).toBe('/thank-you');
  });
});

describe('v2 incomplete applications', () => {
  it('only on SDK 2.x', () => {
    expect(isV2({ _v: '2.1.0' })).toBe(true);
    expect(isV2({ _v: '1.0.3' })).toBe(false);
    expect(isV2(undefined)).toBe(false);
  });
  it('saves once there is an email, sends a file once, and marks a removed file', async () => {
    const store = new Map<string, unknown>();
    const submit = recorder();
    const sdk = { uuid: () => 'draft-1', store: (k: string, v?: unknown) => (v === undefined ? store.get(k) : store.set(k, v)), submit };
    let form: { candidate: Record<string, unknown>; application: Record<string, unknown>; files: { resume: { name: string; content: string } | null } } = { candidate: { eMail: '' }, application: {}, files: { resume: { name: 'cv.pdf', content: 'QUJD' } } };
    const d = v2Drafts(sdk, 'abcd1234', 'J1', () => form, 0);
    d.schedule(); await d.flush();
    expect(submit.calls).toHaveLength(0);
    form = { ...form, candidate: { eMail: 'jane@example.com' } };
    d.schedule(); await d.flush();
    d.schedule(); await d.flush();
    form = { ...form, files: { resume: null } };
    d.schedule(); await d.flush();
    expect(submit.calls.map((c) => c.application)).toEqual([
      { jobID: 'J1', resumeFile: 'QUJD', resumeFileName: 'cv.pdf' },
      { jobID: 'J1' },
      { jobID: 'J1', resumeRemoved: true },
    ]);
    expect(submit.calls[0]).toMatchObject({ action: 'Save Draft Application', dudaSiteID: 'abcd1234', draftID: 'draft-1' });
    form = { ...form, candidate: { eMail: 'jane@example.com', firstName: 'Last edit' } };
    d.schedule();
    await d.close();
    expect(submit.calls.at(-1)?.candidate).toMatchObject({ firstName: 'Last edit' });
    expect(store.get('applicationDraft:J1')).toBe('draft-1');
    d.forget();
    expect(d.id()).toBeNull();
    d.reopen();
    form = { ...form, files: { resume: { name: 'cv.pdf', content: 'QUJD' } } };
    await d.flush();
    expect(submit.calls.at(-1)?.application).toMatchObject({ resumeFile: 'QUJD' });
  });
});
