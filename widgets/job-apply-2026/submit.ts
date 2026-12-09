// Talking to the Shazamme SDK: the job, the signed-in candidate, the duplicate check and the
// application itself. Same actions and payload shape as the Application Form widget
// (duda-widget/application-form.js), so StackSync and every ATS connector see nothing new.

import { cleanName, linkedInUrl, profileSummary, type FormState } from './form';
import type { CvFile } from './cv';
import type { Settings } from './settings';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Sdk {
  ready?(siteId: string, page?: unknown): Promise<unknown> | unknown;
  register?(name: string, data: unknown, singleton?: boolean): Bus | undefined;
  site(): Promise<{ siteID: string; isLive?: boolean; ApiUrl?: string }>;
  fetch(desc: Record<string, unknown>): Promise<any>;
  submit(payload: Record<string, unknown>): Promise<any>;
  user(refresh?: boolean): Promise<any>;
  uuid(): string;
  session(key: string, value?: unknown): any;
  store(key: string, value?: unknown): any;
  firebase(): { validateEmail(email: string): Promise<string[]>; create(email: string, password: string): Promise<{ uid: string }> };
  seek?(): Promise<{ getButton(): Promise<any>; getProfile(): Promise<any> }>;
  script?(src: string): Promise<unknown>;
  oauth?(provider: string): void;
  plugin?: { screeningQuestions?(w: Bus, opts: Record<string, unknown>): Promise<ScreeningPlugin> };
}

export interface Bus {
  pub(msg: string, payload?: unknown, x?: unknown): void;
  sub(msg: string, cb: (payload?: any) => void): void;
  bag?(key: string, value?: unknown): any;
}

export interface ScreeningPlugin {
  answers(): unknown;
  knockout(): boolean;
  validate(): boolean;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface JobInfo {
  jobID: string;
  title: string;
  location: string;
  workType: string;
  screeningTemplateID: string;
  applicationURL: string;
  advertiser: string;
}

const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

export function jobIdFrom(href: string, s: Settings, sdk: Pick<Sdk, 'store'> | null): string {
  const fromUrl = new URL(href).searchParams.get('jobID') ?? '';
  const id = fromUrl || (s.useSingleJob && s.jobId) || text(sdk?.store('jobID'));
  return /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : '';
}

export async function loadJob(sdk: Sdk, jobId: string): Promise<JobInfo | null> {
  const site = await sdk.site();
  const j = await sdk.fetch({ path: `/job-results/${site.siteID}/${jobId}`, isExternal: true, useCache: true });
  const d = j?.data;
  if (!d) return null;
  return {
    jobID: text(d.jobID) || jobId,
    title: text(d.jobName) || text(d.jobTitle) || text(d.title),
    location: [text(d.city) || text(d.location), text(d.state)].filter(Boolean).join(', '),
    workType: text(d.workType),
    screeningTemplateID: text(d.screeningTemplateID),
    applicationURL: text(d.applicationURL),
    advertiser: text(d.advertiserName) || text(d.companyName),
  };
}

export async function alreadyApplied(sdk: Sdk, candidateID: string, jobId: string): Promise<boolean> {
  const site = await sdk.site();
  if (!site.isLive) return false;
  const r = await sdk.submit({ action: 'Get Job Applications', candidateID });
  return Boolean(r?.status && r?.response?.items?.some((x: { jobID?: string }) => x.jobID === jobId));
}

const UTM = ['Source', 'Medium', 'Term', 'Campaign', 'Content'] as const;

export function referral(href: string, sdk: Pick<Sdk, 'session'>): Record<string, string | undefined> {
  const q = new URL(href).searchParams;
  return Object.fromEntries(UTM.map((k) => [`referral${k}`, q.get(`utm_${k.toLowerCase()}`) || sdk.session(`referral${k}`) || undefined]));
}

/** UTF-8 text as a base64 .txt file, the way the old form sent a typed resume. */
export function textFile(content: string): string {
  const bytes = new TextEncoder().encode(content);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

export interface Extras {
  subscribe: boolean;
  cv: CvFile | null;
}

/** The candidate fields this form owns. Only real Candidate columns are sent. */
export function candidateFields(state: FormState, s: Settings, extras: Extras, siteId: string): Record<string, unknown> {
  const f = state.fields;
  const c: Record<string, unknown> = {
    salutation: ' ',
    firstName: cleanName(f.firstName),
    surname: cleanName(f.lastName),
    eMail: f.email.trim().toLowerCase(),
    phone: (s.showPhone && f.phone.trim()) || undefined,
    isActive: true,
    isValidated: true,
    isSubscribed: s.showSubscription ? extras.subscribe : undefined,
    dudaSiteID: siteId,
  };
  if (extras.cv) {
    c.cVFileContent = extras.cv.base64;
    c.cVFileName = extras.cv.name;
  }
  if (s.showLocation) {
    if (f.city.trim()) c.city = f.city.trim();
    if (f.country.trim()) c.country = f.country.trim();
  }
  if (s.profileToSummary) {
    const li = s.showLinkedIn ? linkedInUrl(f.linkedIn) : '';
    const summary = [profileSummary(state), li && `LinkedIn: ${li}`].filter(Boolean).join('\n\n');
    if (summary) c.summary = summary;
    if (s.showSkills && state.skills.length) c.skillTags = state.skills.join(', ');
  }
  if (s.validatePhoneNumber && s.showPhone) {
    c.defaultPhoneCountry = s.defaultPhoneCountry;
    c.validatePhone = true;
  }
  return c;
}

export interface ApplicationInput {
  jobId: string;
  href: string;
  state: FormState;
  s: Settings;
  cv: CvFile | null;
  savedCv: { content: string; name: string } | null;
  coverFile: CvFile | null;
  screeningAnswers: unknown;
  screeningTemplateID: string;
}

export function application(sdk: Pick<Sdk, 'session'>, a: ApplicationInput): Record<string, unknown> {
  const out: Record<string, unknown> = {
    jobID: a.jobId,
    ...referral(a.href, sdk),
    screeningAnswers: a.screeningAnswers || undefined,
    JobScreeningTemplateID: a.screeningTemplateID || undefined,
    SEEKUserSessionToken: new URL(a.href).searchParams.get('seek-token') || sdk.session('seek-token') || undefined,
  };
  if (a.cv) {
    out.resumeFile = a.cv.base64;
    out.resumeFileName = a.cv.name;
  } else if (a.savedCv) {
    out.resumeFile = a.savedCv.content;
    out.resumeFileName = a.savedCv.name;
  }
  if (a.s.showCoverLetter) {
    if (a.coverFile) {
      out.coverLetterFile = a.coverFile.base64;
      out.coverLetterFileName = a.coverFile.name;
    } else if (a.state.fields.coverText.trim()) {
      const stem = `${a.state.fields.firstName} ${a.state.fields.lastName}`.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '');
      out.coverLetterFile = textFile(a.state.fields.coverText.trim());
      out.coverLetterFileName = `${stem || 'candidate'}-cover-letter.txt`;
    }
  }
  return out;
}

export type ApplyResult =
  | { ok: true }
  | { ok: false; reason: 'account-exists' | 'duplicate' | 'invalid-email' | 'failed'; message?: string };

const isCode = (err: unknown, code: string) => (err as { code?: string } | null)?.code === code;

/**
 * Applies. A signed-in candidate is updated then applied; a new one gets a Shazamme login
 * (unless the site applies anonymously) and is applied in one step, exactly as before.
 */
export async function apply(sdk: Sdk, user: { candidate?: Record<string, unknown> } | null, c: Record<string, unknown>, app: Record<string, unknown>, s: Settings, siteId: string): Promise<ApplyResult> {
  try {
    if (user?.candidate) {
      const candidateID = text(user.candidate.candidateID);
      if (candidateID && (await alreadyApplied(sdk, candidateID, text(app.jobID)))) return { ok: false, reason: 'duplicate' };
      // Only what the form actually changed. An empty or hidden field never wipes a saved value,
      // the salutation is not on this form, and an unticked alerts box never unsubscribes anyone.
      const edit = Object.fromEntries(Object.entries(c).filter(([k, v]) => v !== undefined
        && !['dudaSiteID', 'defaultPhoneCountry', 'validatePhone', 'eMail', 'salutation'].includes(k)
        && !(k === 'isSubscribed' && v !== true)));
      const merged: Record<string, unknown> = { ...user.candidate, ...edit };
      if (!edit.cVFileContent) {
        merged.cVFileContent = user.candidate.cVFileContent;
        merged.cVFileName = user.candidate.cVFileName;
      }
      const r = await sdk.submit({ action: 'Edit Candidate Info', ...merged });
      if (!r?.status) return { ok: false, reason: 'failed' };
      const fresh = await sdk.user(true);
      const done = await sdk.submit({ action: 'Apply Job', dudaSiteID: siteId, application: app, candidate: fresh?.candidate ?? merged });
      return done?.status === false ? { ok: false, reason: 'failed', message: text(done?.message) } : { ok: true };
    }

    const email = text(c.eMail);
    let candidate: Record<string, unknown> = { ...c, isSubscribed: c.isSubscribed === true, candidateID: sdk.uuid(), password: sdk.uuid() };
    const methods = await sdk.firebase().validateEmail(email).catch((err: unknown) => {
      if (isCode(err, 'auth/invalid-email')) throw err;
      // Not a verdict on the address (rate limit, network): the create step decides.
      return [] as string[];
    });
    if (!s.useAnonymous) {
      if (methods?.length > 0) return { ok: false, reason: 'account-exists' };
      const fb = await sdk.firebase().create(email, text(candidate.password));
      candidate = { ...candidate, firebaseUserID: fb.uid };
    } else {
      candidate = { ...candidate, isValidated: false };
    }
    const done = await sdk.submit({ action: 'Apply Job', dudaSiteID: siteId, application: app, candidate });
    return done?.status === false ? { ok: false, reason: 'failed', message: text(done?.message) } : { ok: true };
  } catch (err) {
    if (isCode(err, 'auth/invalid-email')) return { ok: false, reason: 'invalid-email' };
    if (isCode(err, 'auth/email-already-in-use')) return { ok: false, reason: 'account-exists' };
    console.error('[job-apply-2026] apply failed', err);
    return { ok: false, reason: 'failed' };
  }
}

/** Clears the SDK keys the old form cleared after applying. */
export function clearApplyKeys(sdk: Pick<Sdk, 'store' | 'session'>): void {
  for (const k of ['seekAuthorizationCode', 'authProvider', 'currentJobViewed', 'linkedIncode', 'jobID']) sdk.store(k, null);
  sdk.session('seek-token', null);
}
