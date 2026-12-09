// HTML for the form. Everything that came from a person, a CV or the job feed is escaped here.

import type { FieldName, FormState, Job, Study } from './form';
import type { Settings } from './settings';

export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export const ICON = {
  upload: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 3l5 5h-3v6h-4V8H7l5-5zm-7 14h14v2H5v-2z"/></svg>',
  file: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 2h8l6 6v14H6V2zm7 1.5V9h5.5L13 3.5z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zm17.7-10.2a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
  remove: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z"/></svg>',
};

const LABELS: Record<FieldName, string> = {
  firstName: 'First name', lastName: 'Last name', email: 'Email', confirmEmail: 'Confirm your email', phone: 'Phone',
  country: 'Country', city: 'City or suburb', linkedIn: 'LinkedIn profile', coverText: 'Cover letter',
};
const AUTOCOMPLETE: Partial<Record<FieldName, string>> = {
  firstName: 'given-name', lastName: 'family-name', email: 'email', confirmEmail: 'off', phone: 'tel', country: 'country-name', city: 'address-level2', linkedIn: 'url',
};
const TYPES: Partial<Record<FieldName, string>> = { email: 'email', confirmEmail: 'email', phone: 'tel', linkedIn: 'url' };

function field(name: FieldName, value: string, required: boolean, wide = false): string {
  const id = `shm-ja26-${name}`;
  return `<div class="shm-ja26-field${wide ? ' is-wide' : ''}" data-field-wrap="${name}">
    <label for="${id}">${LABELS[name]}${required ? '<span class="shm-ja26-req" aria-hidden="true">*</span>' : ''}</label>
    <input id="${id}" name="${name}" data-field="${name}" type="${TYPES[name] ?? 'text'}" autocomplete="${AUTOCOMPLETE[name] ?? 'on'}"${required ? ' required aria-required="true"' : ''} aria-describedby="${id}-error" value="${esc(value)}" maxlength="254" />
    <p class="shm-ja26-error" id="${id}-error" hidden></p>
  </div>`;
}

export function heading(s: Settings, jobTitle: string): string {
  return esc(s.heading.replace('{job}', jobTitle || 'this role'));
}

export function jobLine(job: { location: string; workType: string } | null): string {
  if (!job) return '';
  const bits = [job.location, job.workType].filter(Boolean).map(esc);
  return bits.length ? `<p class="shm-ja26-jobline">${bits.join('<span aria-hidden="true"> · </span>')}</p>` : '';
}

const iconButtons = (label: string) => `<div class="shm-ja26-item-icons">
      <button type="button" class="shm-ja26-icon" data-action="item-edit" aria-label="Edit ${esc(label)}">${ICON.edit}</button>
      <button type="button" class="shm-ja26-icon" data-action="item-remove" aria-label="Remove ${esc(label)}">${ICON.remove}</button>
    </div>`;
const doneButton = '<div class="shm-ja26-item-actions"><button type="button" class="shm-ja26-button is-small" data-action="item-done">Done</button></div>';

export function experienceItem(j: Job, i: number, editing: boolean): string {
  if (editing) {
    return `<li class="shm-ja26-item is-editing" data-index="${i}">
      <div class="shm-ja26-grid">
        <div class="shm-ja26-field"><label>Job title<input data-item="title" value="${esc(j.title)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>Company<input data-item="company" value="${esc(j.company)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>From<input data-item="startDate" value="${esc(j.startDate)}" placeholder="2019-03" maxlength="10" /></label></div>
        <div class="shm-ja26-field"><label>To<input data-item="endDate" value="${esc(j.endDate)}" placeholder="2023-08" maxlength="10"${j.current ? ' disabled' : ''} /></label></div>
        <label class="shm-ja26-check is-wide"><input type="checkbox" data-item="current"${j.current ? ' checked' : ''} /> I work here now</label>
        <div class="shm-ja26-field is-wide"><label>What you did<textarea data-item="description" rows="3" maxlength="600">${esc(j.description)}</textarea></label></div>
      </div>
      ${doneButton}
    </li>`;
  }
  const when = [j.startDate, j.current ? 'Present' : j.endDate].filter(Boolean).join(' - ');
  return `<li class="shm-ja26-item" data-index="${i}">
    <div class="shm-ja26-item-body">
      <p class="shm-ja26-item-title">${esc(j.title || 'Untitled role')}${when ? ` <span class="shm-ja26-item-when">${esc(when)}</span>` : ''}</p>
      ${j.company ? `<p class="shm-ja26-item-sub">${esc(j.company)}</p>` : ''}
      ${j.description ? `<p class="shm-ja26-item-desc">${esc(j.description)}</p>` : ''}
    </div>
    ${iconButtons(j.title || 'role')}
  </li>`;
}

export function educationItem(e: Study, i: number, editing: boolean): string {
  if (editing) {
    return `<li class="shm-ja26-item is-editing" data-index="${i}">
      <div class="shm-ja26-grid">
        <div class="shm-ja26-field"><label>Qualification<input data-item="qualification" value="${esc(e.qualification)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>School or institution<input data-item="institution" value="${esc(e.institution)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field is-wide"><label>Field of study<input data-item="fieldOfStudy" value="${esc(e.fieldOfStudy)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>From<input data-item="startDate" value="${esc(e.startDate)}" placeholder="2012" maxlength="10" /></label></div>
        <div class="shm-ja26-field"><label>To<input data-item="endDate" value="${esc(e.endDate)}" placeholder="2015" maxlength="10" /></label></div>
      </div>
      ${doneButton}
    </li>`;
  }
  const when = [e.startDate, e.endDate].filter(Boolean).join(' - ');
  const sub = [e.fieldOfStudy, e.qualification ? e.institution : ''].filter(Boolean).join(', ');
  return `<li class="shm-ja26-item" data-index="${i}">
    <div class="shm-ja26-item-body">
      <p class="shm-ja26-item-title">${esc(e.qualification || e.institution || 'Untitled')}${when ? ` <span class="shm-ja26-item-when">${esc(when)}</span>` : ''}</p>
      ${sub ? `<p class="shm-ja26-item-sub">${esc(sub)}</p>` : ''}
    </div>
    ${iconButtons(e.qualification || 'education')}
  </li>`;
}

export function skillChips(skills: string[]): string {
  return skills.map((k, i) => `<li class="shm-ja26-chip">${esc(k)}<button type="button" data-action="skill-remove" data-index="${i}" aria-label="Remove ${esc(k)}">&times;</button></li>`).join('');
}

/** Sign in with a provider: the site's Login Dialog does the sign-in, the form fills from the account. */
export const PROVIDERS = [
  { key: 'showGoogleSignIn', provider: 'googleProvider', label: 'Google' },
  { key: 'showLinkedInSignIn', provider: 'linkedinProvider', label: 'LinkedIn' },
  { key: 'showFacebookSignIn', provider: 'facebookProvider', label: 'Facebook' },
] as const;

/** SEEK's button comes from the SDK (only on sites with SEEK set up), so it starts hidden. */
function socialButtons(s: Settings): string {
  const on = PROVIDERS.filter((p) => s[p.key]);
  if (!on.length && !s.showSeek) return '';
  return `<div class="shm-ja26-social" data-rel="social"><span class="shm-ja26-social-or">or apply with</span>${s.showSeek ? '<a class="shm-ja26-seek" data-rel="seek" hidden></a>' : ''}${on
    .map((p) => `<button type="button" class="shm-ja26-button is-outline is-small shm-ja26-provider" data-action="provider" data-provider="${p.provider}">${p.label}</button>`)
    .join('')}</div>`;
}

function section(key: string, title: string, body: string, action = ''): string {
  return `<section class="shm-ja26-section" data-section="${key}">
    <div class="shm-ja26-section-head"><h3 class="shm-ja26-section-title">${title}</h3>${action}</div>
    ${body}
  </section>`;
}

/** The whole form. Lists, chips and the CV status are re-rendered into their slots later. */
export function formHtml(s: Settings, state: FormState, jobTitle: string, jobLineHtml: string): string {
  const f = state.fields;
  const types = s.allowedResumeTypes.map((t) => `.${t}`).join(',');
  const quick = `<section class="shm-ja26-section shm-ja26-quick" data-section="quick">
    <div class="shm-ja26-drop" data-rel="drop" tabindex="0" role="button" aria-describedby="shm-ja26-drop-hint">
      <span class="shm-ja26-drop-icon">${ICON.upload}</span>
      <span class="shm-ja26-drop-title">${esc(s.dropTitle)}</span>
      <span class="shm-ja26-drop-hint" id="shm-ja26-drop-hint">${esc(s.dropHint.replace('{size}', String(s.maxUploadSize)))}</span>
    </div>
    <input type="file" class="shm-ja26-file" data-rel="cv-input" accept="${esc(types)}" tabindex="-1" aria-hidden="true" />
    <div class="shm-ja26-cv" data-rel="cv-status" aria-live="polite"></div>
    ${socialButtons(s)}
    <div class="shm-ja26-alt" data-rel="alt">
      ${s.showSignIn ? '<button type="button" class="shm-ja26-link" data-action="sign-in" data-rel="sign-in">Already have an account? Sign in</button>' : ''}
    </div>
  </section>`;

  const personal = section('personal', 'Your details', `<div class="shm-ja26-grid">
      ${field('firstName', f.firstName, true)}
      ${field('lastName', f.lastName, true)}
      ${field('email', f.email, true)}
      ${s.showConfirmEmail ? field('confirmEmail', f.confirmEmail, true) : ''}
      ${s.showPhone ? field('phone', f.phone, s.requirePhone) : ''}
      ${s.showLocation ? field('country', f.country, false) + field('city', f.city, false) : ''}
      ${s.showLinkedIn ? field('linkedIn', f.linkedIn, false, true) : ''}
    </div>`);

  const add = (what: string) => `<button type="button" class="shm-ja26-button is-outline is-small" data-action="add-${what}">${ICON.plus}<span>Add</span></button>`;
  const experience = s.showExperience ? section('experience', 'Experience', '<ul class="shm-ja26-list" data-rel="experience"></ul>', add('experience')) : '';
  const education = s.showEducation ? section('education', 'Education', '<ul class="shm-ja26-list" data-rel="education"></ul>', add('education')) : '';
  const skills = s.showSkills ? section('skills', 'Skills', `<ul class="shm-ja26-chips" data-rel="skills"></ul>
      <div class="shm-ja26-skill-add"><label class="shm-ja26-visually-hidden" for="shm-ja26-skill">Add a skill</label><input id="shm-ja26-skill" data-rel="skill-input" placeholder="Add a skill and press Enter" maxlength="50" /></div>`) : '';

  const resume = section('resume', `Resume${s.requireResume ? '<span class="shm-ja26-req" aria-hidden="true">*</span>' : ''}`, `<div data-rel="resume-slot"></div>
      <p class="shm-ja26-error" data-rel="resume-error" hidden></p>`);

  const cover = s.showCoverLetter ? section('cover', 'Cover letter <span class="shm-ja26-optional">(optional)</span>', `
      <div class="shm-ja26-field is-wide"><label class="shm-ja26-visually-hidden" for="shm-ja26-coverText">Cover letter</label>
      <textarea id="shm-ja26-coverText" data-field="coverText" rows="5" maxlength="5000" placeholder="Tell us why you're interested in this role">${esc(f.coverText)}</textarea></div>
      <div class="shm-ja26-cover-file"><button type="button" class="shm-ja26-link" data-action="cover-choose">Or upload a cover letter file</button>
      <span class="shm-ja26-cover-name" data-rel="cover-name"></span></div>
      <input type="file" class="shm-ja26-file" data-rel="cover-input" accept="${esc(types)}" tabindex="-1" aria-hidden="true" />`) : '';

  const screening = s.showScreeningQuestions ? '<section class="shm-ja26-section" data-section="screening" hidden><h3 class="shm-ja26-section-title">A few questions</h3><div data-rel="screening"></div></section>' : '';

  const privacy = s.privacyPolicyLink ? `<a href="${esc(s.privacyPolicyLink)}" target="_blank" rel="noopener">${esc(s.privacyText)}</a>` : esc(s.privacyText);
  const finish = `<section class="shm-ja26-section shm-ja26-finish" data-section="finish">
      ${s.showSubscription ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="subscribe" /> ${esc(s.subscriptionText)}</label>` : ''}
      ${s.requireApproval ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="approve" /> ${esc(s.approvalText)}<span class="shm-ja26-req" aria-hidden="true">*</span></label>` : ''}
      <p class="shm-ja26-privacy">${privacy}</p>
      <div class="shm-ja26-message" data-rel="message" role="alert" hidden></div>
      <button type="submit" class="shm-ja26-button shm-ja26-submit" data-rel="submit"><span class="shm-ja26-spinner" aria-hidden="true"></span><span class="shm-ja26-submit-text">${esc(s.applyButtonText)}</span></button>
    </section>`;

  return `<form class="shm-ja26-form" novalidate>
    <header class="shm-ja26-header">
      <h2 class="shm-ja26-heading">${heading(s, jobTitle)}</h2>
      ${jobLineHtml}
      <p class="shm-ja26-greeting" data-rel="greeting" hidden></p>
      <p class="shm-ja26-intro">${esc(s.intro)}</p>
      <div class="shm-ja26-banner" data-rel="banner" role="status" hidden></div>
    </header>
    ${quick}${personal}${experience}${education}${skills}${resume}${cover}${screening}${finish}
  </form>`;
}

export function cvStatus(kind: 'reading' | 'filled' | 'attached' | 'error', name: string, detail = ''): string {
  if (kind === 'reading') {
    return `<div class="shm-ja26-cv-row is-reading"><span class="shm-ja26-spinner is-dark" aria-hidden="true"></span><span>Reading <strong>${esc(name)}</strong> and filling in the form...</span></div>`;
  }
  const tone = kind === 'error' ? ' is-warn' : kind === 'filled' ? ' is-ok' : '';
  return `<div class="shm-ja26-cv-row${tone}">${kind === 'filled' ? ICON.check : ICON.file}<span>${esc(detail || name)}</span></div>`;
}

export function resumeSlot(cvName: string, savedName: string, usingSaved: boolean): string {
  if (cvName) {
    return `<div class="shm-ja26-attached">${ICON.file}<span class="shm-ja26-attached-name">${esc(cvName)}</span>
      <button type="button" class="shm-ja26-link" data-action="cv-replace">Replace</button>
      <button type="button" class="shm-ja26-icon" data-action="cv-remove" aria-label="Remove ${esc(cvName)}">${ICON.remove}</button></div>`;
  }
  const saved = savedName ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="use-saved"${usingSaved ? ' checked' : ''} /> Use the resume saved on my profile (${esc(savedName)})</label>` : '';
  return `${saved}<button type="button" class="shm-ja26-button is-outline is-small" data-action="cv-replace">Choose a file</button>`;
}
