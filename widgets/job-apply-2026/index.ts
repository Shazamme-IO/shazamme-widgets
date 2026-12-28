// Job Apply 2026: the application form, rebuilt. The candidate drops in a CV, the form fills
// itself (shazamme-widgets-api reads it with Claude Haiku), they check it and apply. Progress
// is saved as they go, and a candidate who leaves with an email given gets a link back.
// Applies through the same SDK actions as the Application Form widget, which stays untouched.
// Registered by the build as window.ShazammeWidget["job-apply-2026"].

import type { DudaData } from '../../core/config';
import { cvMessage, cvRule, fileExtension, type CvKind } from '../../core/cv-upload';
import { canRead, checkFile, parseCv, readFile, type CvFile } from './cv';
import { emptyJob, emptyState, emptyStudy, FIELD_NAMES, hasContent, isEmail, mergeParsed, type FieldName, type FormState, type Job, type ParsedCv, type Study } from './form';
import { clearLocal, loadLocal, saveLocal } from './recovery';
import { isV2, v2Drafts, type V2Drafts } from './v2-draft';
import { cvStatus, educationItem, esc, experienceItem, formHtml, jobLine, resumeSlot, skillChips } from './render';
import { readSettings, type Settings } from './settings';
import { application, apply, candidateFields, referral, clearApplyKeys, jobIdFrom, loadJob, type Bus, type JobInfo, type ScreeningPlugin, type Sdk } from './submit';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
  $?: unknown;
  shazamme?: unknown;
}

const WIDGET_NAME = 'job-apply-2026';
const SCREENING_PLUGIN = 'https://sdk.shazamme.io/js/plugin/screening-question/1.0.10/plugin.min.js';
const PHONE_PLUGIN = 'https://sdk.shazamme.io/js/plugin/libphonenumber/1.10.54/plugin.min.js';
const SEEK_RESUME = 'SEEK-resume';
const LOCAL_SAVE_DELAY_MS = 600;
const FLASH_MS = 2400;

type Destroyable = HTMLElement & { __shmJa26Destroy?: () => void };
type Candidate = Record<string, unknown>;
type User = { candidate?: Candidate; isNew?: boolean; firstName?: string; lastName?: string; email?: string } | null;
type Libphone = { parsePhoneNumber(v: string, c: string): { country?: string; isValid(): boolean; formatInternational(): string } };
type ListName = 'experience' | 'education';

/**
 * Duda's flex layout sizes a custom widget to its content, and the root is a size container
 * (container-type: inline-size), which has no content width, so the form collapsed to a sliver.
 * Claim the full row the way Job Results v2 does: inline !important beats Duda's stylesheet.
 */
export function fillRow(element: HTMLElement): void {
  const targets = [element, element.parentElement, element.closest<HTMLElement>('.widget-wrapper')];
  for (const el of targets) {
    if (!el || el === document.body) continue;
    el.style.setProperty('flex', '1 1 100%', 'important');
    el.style.setProperty('width', '100%', 'important');
    el.style.setProperty('max-width', '100%', 'important');
    el.style.setProperty('min-width', '0', 'important');
  }
}

function ensureRoot(element: HTMLElement): HTMLElement {
  fillRow(element);
  let root = element.querySelector<HTMLElement>('.shm-ja26');
  if (!root) {
    root = document.createElement('div');
    root.className = 'shm-ja26';
    element.appendChild(root);
  }
  return root;
}

/** In Duda's preview the site lives under /site/<id>/; keep that prefix and the preview flags. */
export function sitePath(path: string, siteId: string, loc: Pick<Location, 'pathname' | 'search'> = window.location): string {
  const prefix = `/site/${siteId}`;
  if (!siteId || !loc.pathname.startsWith(`${prefix}/`)) return path;
  const q = new URLSearchParams(loc.search);
  const keep = ['preview', 'insitepreview', 'dm_device'].filter((k) => q.has(k)).map((k) => `${k}=${encodeURIComponent(q.get(k)!)}`);
  return `${prefix}${path}${keep.length ? `?${keep.join('&')}` : ''}`;
}

const day = (t: number) => new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' });

/** How many things a CV filled in, counting each role and qualification. */
export function filledCount(filled: string[], state: FormState): number {
  return filled.reduce((n, k) => n + (k === 'experience' ? state.experience.length : k === 'education' ? state.education.length : 1), 0);
}

class JobApplyForm {
  private state: FormState = emptyState();
  private cv: CvFile | null = null;
  private cover: CvFile | null = null;
  private savedCv: { name: string; content: string } | null = null;
  private useSaved = false;
  private user: User = null;
  private v2 = false;
  private done = false;
  private alive = true;
  private editing: { list: ListName; index: number } | null = null;
  private screening: ScreeningPlugin | null = null;
  private parseToken = 0;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private submitting = false;
  private cleanups: (() => void)[] = [];
  private form!: HTMLFormElement;
  private drafts: V2Drafts | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly s: Settings,
    private readonly sdk: Sdk | null,
    private readonly w: Bus | undefined,
    private readonly siteId: string,
    private readonly jobId: string,
    private readonly job: JobInfo | null,
    private readonly inEditor: boolean,
    private readonly $: ((el: Element) => unknown) | null,
  ) {}

  destroy(): void {
    this.alive = false;
    clearTimeout(this.saveTimer);
    this.cleanups.forEach((c) => c());
    this.cleanups = [];
  }

  mount(): void {
    this.v2 = !this.inEditor && Boolean(this.sdk) && isV2(this.sdk as { _v?: unknown });
    const restored = this.v2 ? this.restore() : '';
    this.root.innerHTML = formHtml(this.s, this.state, this.job?.title ?? '', jobLine(this.job));
    this.form = this.root.querySelector('form')!;
    this.renderLists();
    this.renderResume();
    if (this.cv) this.status('attached', this.cv.name, `${this.cv.name} is attached.`);
    if (restored) this.banner(restored, true);
    this.bind();
    if (this.inEditor) {
      this.message('Preview: applications are only sent from the live site.', 'info');
      return;
    }
    if (this.v2 && this.s.trackIncomplete) {
      this.drafts = v2Drafts(this.sdk as never, this.siteId, this.jobId, () => this.draftForm());
      this.cleanups.push(() => { void this.drafts?.flush(); });
    }
    this.loadUser();
    this.loadSeek();
    this.loadScreening();
    this.loadPhone();
  }

  // ---- incomplete applications (v2 sites only) ------------------------------------------------

  private restore(): string {
    if (!this.s.saveProgress) return '';
    const local = loadLocal(this.siteId, this.jobId);
    if (!local || !hasContent(local.state)) return '';
    this.state = local.state;
    return `We kept your answers from ${day(local.savedAt)}. Add your CV again and carry on where you left off.`;
  }

  private scheduleSave(): void {
    if (!this.v2 || this.done) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), LOCAL_SAVE_DELAY_MS);
    this.drafts?.schedule();
  }

  /** The form as the v2 draft wants it: no password, no side effects. */
  private draftForm() {
    const candidate = candidateFields(this.state, this.s, { subscribe: Boolean(this.q<HTMLInputElement>('[data-rel=subscribe]')?.checked), cv: null }, this.siteId);
    const resume = this.cv ? { name: this.cv.name, content: this.cv.base64 } : null;
    const cover = this.cover ? { name: this.cover.name, content: this.cover.base64 } : null;
    return { candidate, application: { jobID: this.jobId, ...referral(window.location.href, this.sdk!) }, files: { resume, cover } };
  }

  private saveNow(): void {
    if (!this.v2 || this.done || !this.s.saveProgress) return;
    saveLocal(this.siteId, this.jobId, { state: this.state });
  }

  private startAgain(): void {
    clearLocal(this.siteId, this.jobId);
    this.drafts?.forget();
    this.state = emptyState();
    this.cv = null;
    this.cover = null;
    this.editing = null;
    this.parseToken++;
    for (const n of FIELD_NAMES) this.setField(n, '');
    this.renderLists();
    this.renderResume();
    this.status(null);
    this.banner('', false);
    if (this.user?.candidate) this.fillFromCandidate(this.user.candidate);
  }

  // ---- rendering -------------------------------------------------------------------------------

  private q<T extends Element = HTMLElement>(sel: string): T | null {
    return this.form.querySelector<T>(sel);
  }

  private banner(text: string, offerRestart: boolean, attention = false): void {
    const el = this.q('[data-rel=banner]');
    if (!el) return;
    el.hidden = !text;
    el.classList.toggle('is-attention', attention);
    el.innerHTML = text ? `<span>${esc(text)}</span>${offerRestart ? ' <button type="button" class="shm-ja26-link" data-action="start-again">Start again</button>' : ''}` : '';
  }

  private message(text: string, tone: 'error' | 'info' = 'error', actionHtml = ''): void {
    const el = this.q('[data-rel=message]');
    if (!el) return;
    el.hidden = !text;
    el.className = `shm-ja26-message is-${tone}`;
    el.innerHTML = text ? `<p>${esc(text)}</p>${actionHtml}` : '';
  }

  private status(kind: Parameters<typeof cvStatus>[0] | null, name = '', detail = ''): void {
    const el = this.q('[data-rel=cv-status]');
    if (el) el.innerHTML = kind ? cvStatus(kind, name, detail) : '';
  }

  private renderLists(): void {
    const exp = this.q('[data-rel=experience]');
    if (exp) {
      exp.innerHTML = this.state.experience.map((j, i) => experienceItem(j, i, this.editing?.list === 'experience' && this.editing.index === i)).join('')
        || '<li class="shm-ja26-empty">Add your recent roles, or drop in your CV to fill them in.</li>';
    }
    const edu = this.q('[data-rel=education]');
    if (edu) {
      edu.innerHTML = this.state.education.map((e, i) => educationItem(e, i, this.editing?.list === 'education' && this.editing.index === i)).join('')
        || '<li class="shm-ja26-empty">Add your qualifications.</li>';
    }
    const skills = this.q('[data-rel=skills]');
    if (skills) skills.innerHTML = skillChips(this.state.skills);
  }

  private renderResume(): void {
    const slot = this.q('[data-rel=resume-slot]');
    if (slot) slot.innerHTML = resumeSlot(this.cv?.name ?? '', this.savedCv?.name ?? '', this.useSaved);
    this.q('[data-rel=drop]')?.classList.toggle('has-file', Boolean(this.cv));
  }

  private setField(name: FieldName, value: string, flash = false): void {
    this.state = { ...this.state, fields: { ...this.state.fields, [name]: value } };
    const input = this.q<HTMLInputElement | HTMLTextAreaElement>(`[data-field=${name}]`);
    if (!input) return;
    input.value = value;
    if (flash) {
      input.classList.add('is-filled');
      setTimeout(() => input.classList.remove('is-filled'), FLASH_MS);
    }
  }

  private fieldError(name: FieldName, text: string): void {
    const input = this.q<HTMLInputElement>(`[data-field=${name}]`);
    const err = this.q(`#shm-ja26-${name}-error`);
    input?.setAttribute('aria-invalid', text ? 'true' : 'false');
    input?.closest('.shm-ja26-field')?.classList.toggle('is-invalid', Boolean(text));
    if (err) {
      err.hidden = !text;
      err.textContent = text;
    }
  }

  private resumeError(text: string): void {
    const el = this.q('[data-rel=resume-error]');
    if (el) {
      el.hidden = !text;
      el.textContent = text;
    }
  }

  // ---- CV and cover letter -----------------------------------------------------------------------

  async takeCv(file: File | undefined): Promise<void> {
    if (!file) return;
    if (checkFile(file, this.s.allowedResumeTypes, this.s.maxUploadSize)) {
      this.status('error', file.name, `${file.name} can't be used. ${this.uploadMessage('cv')}.`);
      return;
    }
    const token = ++this.parseToken;
    let cv: CvFile;
    try {
      cv = await readFile(file);
    } catch {
      this.status('error', file.name, `${file.name} could not be opened. Please try another file.`);
      return;
    }
    if (token !== this.parseToken) return;
    this.cv = cv;
    this.useSaved = false;
    this.renderResume();
    this.resumeError('');
    this.scheduleSave();
    if (!this.s.readCv || this.inEditor || !canRead(cv)) {
      this.status('attached', cv.name, `${cv.name} is attached.`);
      return;
    }
    this.status('reading', cv.name);
    this.root.classList.add('is-reading');
    try {
      const fields = await parseCv(this.s.apiBase, this.siteId, cv);
      if (token === this.parseToken) this.applyParsed(fields, cv.name);
    } catch (err) {
      if (token !== this.parseToken) return;
      console.warn('[job-apply-2026] CV not read', err instanceof Error ? err.message : err);
      this.status('error', cv.name, `${cv.name} is attached, but we couldn't read it. Please fill in the form below.`);
    } finally {
      if (token === this.parseToken) this.root.classList.remove('is-reading');
    }
  }

  private uploadMessage(kind: CvKind): string {
    return cvMessage(kind, cvRule(this.s.allowedResumeTypes, this.s.maxUploadSize));
  }

  /** Checked again on submit: the CV saved on the candidate's profile may predate the rule. SEEK's CV and a
   *  profile CV with no file extension are left to the server, as before. */
  private uploadProblem(): string {
    const fits = (name: string, size: number) => !checkFile({ name, size }, this.s.allowedResumeTypes, this.s.maxUploadSize);
    if (this.cv && this.cv.name !== SEEK_RESUME && !fits(this.cv.name, this.cv.size)) return `${this.cv.name} can't be used. ${this.uploadMessage('cv')}.`;
    const saved = this.savedCv?.name ?? '';
    if (!this.cv && this.useSaved && fileExtension(saved) && !fits(saved, 0)) {
      return `The resume saved on your profile (${saved}) can't be sent. ${this.uploadMessage('cv')}.`;
    }
    if (this.cover && !fits(this.cover.name, this.cover.size)) return `${this.cover.name} can't be used. ${this.uploadMessage('cover')}.`;
    return '';
  }

  private applyParsed(fields: Partial<ParsedCv>, name: string): void {
    const { state, filled } = mergeParsed(this.state, fields);
    this.state = state;
    for (const n of FIELD_NAMES) {
      if (filled.includes(n)) this.setField(n, state.fields[n], true);
    }
    this.renderLists();
    const count = filledCount(filled, state);
    this.status(count ? 'filled' : 'attached', name, count
      ? `We filled in ${count} ${count === 1 ? 'detail' : 'details'} from ${name}. Please check them before you apply.`
      : `${name} is attached. Everything it has was already filled in.`);
    this.scheduleSave();
  }

  private async takeCover(file: File | undefined): Promise<void> {
    if (!file) return;
    const label = this.q('[data-rel=cover-name]');
    if (checkFile(file, this.s.allowedResumeTypes, this.s.maxUploadSize)) {
      this.cover = null;
      if (label) label.textContent = `${this.uploadMessage('cover')}.`;
      return;
    }
    this.cover = await readFile(file).catch(() => null);
    if (label) label.innerHTML = this.cover ? `${esc(this.cover.name)} <button type="button" class="shm-ja26-link" data-action="cover-remove">Remove</button>` : '';
  }

  // ---- work history and education -----------------------------------------------------------------

  private listOf(el: Element): ListName | null {
    const rel = el.closest('[data-rel=experience], [data-rel=education]')?.getAttribute('data-rel');
    return rel === 'experience' || rel === 'education' ? rel : null;
  }

  private updateItem(list: ListName, index: number, key: string, value: string | boolean): void {
    this.state = list === 'experience'
      ? { ...this.state, experience: this.state.experience.map((j, i) => (i === index ? ({ ...j, [key]: value } as Job) : j)) }
      : { ...this.state, education: this.state.education.map((e, i) => (i === index ? ({ ...e, [key]: value } as Study) : e)) };
    this.scheduleSave();
  }

  private removeItem(list: ListName, index: number): void {
    this.state = list === 'experience'
      ? { ...this.state, experience: this.state.experience.filter((_, i) => i !== index) }
      : { ...this.state, education: this.state.education.filter((_, i) => i !== index) };
  }

  /** Closes the open editor; an entry left completely blank is dropped. */
  private finishEditing(): void {
    if (!this.editing) return;
    const { list, index } = this.editing;
    const item: Job | Study | undefined = list === 'experience' ? this.state.experience[index] : this.state.education[index];
    const blank = !Object.entries(item ?? {}).some(([k, v]) => k !== 'current' && typeof v === 'string' && v.trim());
    if (blank) this.removeItem(list, index);
    this.editing = null;
  }

  private openEditor(list: ListName, index: number): void {
    this.editing = { list, index };
    this.renderLists();
    this.q<HTMLInputElement>(`[data-rel=${list}] .is-editing input`)?.focus();
  }

  // ---- events --------------------------------------------------------------------------------------

  private on<K extends keyof HTMLElementEventMap>(target: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void): void {
    target.addEventListener(type, fn as EventListener);
    this.cleanups.push(() => target.removeEventListener(type, fn as EventListener));
  }

  private onInput(t: HTMLInputElement): void {
    const name = t.getAttribute('data-field') as FieldName | null;
    if (name) {
      this.state = { ...this.state, fields: { ...this.state.fields, [name]: t.value } };
      this.fieldError(name, '');
      this.scheduleSave();
      return;
    }
    const key = t.getAttribute('data-item');
    const list = this.listOf(t);
    const index = Number(t.closest('[data-index]')?.getAttribute('data-index'));
    if (!key || !list || !Number.isInteger(index)) return;
    this.updateItem(list, index, key, t.type === 'checkbox' ? t.checked : t.value);
    if (key === 'current') {
      const end = t.closest('.shm-ja26-item')?.querySelector<HTMLInputElement>('[data-item=endDate]');
      if (end) end.disabled = t.checked;
    }
  }

  private addSkill(t: HTMLInputElement): void {
    const v = t.value.replace(/,/g, '').trim().slice(0, 50);
    t.value = '';
    if (!v || this.state.skills.length >= 30 || this.state.skills.some((k) => k.toLowerCase() === v.toLowerCase())) return;
    this.state = { ...this.state, skills: [...this.state.skills, v] };
    this.renderLists();
    this.scheduleSave();
  }

  private bind(): void {
    const form = this.form;
    const cvInput = this.q<HTMLInputElement>('[data-rel=cv-input]');
    const drop = this.q('[data-rel=drop]');

    this.on(form, 'input', (e) => this.onInput(e.target as HTMLInputElement));
    this.on(form, 'change', (e) => {
      const t = e.target as HTMLInputElement;
      const rel = t.getAttribute('data-rel');
      if (rel === 'cv-input') this.takeCv(t.files?.[0]).finally(() => { t.value = ''; });
      else if (rel === 'cover-input') this.takeCover(t.files?.[0]).finally(() => { t.value = ''; });
      else if (rel === 'use-saved') { this.useSaved = t.checked; this.resumeError(''); }
    });
    this.on(form, 'focusout', (e) => {
      const name = (e.target as HTMLElement).getAttribute('data-field');
      if (name === 'email' || name === 'firstName') this.saveNow();
      if (name === 'phone' && !this.formatPhone() && this.state.fields.phone.trim()) {
        this.fieldError('phone', 'Please check your phone number, including the country code if you are outside Australia.');
      }
    });
    this.on(form, 'click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-action], [data-rel=drop]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      if (btn.getAttribute('data-rel') === 'drop' || action === 'cv-replace') { cvInput?.click(); return; }
      e.preventDefault();
      this.action(action ?? '', btn);
    });
    this.on(form, 'keydown', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.getAttribute('data-rel') === 'skill-input' && (e.key === 'Enter' || e.key === ',')) {
        e.preventDefault();
        this.addSkill(t);
      }
    });
    this.on(form, 'submit', (e) => {
      e.preventDefault();
      void this.submit();
    });
    if (drop) {
      this.on(drop, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cvInput?.click(); }
      });
      this.on(drop, 'dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
      this.on(drop, 'dragleave', () => drop.classList.remove('is-over'));
      this.on(drop, 'drop', (e) => {
        e.preventDefault();
        drop.classList.remove('is-over');
        void this.takeCv(e.dataTransfer?.files?.[0]);
      });
    }
    if (!this.inEditor) {
      const onHide = () => {
        if (document.visibilityState !== 'hidden') return;
        clearTimeout(this.saveTimer);
        this.saveNow();
        void this.drafts?.flush();
      };
      document.addEventListener('visibilitychange', onHide);
      this.cleanups.push(() => document.removeEventListener('visibilitychange', onHide));
    }
    this.w?.sub?.('site-auth', (u) => this.handleUser((u as User) ?? null));
  }

  private action(action: string, btn: HTMLElement): void {
    const list = this.listOf(btn);
    const index = Number(btn.closest('[data-index]')?.getAttribute('data-index'));
    const hasItem = list !== null && Number.isInteger(index);
    switch (action) {
      case 'sign-in':
        this.saveNow();
        this.w?.pub('login-dialog-show');
        return;
      case 'provider': {
        const provider = btn.getAttribute('data-provider') ?? '';
        if (!/^(google|linkedin|facebook)Provider$/.test(provider)) return;
        this.saveNow();
        if (this.w) this.w.pub('login-dialog-show', { provider, useSoftReg: true });
        else if (provider === 'linkedinProvider') this.sdk?.oauth?.(provider);
        return;
      }
      case 'start-again':
        this.startAgain();
        return;
      case 'cv-remove':
        this.cv = null;
        this.parseToken++;
        this.useSaved = Boolean(this.savedCv);
        this.renderResume();
        this.status(null);
        this.scheduleSave();
        return;
      case 'cover-choose':
        this.q<HTMLInputElement>('[data-rel=cover-input]')?.click();
        return;
      case 'cover-remove': {
        this.cover = null;
        const label = this.q('[data-rel=cover-name]');
        if (label) label.innerHTML = '';
        return;
      }
      case 'add-experience':
      case 'add-education': {
        this.finishEditing();
        const which: ListName = action === 'add-experience' ? 'experience' : 'education';
        this.state = which === 'experience'
          ? { ...this.state, experience: [emptyJob(), ...this.state.experience] }
          : { ...this.state, education: [emptyStudy(), ...this.state.education] };
        this.openEditor(which, 0);
        return;
      }
      case 'item-edit':
        if (!hasItem) return;
        this.finishEditing();
        this.openEditor(list!, index);
        return;
      case 'item-done':
        this.finishEditing();
        this.renderLists();
        this.scheduleSave();
        return;
      case 'item-remove':
        if (!hasItem) return;
        this.editing = null;
        this.removeItem(list!, index);
        this.renderLists();
        this.scheduleSave();
        return;
      case 'skill-remove': {
        const i = Number(btn.getAttribute('data-index'));
        this.state = { ...this.state, skills: this.state.skills.filter((_, k) => k !== i) };
        this.renderLists();
        this.scheduleSave();
        return;
      }
    }
  }

  // ---- signed-in candidate, SEEK, screening questions, phone ------------------------------------

  private loadUser(): void {
    this.sdk?.user().then((u) => this.handleUser((u as User) ?? null)).catch(() => undefined);
  }

  private fillFromCandidate(c: Candidate): void {
    const pairs: [FieldName, unknown][] = [['firstName', c.firstName], ['lastName', c.surname], ['phone', c.phone], ['city', c.city], ['country', c.country]];
    for (const [name, v] of pairs) {
      if (typeof v === 'string' && v.trim() && !this.state.fields[name].trim()) this.setField(name, v.trim());
    }
    if (typeof c.eMail === 'string' && c.eMail.trim()) this.setField('email', c.eMail.trim());
  }

  private handleUser(u: User): void {
    if (!this.alive) return;
    this.user = u;
    const email = this.q<HTMLInputElement>('[data-field=email]');
    const greeting = this.q('[data-rel=greeting]');
    const signIn = this.q('[data-rel=sign-in]');
    if (u?.candidate) {
      const c = u.candidate;
      this.fillFromCandidate(c);
      email?.setAttribute('readonly', 'readonly');
      if (greeting) {
        greeting.hidden = false;
        greeting.textContent = `${this.s.greeting}${c.firstName ? ` ${String(c.firstName)}` : ''}!`;
      }
      if (signIn) signIn.hidden = true;
      const social = this.q('[data-rel=social]');
      if (social) social.hidden = true;
      this.savedCv = typeof c.cVFileContent === 'string' && c.cVFileContent ? { name: String(c.cVFileName || 'Resume'), content: c.cVFileContent } : null;
      this.useSaved = Boolean(this.savedCv) && !this.cv;
      this.renderResume();
      this.message('');
      return;
    }
    if (u?.isNew) {
      if (u.firstName && !this.state.fields.firstName) this.setField('firstName', u.firstName);
      if (u.lastName && !this.state.fields.lastName) this.setField('lastName', u.lastName);
      if (u.email && !this.state.fields.email) this.setField('email', u.email);
    }
    email?.removeAttribute('readonly');
    if (greeting) greeting.hidden = true;
    if (signIn) signIn.hidden = false;
    const social = this.q('[data-rel=social]');
    if (social) social.hidden = false;
    this.savedCv = null;
    this.useSaved = false;
    this.renderResume();
  }

  private loadSeek(): void {
    const link = this.q<HTMLAnchorElement>('[data-rel=seek]');
    const sdk = this.sdk;
    if (!this.s.showSeek || !link || !sdk?.seek) return;
    const params = new URL(window.location.href).searchParams;
    sdk.seek().then((seek) => seek.getButton()).then((b) => {
      const r = b?.response;
      if (!b?.status || typeof r?.authUri !== 'string' || !/^https:\/\//.test(r.authUri)) return;
      const label = String(r.label ?? 'Apply with SEEK');
      link.href = r.authUri;
      link.title = label;
      link.innerHTML = typeof r.imageUri === 'string' && /^https:\/\//.test(r.imageUri) ? `<img src="${esc(r.imageUri)}" alt="${esc(label)}" />` : esc(label);
      link.hidden = false;
      sdk.session('seek-token', params.get('seek-token') || undefined);
    }).catch(() => undefined);
    if (!params.get('seek-prefill-id')) return;
    sdk.seek().then((seek) => seek.getProfile()).then((p) => {
      if (!p?.status || !p.response) return;
      const r = p.response as Record<string, unknown>;
      const take = (name: FieldName, ...keys: string[]) => {
        const v = keys.map((k) => r[k]).find((x) => typeof x === 'string' && x.trim());
        if (typeof v === 'string' && !this.state.fields[name].trim()) this.setField(name, v.trim(), true);
      };
      take('firstName', 'firstName');
      take('lastName', 'surname', 'lastName');
      take('email', 'eMail', 'email');
      take('phone', 'phone', 'mobile');
      if (typeof r.resume === 'string' && r.resume && !this.cv) {
        this.cv = { name: SEEK_RESUME, base64: r.resume, size: Math.round(r.resume.length * 0.75) };
        this.renderResume();
        this.status('filled', 'SEEK', 'We added your SEEK profile and resume. Please check your details.');
      }
      this.scheduleSave();
    }).catch(() => undefined);
  }

  private loadScreening(): void {
    const sdk = this.sdk;
    const w = this.w;
    const tid = this.job?.screeningTemplateID;
    const box = this.q('[data-rel=screening]');
    if (!this.s.showScreeningQuestions || !tid || !box || !sdk?.script || !w) return;
    sdk.script(SCREENING_PLUGIN)
      .then(() => sdk.plugin?.screeningQuestions?.(w, {
        config: { screeningTemplateId: tid },
        collection: { questions: { name: 'Screening Questions', action: 'Get Screening Questions', useCache: true } },
        editing: this.inEditor,
        container: this.$ ? this.$(box) : box,
        tid,
      }))
      .then((sq) => {
        if (!sq) return;
        this.screening = sq;
        const section = box.closest<HTMLElement>('[data-section=screening]');
        if (section) section.hidden = false;
      })
      .catch((err) => console.warn('[job-apply-2026] screening questions unavailable', err));
  }

  private loadPhone(): void {
    if (!this.s.showPhone || !this.s.validatePhoneNumber || !this.sdk?.script) return;
    this.sdk.script(PHONE_PLUGIN).catch(() => undefined);
  }

  /** Formats the number when it is valid; false only when the plugin is loaded and says it can't be real. */
  private formatPhone(): boolean {
    const v = this.state.fields.phone.trim();
    const lib = (window as unknown as { libphonenumber?: Libphone }).libphonenumber;
    if (!v || !this.s.validatePhoneNumber || typeof lib?.parsePhoneNumber !== 'function') return true;
    try {
      const tel = lib.parsePhoneNumber(v, this.s.defaultPhoneCountry);
      if (!tel.country || !tel.isValid()) return false;
      this.setField('phone', tel.formatInternational());
      return true;
    } catch {
      return false;
    }
  }

  // ---- submit ------------------------------------------------------------------------------------

  private validate(): boolean {
    const f = this.state.fields;
    const errors: [FieldName, string][] = [];
    if (!f.firstName.trim()) errors.push(['firstName', 'Please enter your first name.']);
    if (!f.lastName.trim()) errors.push(['lastName', 'Please enter your last name.']);
    if (!isEmail(f.email)) errors.push(['email', 'Please enter a valid email address.']);
    if (this.s.showConfirmEmail && !this.user?.candidate && f.confirmEmail.trim().toLowerCase() !== f.email.trim().toLowerCase()) {
      errors.push(['confirmEmail', "The two email addresses don't match."]);
    }
    if (this.s.showPhone && this.s.requirePhone && !f.phone.trim()) errors.push(['phone', 'Please enter your phone number.']);
    else if (this.s.showPhone && f.phone.trim() && !this.formatPhone()) errors.push(['phone', 'Please check your phone number, including the country code if you are outside Australia.']);
    for (const n of FIELD_NAMES) this.fieldError(n, '');
    for (const [n, m] of errors) this.fieldError(n, m);

    const badUpload = this.uploadProblem();
    const needsResume = Boolean(badUpload) || (this.s.requireResume && !this.cv && !(this.useSaved && this.savedCv));
    this.resumeError(badUpload || (needsResume ? 'Please add your resume.' : ''));
    const approve = this.q<HTMLInputElement>('[data-rel=approve]');
    const notApproved = Boolean(approve && !approve.checked);
    const screeningOk = !this.screening || (this.screening.knockout() && this.screening.validate());
    if (!errors.length && !needsResume && !notApproved && screeningOk) return true;

    const onlyApproval = notApproved && !errors.length && !needsResume && screeningOk;
    const onlyScreening = !screeningOk && !errors.length && !needsResume;
    this.message(onlyApproval ? 'Please confirm the declaration before you apply.' : onlyScreening ? 'Please answer the questions above.' : 'Please check the highlighted details.');
    const first = errors.length ? this.q<HTMLInputElement>(`[data-field=${errors[0][0]}]`) : needsResume ? this.q('[data-section=resume]') : null;
    first?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    if (first instanceof HTMLInputElement) first.focus({ preventScroll: true });
    return false;
  }

  private busy(on: boolean): void {
    this.submitting = on;
    const btn = this.q<HTMLButtonElement>('[data-rel=submit]');
    if (!btn) return;
    btn.disabled = on;
    btn.classList.toggle('is-loading', on);
  }

  private failed(reason: string, message?: string): void {
    switch (reason) {
      case 'account-exists':
        this.message(`You already have an account with ${this.state.fields.email.trim()}. Please sign in to apply. Your answers are saved.`, 'error',
          '<button type="button" class="shm-ja26-button is-small" data-action="sign-in">Sign in</button>');
        return;
      case 'duplicate':
        this.message("You've already applied for this job.", 'info',
          `<a class="shm-ja26-button is-small" href="${esc(sitePath(this.s.dashboardPage, this.siteId))}">View my applications</a>`);
        return;
      case 'invalid-email':
        this.fieldError('email', 'Please enter a valid email address.');
        this.message('Please check the highlighted details.');
        return;
      default:
        this.message(message || 'Something went wrong and your application was not sent. Your answers are saved, so please try again.');
    }
  }

  async submit(): Promise<void> {
    if (this.submitting) return;
    this.finishEditing();
    this.renderLists();
    if (this.inEditor) {
      this.message('Preview: applications are only sent from the live site.', 'info');
      return;
    }
    if (!this.sdk || !this.jobId) {
      this.message('No job is selected, so this application cannot be sent.');
      return;
    }
    if (!this.validate()) return;
    this.message('');
    this.busy(true);
    const sdk = this.sdk;
    const candidate = candidateFields(this.state, this.s, { subscribe: Boolean(this.q<HTMLInputElement>('[data-rel=subscribe]')?.checked), cv: this.cv }, this.siteId);
    const app = application(sdk, {
      jobId: this.jobId,
      href: window.location.href,
      state: this.state,
      s: this.s,
      cv: this.cv,
      savedCv: this.useSaved ? this.savedCv : null,
      coverFile: this.cover,
      screeningAnswers: this.screening?.answers(),
      screeningTemplateID: this.job?.screeningTemplateID ?? '',
    });
    if (this.drafts) {
      await this.drafts.close();
      const draftID = this.drafts.id();
      if (draftID) app.draftID = draftID;
    }
    const result = await apply(sdk, this.user, candidate, app, this.s, this.siteId);
    if (result.ok) {
      this.done = true;
      this.drafts?.forget();
      clearTimeout(this.saveTimer);
      clearLocal(this.siteId, this.jobId);
      clearApplyKeys(sdk);
      window.location.href = sitePath(this.s.thankYouPage, this.siteId);
      return;
    }
    this.busy(false);
    this.drafts?.reopen();
    this.saveNow();
    this.failed(result.reason, result.message);
  }
}

function showNote(root: HTMLElement, text: string): void {
  root.innerHTML = text ? `<p class="shm-ja26-unavailable">${esc(text)}</p>` : '';
  root.hidden = !text;
}

const PREVIEW_JOB: JobInfo = { jobID: 'preview', title: 'Senior Payroll Officer', location: 'Sydney, NSW', workType: 'Full time', screeningTemplateID: '', applicationURL: '', advertiser: '' };

export default async function jobApply2026(ctx: WidgetContext): Promise<void> {
  const element = ctx?.element as Destroyable | undefined;
  if (!element || typeof element.querySelector !== 'function') return;
  element.__shmJa26Destroy?.();

  const data = (ctx.data ?? {}) as DudaData & { siteId?: string; page?: unknown };
  const inEditor = Boolean(data.inEditor);
  const s = readSettings(data.config);
  const root = ensureRoot(element);
  root.hidden = false;
  const siteId = String(data.siteId ?? '');
  const jq = typeof ctx.$ === 'function' ? (ctx.$ as (el: Element) => unknown) : null;
  let form: JobApplyForm | null = null;
  let alive = true;
  element.__shmJa26Destroy = () => {
    alive = false;
    form?.destroy();
    root.innerHTML = '';
  };

  const sdk = (ctx.shazamme ?? (window as unknown as { shazamme?: unknown }).shazamme) as Sdk | undefined;
  if (inEditor) {
    form = new JobApplyForm(root, s, sdk ?? null, undefined, siteId, 'preview', PREVIEW_JOB, true, jq);
    form.mount();
    return;
  }
  if (!sdk) {
    console.error('[job-apply-2026] The Shazamme SDK did not load.');
    showNote(root, 'The application form could not load. Please refresh the page.');
    return;
  }

  try {
    await Promise.resolve(sdk.ready?.(siteId, data.page));
    const w = sdk.register?.(WIDGET_NAME, data, true);
    if (!alive) return;
    const jobId = jobIdFrom(window.location.href, s, sdk);
    if (!jobId) {
      showNote(root, 'No job is selected. Please choose a job to apply for.');
      return;
    }
    const job = await loadJob(sdk, jobId).catch(() => null);
    if (!alive) return;
    if (!job) {
      showNote(root, 'This job is no longer available.');
      return;
    }
    if (/^https?:\/\//i.test(job.applicationURL)) {
      window.location.href = job.applicationURL;
      return;
    }
    sdk.store('applicationURL', window.location.href);
    sdk.store('jobID', jobId);
    form = new JobApplyForm(root, s, sdk, w, siteId, jobId, job, false, jq);
    form.mount();
  } catch (err) {
    if (!alive) return;
    console.error('[job-apply-2026]', err);
    showNote(root, 'The application form could not load. Please refresh the page.');
  }
}
