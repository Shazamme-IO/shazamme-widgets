// @vitest-environment jsdom
// MW Migration #429: the per-alert email on/off icon on the candidate dashboard did nothing. The
// alert row's icon was written with an unclosed class attribute (so it never became a control) and
// the only handler listened for an input[type=checkbox] that was never rendered. The icon must now
// reflect each alert's own state and send Edit Job Alerts with isNeedAlert for that alert only.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'candidate-profile', VERSION, 'widget.min.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');

const PAGE = `
<div id="widget">
  <div class="main-content" style="display:none">
    <div data-rel="collection-alert" id="overview"></div>
    <div data-rel="collection-alert" id="tab"></div>
  </div>
</div>`;

const ALERT_ON = { candidateSearchID: 'a-1', candidateID: 'cand-1', searchName: 'Plumber', keyword: 'roof', isNeedAlert: true, changedOn: '2026-12-01T00:00:00Z', meta: null };
const ALERT_OFF = { candidateSearchID: 'a-2', candidateID: 'cand-1', searchName: 'Welder', keyword: 'tig', isNeedAlert: false, changedOn: '2026-12-02T00:00:00Z', meta: null };

type Win = Record<string, any>;

async function mount(editAnswer: unknown | (() => Promise<unknown>) = { status: true, response: {} }, alerts: unknown[] = [ALERT_ON, ALERT_OFF], config: Record<string, unknown> = {}) {
  const win = window as unknown as Win;
  win.document.body.innerHTML = PAGE;
  win.localStorage.clear();
  if (!win.jQuery) win.eval(JQUERY);
  win.__shazLoadScript = vi.fn(() => Promise.resolve());

  const w = { sub: vi.fn(), unsub: vi.fn(), pub: vi.fn(), config: () => Promise.resolve({}), bag: () => undefined };
  const calls: Record<string, any>[] = [];
  const submit = vi.fn((req: Record<string, any>) => {
    calls.push(req);
    switch (req.action) {
      case 'Get Job Alerts': return Promise.resolve({ status: true, response: { items: structuredClone(alerts) } });
      case 'Delete Job Alert': return Promise.resolve({ status: true, response: {} });
      case 'Get Saved Jobs':
      case 'Get Job Applications': return Promise.resolve({ status: true, response: { items: [] } });
      case 'Edit Job Alerts': return typeof editAnswer === 'function' ? (editAnswer as () => Promise<unknown>)() : Promise.resolve(editAnswer);
      default: return new Promise(() => {});
    }
  });

  win.shazamme = {
    ready: vi.fn(() => Promise.resolve()),
    register: vi.fn(() => w),
    user: vi.fn(() => Promise.resolve({ candidate: { candidateID: 'cand-1', isValidated: true, firstName: 'Ada' }, candidateID: 'cand-1' })),
    sub: vi.fn(),
    pub: vi.fn(),
    message: { auth: 'site-auth' },
    site: () => Promise.resolve({ siteID: 'site-1' }),
    submit,
    fetch: () => Promise.resolve([]),
    firebase: () => ({}),
    bag: () => undefined,
  };
  win.firebase = { auth: () => ({ currentUser: null, onAuthStateChanged: vi.fn() }) };

  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['candidate-profile']({
    element: win.document.getElementById('widget')!,
    data: { config, inEditor: false, siteId: 's1', page: 'dashboard', locale: 'en' },
    $: win.jQuery,
    shazamme: win.shazamme,
  });

  const $ = (s: string) => win.jQuery(s);
  await vi.waitFor(() => expect($('#tab [data-rel=item-job-alert]')).toHaveLength(2));
  const edits = () => calls.filter((c) => c.action === 'Edit Job Alerts');
  const toggle = (collection: string, id: string) => $(`${collection} [data-id=${id}] [data-rel=button-toggle]`);
  return { $, edits, toggle };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('candidate-profile job alert on/off toggle (#429)', () => {
  it('shows each alert in its own real state', async () => {
    const { toggle } = await mount();

    expect(toggle('#tab', 'a-1').hasClass('fa-check-square')).toBe(true);
    expect(toggle('#tab', 'a-1').attr('aria-checked')).toBe('true');
    expect(toggle('#tab', 'a-2').hasClass('fa-check-square')).toBe(false);
    expect(toggle('#tab', 'a-2').hasClass('fa-square')).toBe(true);
    expect(toggle('#tab', 'a-2').attr('aria-checked')).toBe('false');
  });

  it('keeps the edit and delete icons separate from the toggle', async () => {
    const { $ } = await mount();

    const row = $('#tab [data-id=a-2]');
    expect(row.find('[data-rel=button-edit]')).toHaveLength(1);
    expect(row.find('[data-rel=button-delete]')).toHaveLength(1);
    expect(row.find('[data-rel=button-toggle]')).toHaveLength(1);
  });

  it('switches only the clicked alert on, sending isNeedAlert and the rest of the alert', async () => {
    const { toggle, edits } = await mount();

    toggle('#tab', 'a-2')[0].click();

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    expect(edits()[0]).toMatchObject({ action: 'Edit Job Alerts', candidateSearchID: 'a-2', candidateID: 'cand-1', searchName: 'Welder', keyword: 'tig', isNeedAlert: true });
    expect(toggle('#tab', 'a-2').hasClass('fa-check-square')).toBe(true);
    expect(toggle('#tab', 'a-1').hasClass('fa-check-square')).toBe(true);
  });

  it('switches an alert off and keeps the Overview and tab copies in step', async () => {
    const { toggle, edits } = await mount();

    toggle('#overview', 'a-1')[0].click();

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    expect(edits()[0]).toMatchObject({ candidateSearchID: 'a-1', isNeedAlert: false });
    expect(toggle('#overview', 'a-1').hasClass('fa-square')).toBe(true);
    expect(toggle('#tab', 'a-1').hasClass('fa-square')).toBe(true);
    expect(toggle('#tab', 'a-1').attr('aria-checked')).toBe('false');
  });

  it('toggles from the keyboard', async () => {
    const { toggle, edits } = await mount();

    toggle('#tab', 'a-2')[0].dispatchEvent(new (window as unknown as Win).KeyboardEvent('keydown', { key: ' ', bubbles: true }));

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    expect(edits()[0]).toMatchObject({ candidateSearchID: 'a-2', isNeedAlert: true });
  });

  it('puts the icon back when the request is refused', async () => {
    const { toggle, edits } = await mount({ status: false, response: 'Job alert not found' });

    toggle('#tab', 'a-2')[0].click();

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    await vi.waitFor(() => expect(toggle('#tab', 'a-2').hasClass('fa-check-square')).toBe(false));
    expect(toggle('#overview', 'a-2').attr('aria-checked')).toBe('false');
  });

  it('puts the icon back when the request fails', async () => {
    const { toggle, edits } = await mount(() => Promise.reject(new Error('network')));

    toggle('#tab', 'a-1')[0].click();

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    await vi.waitFor(() => expect(toggle('#tab', 'a-1').hasClass('fa-check-square')).toBe(true));
  });

  it('ignores a second click while the first is still saving', async () => {
    let finish: (v: unknown) => void = () => {};
    const { toggle, edits } = await mount(() => new Promise((r) => { finish = r; }));

    toggle('#tab', 'a-2')[0].click();
    toggle('#tab', 'a-2')[0].click();
    finish({ status: true, response: {} });
    await flush();

    expect(edits()).toHaveLength(1);
  });

  it('logs a refused save instead of swallowing it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { toggle, edits } = await mount({ status: false, response: 'Job alert not found' });

    toggle('#tab', 'a-2')[0].click();

    await vi.waitFor(() => expect(edits()).toHaveLength(1));
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith('Job alert on/off was not saved', 'a-2', expect.any(Error)));
    error.mockRestore();
  });

  it('keeps a configured label from breaking the icon markup', async () => {
    const { toggle } = await mount(undefined, undefined, { AlertEmailsLabel: 'Email me" onmouseover="x' });

    expect(toggle('#tab', 'a-1')).toHaveLength(1);
    expect(toggle('#tab', 'a-1').attr('title')).toBe('Email me" onmouseover="x');
    expect(toggle('#tab', 'a-1').attr('onmouseover')).toBeUndefined();
  });

  it('removes both copies of a deleted alert', async () => {
    const { $ } = await mount();

    $('#overview [data-id=a-1] [data-rel=button-delete]')[0].click();

    await vi.waitFor(() => expect($('[data-id=a-1]')).toHaveLength(0));
    expect($('[data-id=a-2]')).toHaveLength(2);
  });

  it('reads Vinyl style 0/1 flags', async () => {
    const { toggle } = await mount(undefined, [{ ...ALERT_ON, isNeedAlert: 1 }, { ...ALERT_OFF, isNeedAlert: 0 }]);

    expect(toggle('#tab', 'a-1').hasClass('fa-check-square')).toBe(true);
    expect(toggle('#tab', 'a-2').hasClass('fa-check-square')).toBe(false);
  });
});
