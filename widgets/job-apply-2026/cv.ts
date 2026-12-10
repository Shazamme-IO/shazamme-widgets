// Reading the chosen CV file and asking shazamme-widgets-api to read it.
// The file itself is what gets attached to the application; reading it is only a shortcut
// to fill the form, so every failure here leaves the candidate with a working form.

import type { ParsedCv } from './form';

export interface CvFile {
  name: string;
  /** Base64 of the file bytes, the same encoding the old form sent (btoa of a binary string). */
  base64: string;
  size: number;
}

/** The API refuses bodies over 4.5MB, so files over 3MB are attached but not read. */
export const MAX_READ_BYTES = 3 * 1024 * 1024;
const PARSE_TIMEOUT_MS = 35_000;
const BLOCKED_MIME = ['video/', 'audio/'];
const IMAGE_TYPES = ['png', 'jpg', 'jpeg', 'webp'];

export const extensionOf = (name: string): string => /\.([a-z0-9]+)$/i.exec(name.trim())?.[1]?.toLowerCase() ?? '';

export type FileProblem = 'type' | 'size' | null;

export function checkFile(file: { name: string; size: number; type?: string }, allowed: string[], maxMb: number): FileProblem {
  const ext = extensionOf(file.name);
  const mime = (file.type ?? '').toLowerCase();
  if (!ext || !allowed.includes(ext) || BLOCKED_MIME.some((p) => mime.startsWith(p))) return 'type';
  if (mime.startsWith('image/') && !IMAGE_TYPES.includes(ext)) return 'type';
  if (file.size > maxMb * 1024 * 1024) return 'size';
  return null;
}

/** The same clean-up the old form applied to uploaded file names. */
export const safeFileName = (name: string): string => name.replace(/[^a-z0-9-_.]/gi, '-').replace(/-{2,}/g, '-').slice(-120);

export function readFile(file: File): Promise<CvFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result ?? '');
      const comma = url.indexOf(',');
      resolve({ name: safeFileName(file.name), base64: comma >= 0 ? url.slice(comma + 1) : '', size: file.size });
    };
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read'));
    reader.readAsDataURL(file);
  });
}

export function canRead(cv: CvFile): boolean {
  return cv.size <= MAX_READ_BYTES && ['pdf', 'docx', 'doc', 'rtf', 'txt', 'odt', ...IMAGE_TYPES].includes(extensionOf(cv.name));
}

export async function parseCv(apiBase: string, siteId: string, cv: CvFile, f: typeof fetch = fetch): Promise<Partial<ParsedCv>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PARSE_TIMEOUT_MS);
  try {
    const res = await f(`${apiBase}/api/cv-parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteId, fileName: cv.name, contentBase64: cv.base64 }),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as { fields?: Partial<ParsedCv>; error?: string };
    if (!res.ok || !body.fields) throw new Error(body.error || `CV reading failed (${res.status})`);
    return body.fields;
  } finally {
    clearTimeout(timer);
  }
}
