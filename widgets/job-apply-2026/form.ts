// The application as data: plain fields, work history, education and skills. Pure functions
// only, so filling from a CV, restoring a saved draft and building the submit payload are
// all testable without a DOM.

export interface Job {
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Study {
  qualification: string;
  institution: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
}

export const FIELD_NAMES = ['firstName', 'lastName', 'email', 'confirmEmail', 'phone', 'country', 'city', 'linkedIn', 'coverText'] as const;
export type FieldName = (typeof FIELD_NAMES)[number];
export type Fields = Record<FieldName, string>;

export interface FormState {
  fields: Fields;
  headline: string;
  summary: string;
  skills: string[];
  experience: Job[];
  education: Study[];
}

/** What /api/cv-parse returns (bounded and cleaned on the server). */
export interface ParsedCv {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  countryCode: string;
  headline: string;
  summary: string;
  linkedIn: string;
  website: string;
  skills: string[];
  experience: Job[];
  education: Study[];
}

export function emptyFields(): Fields {
  return Object.fromEntries(FIELD_NAMES.map((n) => [n, ''])) as Fields;
}

export function emptyState(): FormState {
  return { fields: emptyFields(), headline: '', summary: '', skills: [], experience: [], education: [] };
}

export const emptyJob = (): Job => ({ title: '', company: '', location: '', startDate: '', endDate: '', current: false, description: '' });
export const emptyStudy = (): Study => ({ qualification: '', institution: '', fieldOfStudy: '', startDate: '', endDate: '' });

const s = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

function pickJob(j: Partial<Job>): Job {
  return {
    title: s(j.title, 120), company: s(j.company, 120), location: s(j.location, 80),
    startDate: s(j.startDate, 10), endDate: s(j.endDate, 10), current: j.current === true, description: s(j.description, 600),
  };
}

function pickStudy(e: Partial<Study>): Study {
  return {
    qualification: s(e.qualification, 120), institution: s(e.institution, 120), fieldOfStudy: s(e.fieldOfStudy, 120),
    startDate: s(e.startDate, 10), endDate: s(e.endDate, 10),
  };
}

/**
 * Fills the form from a parsed CV. Never overwrites what the candidate already typed:
 * a field is only filled when it is empty, and a list only when the candidate has none yet.
 * Returns the new state and what was filled, for the "we filled N fields" note.
 */
export function mergeParsed(state: FormState, cv: Partial<ParsedCv>): { state: FormState; filled: string[] } {
  const filled: string[] = [];
  const fields = { ...state.fields };
  const take = (name: FieldName, value: unknown) => {
    const v = s(value, 254).trim();
    if (v && !fields[name].trim()) {
      fields[name] = v;
      filled.push(name);
    }
  };
  take('firstName', cv.firstName);
  take('lastName', cv.lastName);
  take('email', cv.email);
  take('phone', cv.phone);
  take('country', cv.country);
  take('city', cv.city);
  take('linkedIn', cv.linkedIn);

  const next: FormState = { ...state, fields };
  if (!state.headline && cv.headline) { next.headline = s(cv.headline, 120); filled.push('headline'); }
  if (!state.summary && cv.summary) { next.summary = s(cv.summary, 600); filled.push('summary'); }
  if (state.skills.length === 0 && Array.isArray(cv.skills) && cv.skills.length) {
    next.skills = cv.skills.map((x) => s(x, 50)).filter(Boolean).slice(0, 30);
    filled.push('skills');
  }
  if (state.experience.length === 0 && Array.isArray(cv.experience) && cv.experience.length) {
    next.experience = cv.experience.slice(0, 15).map((j) => pickJob(j));
    filled.push('experience');
  }
  if (state.education.length === 0 && Array.isArray(cv.education) && cv.education.length) {
    next.education = cv.education.slice(0, 15).map((e) => pickStudy(e));
    filled.push('education');
  }
  return { state: next, filled };
}

/** A blank form is never saved as a draft. */
export function hasContent(state: FormState): boolean {
  return Object.values(state.fields).some((v) => v.trim()) || state.experience.length > 0 || state.education.length > 0 || state.skills.length > 0;
}

/** Rebuilds a state from untrusted stored JSON (localStorage), dropping anything malformed. */
export function stateFromStored(raw: unknown): FormState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const f = (r.fields ?? {}) as Record<string, unknown>;
  for (const n of FIELD_NAMES) base.fields[n] = s(f[n], n === 'coverText' ? 5000 : 254);
  base.headline = s(r.headline, 120);
  base.summary = s(r.summary, 600);
  base.skills = Array.isArray(r.skills) ? r.skills.map((x) => s(x, 50)).filter(Boolean).slice(0, 30) : [];
  base.experience = Array.isArray(r.experience) ? r.experience.slice(0, 15).map((j) => pickJob((j ?? {}) as Partial<Job>)) : [];
  base.education = Array.isArray(r.education) ? r.education.slice(0, 15).map((e) => pickStudy((e ?? {}) as Partial<Study>)) : [];
  return base;
}

const range = (a: string, b: string, current = false) => [a, current ? 'present' : b].filter(Boolean).join(' to ');

/**
 * The candidate's headline and summary plus a readable work history and education, for the
 * candidate Summary field. The ATS has no structured history field, so this is how a
 * recruiter sees it without opening the CV.
 */
export function profileSummary(state: FormState): string {
  const parts: string[] = [];
  if (state.headline) parts.push(state.headline);
  if (state.summary) parts.push(state.summary);
  if (state.experience.length) {
    parts.push(['Work history:', ...state.experience.map((j) => {
      const when = range(j.startDate, j.endDate, j.current);
      return `- ${[j.title, j.company].filter(Boolean).join(', ')}${when ? ` (${when})` : ''}`;
    })].join('\n'));
  }
  if (state.education.length) {
    parts.push(['Education:', ...state.education.map((e) => {
      const when = range(e.startDate, e.endDate);
      return `- ${[e.qualification, e.fieldOfStudy, e.institution].filter(Boolean).join(', ')}${when ? ` (${when})` : ''}`;
    })].join('\n'));
  }
  return parts.join('\n\n').slice(0, 4000);
}

export const isEmail = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** The same quote clean-up the old form did on names, so the ATS never gets smart quotes. */
export const cleanName = (v: string): string => v.trim().replace(/["«»‘’‚‛“”„‟‹›❛❜❝❞❮❯〝〞〟＂❟❠⹂🙶🙷🙸＇]/g, '');

export function linkedInUrl(v: string): string {
  const t = v.trim();
  if (!t) return '';
  const u = /^https?:\/\//i.test(t) ? t.replace(/^http:/i, 'https:') : `https://${t}`;
  return /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i.test(u) ? u : '';
}
