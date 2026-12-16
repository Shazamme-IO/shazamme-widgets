// Shared test kit for the TruePink 2027 widgets: renders a content.hbs with a tiny Handlebars subset
// ({{key}}, {{#if}}{{else}}{{/if}}, {{#each list}}) the way Duda does, runs the built bundle, and checks
// that settings.json, the Duda AI prompts and the code read the same keys.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')).version as string;
type Ctx = Record<string, unknown>;

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"'`=]/g, (c) => `&#${c.charCodeAt(0)};`);
const truthy = (v: unknown) => (Array.isArray(v) ? v.length > 0 : !!v);

export function renderHbs(tpl: string, ctx: Ctx): string {
  let out = tpl.replace(/\{\{#each (\w+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, key: string, body: string) =>
    ((ctx[key] as Ctx[]) ?? []).map((item) => renderHbs(body, item)).join(''));
  const ifRe = /\{\{#if (\w+)\}\}((?:(?!\{\{#if)[\s\S])*?)(?:\{\{else\}\}((?:(?!\{\{#if)[\s\S])*?))?\{\{\/if\}\}/;
  while (ifRe.test(out)) out = out.replace(ifRe, (_, k: string, a: string, b = '') => (truthy(ctx[k]) ? a : b));
  return out.replace(/\{\{(\w+)\}\}/g, (_, k: string) => esc(ctx[k]));
}

export const read = (widget: string, file: string) => readFileSync(join(here, widget, file), 'utf8');
export const bundle = (widget: string) => readFileSync(join(here, '..', 'dist', widget, VERSION, 'widget.min.js'), 'utf8');

export async function mount(widget: string, config: Ctx, inEditor = false): Promise<HTMLElement> {
  const win = window as unknown as Record<string, any>;
  win.document.body.innerHTML = `<div id="widget">${renderHbs(read(widget, 'content.hbs'), config)}</div>`;
  delete win.ShazammeWidget;
  win.eval(bundle(widget).replace('"use strict";', ''));
  const element = win.document.getElementById('widget')!;
  await win.ShazammeWidget[widget]({ element, data: { config, inEditor }, $: undefined, shazamme: undefined });
  return element;
}

/** Keys the Content Editor prompts declare (top level and list item keys). */
export function promptKeys(widget: string): string[] {
  const files = readdirSync(join(here, widget)).filter((f) => /^duda-ai-prompt-.*\.md$/.test(f) && !/design/.test(f));
  return files.flatMap((f) => [...read(widget, f).matchAll(/\| key: (\w+) \|/g)].map((m) => m[1]));
}

export function settingsKeys(widget: string): string[] {
  const s = JSON.parse(read(widget, 'settings.json')) as { fields: Array<{ key: string; help?: string }> };
  return s.fields.map((f) => f.key);
}

export function codeKeys(widget: string): string[] {
  return [...new Set([...read(widget, 'index.ts').matchAll(/\bc\.(\w+)/g)].map((m) => m[1]))];
}

/** Every selector a Design Editor prompt names exists in the widget's CSS. */
export function designSelectorsMissing(widget: string): string[] {
  const css = ['duda-css.reference.css', 'duda-css.mobile.reference.css'].map((f) => read(widget, f)).join('\n');
  const design = readdirSync(join(here, widget)).filter((f) => /^duda-ai-prompt-.*design\.md$/.test(f)).map((f) => read(widget, f)).join('\n');
  const sels = [...design.matchAll(/selector: ([^|]+) \|/g)].map((m) => m[1].trim());
  return sels.filter((sel) => !sel.split(/[\s,]+/).filter(Boolean).every((part) => css.includes(part.replace(/:(hover|focus-visible)$/, ''))));
}

/** Several copies of a widget on one page, one bundle, each run with its own settings. */
export function mountMany(widget: string, configs: Ctx[]): { elements: HTMLElement[]; run: (i: number) => void } {
  const win = window as unknown as Record<string, any>;
  win.document.body.innerHTML = configs.map((c, i) => `<div id="w${i}">${renderHbs(read(widget, 'content.hbs'), c)}</div>`).join('');
  delete win.ShazammeWidget;
  win.eval(bundle(widget).replace('"use strict";', ''));
  const elements = configs.map((_, i) => win.document.getElementById(`w${i}`) as HTMLElement);
  const run = (i: number) => win.ShazammeWidget[widget]({ element: elements[i], data: { config: configs[i], inEditor: false } });
  configs.forEach((_, i) => run(i));
  return { elements, run };
}

/** Stub window.matchMedia so prefers-reduced-motion reports `reduce`. Returns a restore function. */
export function reducedMotion(on: boolean): () => void {
  const win = window as unknown as { matchMedia?: unknown };
  const before = win.matchMedia;
  win.matchMedia = (q: string) => ({ matches: on && q.includes('reduce'), media: q, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined });
  return () => { win.matchMedia = before; };
}
