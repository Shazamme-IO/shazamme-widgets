// Responsive QA probe entry. Site Configuration calls shazQaProbe() on load; unless every activation check
// passes this does nothing at all (no DOM, no console, no network). See the README section "Responsive QA probe".
import { doneMessage } from './qa-limits';
import { parsePayload, QA_HASH_PREFIX } from './qa-payload';
import { defaultEnv, runProbe } from './qa-runner';

const FRAME_FLAG = 'shz_qa_frame';

export function shazQaProbe(win: Window = window): boolean {
  const loc = win.location;
  if (!loc.hash.startsWith(QA_HASH_PREFIX)) return false;
  if (new URLSearchParams(loc.search).get(FRAME_FLAG) === '1') return false;
  const opener = win.opener as Window | null;
  if (!opener || opener === win) return false;
  const payload = parsePayload(loc.hash, { origin: loc.origin, pathname: loc.pathname });
  if (!payload) return false;

  // The token must not stay in the address bar or history.
  win.history.replaceState(null, '', loc.pathname + loc.search);

  const start = () => {
    runProbe(payload, defaultEnv(win, opener)).catch(() => {
      try {
        opener.postMessage(doneMessage(payload, ['probe crashed']), payload.origin);
      } catch {
        // opener gone; nothing to report to
      }
    });
  };
  if (win.document.body) start();
  else win.document.addEventListener('DOMContentLoaded', start, { once: true });
  return true;
}
