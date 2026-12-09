// Incomplete applications on v2 sites, the recruiter's side of the abandoned cart.
// Same contract as the Application Form's draft saver (shazamme-widgets PR #98, backend
// Shazamme-backend#367): once there is a valid email the form is saved with
// "Save Draft Application", files only when they change, and the real Apply Job carries the
// same draftID so the backend completes the draft. The v2 admin lists the rest as
// Incomplete Applications. Never on 1.x (PHP/Vinyl) sites, never in the editor.

export const V2_DRAFT_DELAY_MS = 1500;

interface DraftSdk {
  uuid(): string;
  store(key: string, value?: unknown): unknown;
  submit(payload: Record<string, unknown>): Promise<{ status?: boolean; message?: string } | undefined>;
}

export interface DraftForm {
  candidate: Record<string, unknown>;
  application: Record<string, unknown>;
  files: { resume?: { name: string; content: string } | null; cover?: { name: string; content: string } | null };
}

/**
 * The SDK's own rule (shazamme.js isV2Site): a v2 site's API is not Vinyl's shazamme.io.
 * v2 sites still run SDK 1.x, so the SDK version can't tell them apart.
 */
export function isV2(site: { ApiUrl?: unknown } | null | undefined): boolean {
  const api = typeof site?.ApiUrl === 'string' ? site.ApiUrl : '';
  return api !== '' && !/^https:\/\/(staging\.)?shazamme\.io\/?$/.test(api);
}

export interface V2Drafts {
  id(): string | null;
  schedule(): void;
  flush(): Promise<void>;
  close(): Promise<void>;
  reopen(): void;
  forget(): void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNKNOWN = '\u0000unknown';

export function v2Drafts(sdk: DraftSdk, siteId: string, jobId: string, collect: () => DraftForm, delay = V2_DRAFT_DELAY_MS): V2Drafts {
  const key = `applicationDraft:${jobId}`;
  const stored = sdk.store(key);
  let draftID: string | null = typeof stored === 'string' && stored ? stored : null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> = Promise.resolve();
  let closed = false;
  let sentFiles: Record<string, string | null> = {};

  const send = (): Promise<void> => {
    timer = null;
    if (closed) return inFlight;
    let body: Record<string, unknown>;
    let sending: Record<string, string | null>;
    try {
      const form = collect();
      if (!EMAIL.test(String(form.candidate.eMail ?? ''))) return inFlight;
      if (!draftID) {
        draftID = sdk.uuid();
        sdk.store(key, draftID);
      }
      const application: Record<string, unknown> = { ...form.application, jobID: jobId };
      sending = {};
      const slots: [keyof DraftForm['files'], string, string, string][] = [
        ['resume', 'resumeFile', 'resumeFileName', 'resumeRemoved'],
        ['cover', 'coverLetterFile', 'coverLetterFileName', 'coverLetterRemoved'],
      ];
      for (const [slot, content, name, removed] of slots) {
        const f = form.files[slot];
        if (f?.content) {
          if (sentFiles[slot] === f.content) continue;
          application[content] = f.content;
          application[name] = f.name;
          sending[slot] = f.content;
        } else if (sentFiles[slot]) {
          application[removed] = true;
          sending[slot] = null;
        }
      }
      body = { action: 'Save Draft Application', dudaSiteID: siteId, draftID, application, candidate: form.candidate };
    } catch (err) {
      console.warn('[job-apply-2026] draft not saved', err);
      return inFlight;
    }
    // Recorded as sent when queued; if the save fails the slot is marked unknown and resent.
    sentFiles = { ...sentFiles, ...sending };
    inFlight = inFlight
      .then(() => sdk.submit(body))
      .then((r) => {
        if (r && r.status === false) throw new Error(r.message || 'Save Draft Application returned status false');
      })
      .catch((err) => {
        for (const k of Object.keys(sending)) sentFiles = { ...sentFiles, [k]: UNKNOWN };
        console.warn('[job-apply-2026] draft not saved', err instanceof Error ? err.message : err);
      });
    return inFlight;
  };

  return {
    id: () => draftID,
    schedule() {
      if (closed) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(send, delay);
    },
    flush() {
      if (!timer) return inFlight;
      clearTimeout(timer);
      return send();
    },
    // Before the real Apply Job: a pending save goes first, then no more may start.
    close() {
      if (timer) {
        clearTimeout(timer);
        void send();
      }
      closed = true;
      return inFlight;
    },
    // The apply failed and the form is still open: keep saving, starting with what changed.
    reopen() {
      closed = false;
      this.schedule();
    },
    forget() {
      if (timer) clearTimeout(timer);
      timer = null;
      sdk.store(key, null);
      draftID = null;
      sentFiles = {};
    },
  };
}
