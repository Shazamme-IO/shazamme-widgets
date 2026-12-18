// MCP Demo Panel: the Studio home "AI & MCP connectivity" prompt panel (section#ai .promptpanel). A dark
// card with the workspace label, the example prompt, a status line, a "Run concept demonstration" button and
// the disclaimer. Pressing the button writes the simulated steps into the status line one by one, as the
// Studio does; nothing is sent anywhere. All text is in the HTML tab. Reduced motion (or a step delay of 0)
// shows every step at once. Registered as window.ShazammeWidget["mcp-demo-panel"]. No SDK, no network calls.

import type { DudaData } from '../../core/config';
import { clampInt, text } from '../../core/site-jobs';

interface WidgetContext {
  element: HTMLElement;
  data?: DudaData;
}

export const DEFAULT_STEPS = [
  'Identify the engineering sector.',
  'Prepare page layout.',
  'Add a filtered job-feed placeholder.',
  'Concept ready for review.',
];

export interface Settings {
  label: string;
  prompt: string;
  readyText: string;
  buttonLabel: string;
  disclaimer: string;
  steps: string[];
  stepDelay: number;
}

export function readSettings(c: Record<string, unknown>): Settings {
  const lines = text(c.steps).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return {
    label: text(c.label) || 'Shazamme / AI workspace',
    prompt: text(c.prompt) || 'Create an engineering jobs landing page with our live vacancies.',
    readyText: text(c.readyText) || 'Ready to explore a simulated workflow.',
    buttonLabel: text(c.buttonLabel) || 'Run concept demonstration ↗',
    disclaimer: text(c.disclaimer) || 'Illustrative workflow. No live AI, ATS or website access.',
    steps: lines.length ? lines : DEFAULT_STEPS,
    stepDelay: clampInt(c.stepDelay, 500, 0, 3000),
  };
}

// The HTML tab already prints these; setting them as text again keeps an editor re-run in step and
// guarantees the copy is never parsed as HTML.
const TEXT_SLOTS: Array<[string, keyof Settings]> = [
  ['.shm-mcp-label', 'label'], ['.shm-mcp-prompt', 'prompt'], ['.shm-mcp-status', 'readyText'],
  ['.shm-mcp-run', 'buttonLabel'], ['.shm-mcp-disclaimer', 'disclaimer'],
];

export const stepLine = (s: string, i: number): string => `${String(i + 1).padStart(2, '0')} / ${s}`;

const teardowns = new WeakMap<HTMLElement, () => void>();

function prefersReduced(win: Window | null): boolean {
  return !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export default function mcpDemoPanel({ element, data }: WidgetContext): void {
  teardowns.get(element)?.();
  teardowns.delete(element);
  const root = element.querySelector<HTMLElement>('.shm-mcp');
  if (!root) return;
  const s = readSettings(data?.config ?? {});
  TEXT_SLOTS.forEach(([sel, key]) => {
    const el = root.querySelector<HTMLElement>(sel);
    if (el) el.textContent = s[key] as string;
  });
  const status = root.querySelector<HTMLElement>('.shm-mcp-status');
  const button = root.querySelector<HTMLButtonElement>('.shm-mcp-run');
  const win = root.ownerDocument.defaultView;
  let timers: number[] = [];
  const clear = () => { timers.forEach((t) => win?.clearTimeout(t)); timers = []; };

  const run = () => {
    if (!status || !win) return;
    clear();
    const delay = prefersReduced(win) ? 0 : s.stepDelay;
    if (!delay) {
      status.textContent = s.steps.map(stepLine).join('\n');
      return;
    }
    status.textContent = '';
    s.steps.forEach((step, i) => {
      timers.push(win.setTimeout(() => {
        status.textContent = (status.textContent ? `${status.textContent}\n` : '') + stepLine(step, i);
      }, i * delay));
    });
  };

  button?.addEventListener('click', run);
  teardowns.set(element, () => { clear(); button?.removeEventListener('click', run); });
  root.classList.add('is-ready');
}
