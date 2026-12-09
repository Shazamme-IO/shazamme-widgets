// The candidate's side of an incomplete application, v2 sites only: every change is saved in
// this browser, so a candidate who leaves and comes back (or reloads, or loses signal) finds
// the form as they left it, CV included when it fits. The recruiter's side is v2-draft.ts.

import { hasContent, stateFromStored, type FormState } from './form';
import type { CvFile } from './cv';

export const LOCAL_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_STORED_CV = 1_500_000;

export interface LocalDraft {
  savedAt: number;
  state: FormState;
  cv: CvFile | null;
}

export const draftKey = (siteId: string, jobId: string) => `shm-ja26-draft:${siteId}:${jobId}`;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadLocal(siteId: string, jobId: string, now = Date.now()): LocalDraft | null {
  const store = storage();
  try {
    const raw = store?.getItem(draftKey(siteId, jobId));
    if (!raw) return null;
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (d.v !== 1 || typeof d.savedAt !== 'number' || now - d.savedAt > LOCAL_TTL_MS) {
      store?.removeItem(draftKey(siteId, jobId));
      return null;
    }
    const cv = d.cv as Record<string, unknown> | null;
    const validCv = cv && typeof cv.name === 'string' && typeof cv.base64 === 'string' && /^[A-Za-z0-9+/=]*$/.test(cv.base64)
      ? { name: cv.name.slice(0, 120), base64: cv.base64, size: Number(cv.size) || 0 }
      : null;
    return {
      savedAt: d.savedAt,
      state: stateFromStored(d.state),
      cv: validCv,
    };
  } catch {
    return null;
  }
}

/** Saves the draft; the CV is kept too when it is small enough to fit in browser storage. */
export function saveLocal(siteId: string, jobId: string, draft: Omit<LocalDraft, 'savedAt'>, now = Date.now()): void {
  const store = storage();
  if (!store || (!hasContent(draft.state) && !draft.cv)) return;
  const cv = draft.cv && draft.cv.base64.length <= MAX_STORED_CV ? draft.cv : null;
  const write = (withCv: CvFile | null) => store.setItem(draftKey(siteId, jobId), JSON.stringify({ v: 1, savedAt: now, state: draft.state, cv: withCv }));
  try {
    write(cv);
  } catch {
    try { write(null); } catch { /* storage full or blocked: the form still works */ }
  }
}

export function clearLocal(siteId: string, jobId: string): void {
  try { storage()?.removeItem(draftKey(siteId, jobId)); } catch { /* nothing to clear */ }
}
