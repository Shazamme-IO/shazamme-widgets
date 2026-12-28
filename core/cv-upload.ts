// The one rule for what a candidate may upload as a CV, resume or cover letter (Rick, 28 Dec 2026).
// NGO Recruitment got an .mp4 "CV" JobAdder could not take; JoH and WSR got .odt files TrackerRMS
// CreateFromResume rejected without a reason. Change the list or the limit here and every widget follows.
// A site setting may narrow the list or lower the limit, never widen either.

export const CV_EXTENSIONS: readonly string[] = ['pdf', 'doc', 'docx'];
export const CV_MAX_MB = 10;

const MIME_BY_EXTENSION: Readonly<Record<string, readonly string[]>> = {
  pdf: ['application/pdf', 'application/x-pdf', 'application/acrobat', 'applications/vnd.pdf', 'text/pdf', 'text/x-pdf'],
  doc: ['application/msword', 'application/doc', 'application/ms-doc', 'application/vnd.ms-word', 'application/x-msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

// Browsers and phones that cannot name a type send one of these; the extension decides then.
const UNKNOWN_MIME = ['', 'application/octet-stream', 'binary/octet-stream', 'application/x-unknown'];

const LABELS: Readonly<Record<string, string>> = { pdf: 'PDF', doc: 'Word document', docx: 'Word document' };

export type CvKind = 'cv' | 'cover' | 'document';
export type CvProblem = 'type' | 'size' | null;

export interface CvRule {
  extensions: string[];
  maxMb: number;
}

export interface CvFileLike {
  name?: string | null;
  size?: number | null;
  type?: string | null;
}

export const fileExtension = (name: unknown): string =>
  /\.([a-z0-9]+)$/i.exec(String(name ?? '').trim())?.[1]?.toLowerCase() ?? '';

/** A site's own list (e.g. "pdf, docx"), kept only where it is inside the shared list. Empty or nothing usable: the shared list. */
export function cvExtensions(siteList?: unknown): string[] {
  const asked = (Array.isArray(siteList) ? siteList : String(siteList ?? '').split(/[,;\s]+/))
    .map((s) => String(s).trim().toLowerCase().replace(/^\./, ''))
    .filter((s) => CV_EXTENSIONS.includes(s));
  const list = [...new Set(asked)];
  return list.length ? list : [...CV_EXTENSIONS];
}

/** A site's own limit in MB, kept only when it is a positive number at or under the shared limit. */
export function cvMaxMb(siteMb?: unknown): number {
  const n = Number(siteMb);
  return Number.isFinite(n) && n > 0 ? Math.min(n, CV_MAX_MB) : CV_MAX_MB;
}

export const cvRule = (siteList?: unknown, siteMb?: unknown): CvRule => ({ extensions: cvExtensions(siteList), maxMb: cvMaxMb(siteMb) });

/** The value for an input's accept attribute: extensions plus their main MIME types. */
export function cvAccept(rule: CvRule = cvRule()): string {
  const mimes = rule.extensions.map((e) => MIME_BY_EXTENSION[e]?.[0]).filter((m): m is string => Boolean(m));
  return [...rule.extensions.map((e) => `.${e}`), ...new Set(mimes)].join(',');
}

const mimeFits = (ext: string, mime: string): boolean =>
  UNKNOWN_MIME.includes(mime) || (MIME_BY_EXTENSION[ext] ?? []).includes(mime);

/** Why a file can't be used, or null when it can. Checks extension, MIME type and size. */
export function cvFileProblem(file: CvFileLike | null | undefined, rule: CvRule = cvRule()): CvProblem {
  if (!file) return 'type';
  const ext = fileExtension(file.name);
  const mime = String(file.type ?? '').trim().toLowerCase().split(';')[0];
  if (!ext || !rule.extensions.includes(ext) || !mimeFits(ext, mime)) return 'type';
  if (Number(file.size) > rule.maxMb * 1024 * 1024) return 'size';
  return null;
}

/** "PDF or Word document", "PDF", "Word document". */
export function cvTypesText(rule: CvRule = cvRule()): string {
  const labels = [...new Set(rule.extensions.map((e) => LABELS[e] ?? e.toUpperCase()))];
  return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} or ${labels[labels.length - 1]}` : labels[0] ?? '';
}

const NOUN: Readonly<Record<CvKind, string>> = { cv: 'CV', cover: 'cover letter', document: 'document' };

/** "Please upload your CV as a PDF or Word document (max 10 MB)". */
export function cvMessage(kind: CvKind = 'cv', rule: CvRule = cvRule()): string {
  const types = cvTypesText(rule);
  const article = /^[aeiou]/i.test(types) ? 'an' : 'a';
  return `Please upload your ${NOUN[kind] ?? NOUN.cv} as ${article} ${types} (max ${rule.maxMb} MB)`;
}

/** Bytes behind a base64 string, for files that arrive already encoded. */
export const base64Bytes = (b64: unknown): number => {
  const s = String(b64 ?? '').replace(/\s/g, '');
  return Math.floor((s.length * 3) / 4) - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
};

// A screening "File" question is a CV question only when its wording says so; anything else is left alone.
const CV_QUESTION = /(^|[^a-zÀ-ɏ])(cv|c\.v|resumes?|résumés?|curriculum vitae|cover letter)(?=[^a-zÀ-ɏ]|$)/i;
export const isCvQuestion = (text: unknown): boolean => CV_QUESTION.test(String(text ?? '').replace(/<[^>]*>/g, ' '));
