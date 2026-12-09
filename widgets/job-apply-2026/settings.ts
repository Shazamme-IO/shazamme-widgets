// Typed reader over the Duda Content Editor. Duda hands values as strings (sometimes real
// booleans), so everything is coerced here. Every key read here is in a duda-ai-prompt file.

export interface Settings {
  // Setup
  thankYouPage: string;
  dashboardPage: string;
  jobId: string;
  useSingleJob: boolean;
  readCv: boolean;
  apiBase: string;
  useAnonymous: boolean;
  // Fields
  showPhone: boolean;
  requirePhone: boolean;
  validatePhoneNumber: boolean;
  defaultPhoneCountry: string;
  showConfirmEmail: boolean;
  showLocation: boolean;
  showLinkedIn: boolean;
  showExperience: boolean;
  showEducation: boolean;
  showSkills: boolean;
  requireResume: boolean;
  showCoverLetter: boolean;
  allowedResumeTypes: string[];
  maxUploadSize: number;
  showScreeningQuestions: boolean;
  profileToSummary: boolean;
  // Consent
  privacyPolicyLink: string;
  privacyText: string;
  requireApproval: boolean;
  approvalText: string;
  showSubscription: boolean;
  subscriptionText: string;
  // Incomplete applications (v2 sites only)
  saveProgress: boolean;
  trackIncomplete: boolean;
  // Apply with
  showSeek: boolean;
  showSignIn: boolean;
  showGoogleSignIn: boolean;
  showLinkedInSignIn: boolean;
  showFacebookSignIn: boolean;
  // Wording
  heading: string;
  intro: string;
  dropTitle: string;
  dropHint: string;
  applyButtonText: string;
  greeting: string;
}

type Config = Record<string, unknown> | undefined;

const str = (c: Config, k: string, d = ''): string => {
  const v = c?.[k];
  if (typeof v === 'string') return v.trim() || d;
  if (typeof v === 'number') return String(v);
  return d;
};

const bool = (c: Config, k: string, d: boolean): boolean => {
  const v = c?.[k];
  if (v === true || v === 'true') return true;
  if (v === false || v === 'false') return false;
  return d;
};

const num = (c: Config, k: string, d: number, min: number, max: number): number => {
  const n = Number(c?.[k]);
  return Number.isFinite(n) && n >= min && n <= max ? n : d;
};

/** A site path: keeps a leading slash, drops anything that isn't a plain local path. */
export function localPath(v: string, d: string): string {
  const p = v.trim();
  if (!p) return d;
  if (/^[a-z]+:/i.test(p) || p.startsWith('//') || /[<>"'\s\\]/.test(p)) return d;
  return p.startsWith('/') ? p : `/${p}`;
}

const DEFAULT_TYPES = ['pdf', 'doc', 'docx', 'rtf', 'txt', 'odt'];

export function extensionList(v: string): string[] {
  const list = v.split(/[,;\s]+/).map((s) => s.trim().toLowerCase().replace(/^\./, '')).filter((s) => /^[a-z0-9]{2,5}$/.test(s));
  return list.length ? [...new Set(list)] : DEFAULT_TYPES;
}

const httpsUrl = (v: string): string => (/^https:\/\/[^\s<>"'\\]+$/i.test(v) ? v.replace(/\/+$/, '') : '');

export function readSettings(c: Config): Settings {
  const privacy = str(c, 'privacyPolicyLink');
  return {
    thankYouPage: localPath(str(c, 'thankYouPage'), '/thank-you'),
    dashboardPage: localPath(str(c, 'dashboardPage'), '/dashboard'),
    jobId: str(c, 'jobID'),
    useSingleJob: bool(c, 'useSingleJob', false),
    readCv: bool(c, 'readCv', true),
    apiBase: httpsUrl(str(c, 'apiBase')) || 'https://shazamme-widgets-api.vercel.app',
    useAnonymous: bool(c, 'useAnonymous', false),

    showPhone: bool(c, 'showPhone', true),
    requirePhone: bool(c, 'requirePhone', true),
    validatePhoneNumber: bool(c, 'validatePhoneNumber', true),
    defaultPhoneCountry: /^[A-Za-z]{2}$/.test(str(c, 'defaultPhoneCountry')) ? str(c, 'defaultPhoneCountry').toUpperCase() : 'AU',
    showConfirmEmail: bool(c, 'showConfirmEmail', false),
    showLocation: bool(c, 'showLocation', true),
    showLinkedIn: bool(c, 'showLinkedIn', true),
    showExperience: bool(c, 'showExperience', true),
    showEducation: bool(c, 'showEducation', true),
    showSkills: bool(c, 'showSkills', true),
    requireResume: bool(c, 'requireResume', true),
    showCoverLetter: bool(c, 'showCoverLetter', true),
    allowedResumeTypes: extensionList(str(c, 'allowedResumeTypes')),
    maxUploadSize: num(c, 'maxUploadSize', 10, 1, 25),
    showScreeningQuestions: bool(c, 'showScreeningQuestions', true),
    profileToSummary: bool(c, 'profileToSummary', true),

    privacyPolicyLink: httpsUrl(privacy) || localPath(privacy, ''),
    privacyText: str(c, 'privacyText', 'By applying you agree to our privacy policy.'),
    requireApproval: bool(c, 'requireApproval', false),
    approvalText: str(c, 'approvalText', 'I confirm the information I have given is true and correct.'),
    showSubscription: bool(c, 'showSubscription', true),
    subscriptionText: str(c, 'subscriptionText', 'Send me job alerts and news.'),

    saveProgress: bool(c, 'saveProgress', true),
    trackIncomplete: bool(c, 'trackIncomplete', true),

    showSeek: bool(c, 'showSeek', false),
    showSignIn: bool(c, 'showSignIn', true),
    showGoogleSignIn: bool(c, 'showGoogleSignIn', true),
    showLinkedInSignIn: bool(c, 'showLinkedInSignIn', true),
    showFacebookSignIn: bool(c, 'showFacebookSignIn', false),

    heading: str(c, 'heading', 'Apply for {job}'),
    intro: str(c, 'intro', 'Add your CV and we will fill in the form for you. You can check and change everything before you apply.'),
    dropTitle: str(c, 'dropTitle', 'Drop your CV here or choose a file'),
    dropHint: str(c, 'dropHint', 'PDF, Word or text, up to {size}MB'),
    applyButtonText: str(c, 'applyButtonText', 'Submit application'),
    greeting: str(c, 'greeting', 'Welcome back'),
  };
}

/** Every Content Editor key, so the tests can check the Duda AI prompts list exactly these. */
export const CONTENT_KEYS = [
  'thankYouPage', 'dashboardPage', 'jobID', 'useSingleJob', 'readCv', 'apiBase', 'useAnonymous',
  'showPhone', 'requirePhone', 'validatePhoneNumber', 'defaultPhoneCountry', 'showConfirmEmail', 'showLocation', 'showLinkedIn',
  'showExperience', 'showEducation', 'showSkills', 'requireResume', 'showCoverLetter', 'allowedResumeTypes', 'maxUploadSize',
  'showScreeningQuestions', 'profileToSummary',
  'privacyPolicyLink', 'privacyText', 'requireApproval', 'approvalText', 'showSubscription', 'subscriptionText',
  'saveProgress', 'trackIncomplete',
  'showSeek', 'showSignIn', 'showGoogleSignIn', 'showLinkedInSignIn', 'showFacebookSignIn',
  'heading', 'intro', 'dropTitle', 'dropHint', 'applyButtonText', 'greeting',
] as const;
