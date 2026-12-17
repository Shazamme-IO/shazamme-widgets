// @vitest-environment jsdom
// quick-nav was still pasted inline in the Shazamme editor, so every page that has it
// downloaded its own SDK copy (shazamme-1.0.2.min.js?_=<timestamp>, never cached) next
// to the shared one the ported widgets use. Ported, it must go through the shared
// loader and still render the signed-in / signed-out header links.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect, vi } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8')).version as string;
const BUNDLE = readFileSync(join(here, '..', '..', 'dist', 'quick-nav', VERSION, 'widget.min.js'), 'utf8');
const JQUERY = readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8');

// Trimmed from the live quick-nav template on nescoresource.com.
const PAGE = `
<div id="widget">
  <div class="uqlMainContainer" style="display: none">
    <a class="uqlItem uqlLoginBtn" data-href="loginURL">Login</a>
    <span class="uqlDivider"></span>
    <a class="uqlItem uqlRegisterBtn" data-href="registerURL">Register</a>
    <div class="uqlControlLinks uqlHideLink">
      <div class="uqlProfileContainer"><img class="uqprofilePic"><span class="uqlCandidateInfo"></span></div>
      <div class="uqlLoggedInItemsContainer uqlHideLink">
        <a data-user-role="candidate" href="/dashboard">Dashboard</a>
        <a data-user-role="client" href="/client">Client</a>
        <a class="uqlSignOut">Sign out</a>
      </div>
    </div>
  </div>
</div>`;

type Win = Record<string, any>;

async function mount(user: unknown, config: Record<string, unknown> = { registerURL: { href: '/register' }, loginURL: { href: '/login' } }, page = PAGE) {
  const win = window as unknown as Win;
  win.document.body.innerHTML = page;
  win.localStorage.clear();
  if (!win.jQuery) win.eval(JQUERY);
  const getScript = vi.spyOn(win.jQuery, 'getScript');

  const requested: string[] = [];
  win.__shazLoadScript = vi.fn((src: string) => {
    requested.push(src);
    return Promise.resolve();
  });

  const w = { sub: vi.fn(), pub: vi.fn() };
  win.__signOut = vi.fn(() => Promise.resolve());
  win.__loginReady = false;
  win.shazamme = {
    ready: vi.fn(() => Promise.resolve()),
    register: vi.fn(() => w),
    user: () => Promise.resolve(user),
    store: vi.fn(),
    bag: (key: string) => (key === 'login-dialog-ready' && win.__loginReady) || undefined,
    firebase: () => ({ signOut: (...args: unknown[]) => win.__signOut(...args) }),
  };

  delete win.ShazammeWidget;
  win.eval(BUNDLE);
  win.ShazammeWidget['quick-nav']({
    element: win.document.getElementById('widget')!,
    data: {
      config,
      inEditor: false,
      siteId: 's1',
      page: 'home',
      elementId: 'qn1',
    },
    $: win.jQuery,
    shazamme: win.shazamme,
  });

  await vi.waitFor(() => expect(win.shazamme.register).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 0));

  const $ = (s: string) => win.jQuery(s);
  return { win, requested, getScript, w, $ };
}

describe('quick-nav port', () => {
  it('loads the SDK through the shared loader, never its own cache-busted copy', async () => {
    const { requested, getScript } = await mount(null);

    expect(getScript).not.toHaveBeenCalled();
    expect(requested).toHaveLength(1);
    expect(requested[0]).toMatch(/^https:\/\/sdk\.shazamme\.io\/js\/shazamme-1\.0\.\d+\.min\.js$/);
  });

  it('registers as quick-nav once the SDK is ready', async () => {
    const { win } = await mount(null);

    expect(win.shazamme.ready).toHaveBeenCalledWith('s1', 'home');
    expect(win.shazamme.register).toHaveBeenCalledWith('quick-nav', expect.objectContaining({ siteId: 's1' }));
  });

  it('shows the login and register links to a signed-out visitor', async () => {
    const { $ } = await mount(null);

    expect($('.uqlMainContainer').css('display')).not.toBe('none');
    expect($('.uqlLoginBtn').hasClass('uqlHideLink')).toBe(false);
    expect($('.uqlControlLinks').hasClass('uqlHideLink')).toBe(true);
  });

  it('swaps to the profile menu for a verified candidate', async () => {
    const { $ } = await mount({ isVerified: true, firstName: 'Ada', is: ['candidate'] });

    expect($('.uqlLoginBtn').hasClass('uqlHideLink')).toBe(true);
    expect($('.uqlControlLinks').hasClass('uqlHideLink')).toBe(false);
    expect($('.uqlCandidateInfo').text()).toContain('Ada');
    expect($('[data-user-role=candidate]').css('display')).not.toBe('none');
    expect($('[data-user-role=client]').css('display')).toBe('none');
  });

  // jsdom never loads images, so an onerror handler cannot fire here: the guard is that
  // no element is created and the name comes through as text.
  it.each([
    ['raw markup', '<img src=x onerror="alert(1)">', '<img src=x onerror="alert(1)">'],
    ['entity-encoded markup', '&lt;img src=x onerror="alert(1)"&gt;', '<img src=x onerror="alert(1)">'],
  ])('renders a %s first name as text, never as HTML', async (_, firstName, shown) => {
    const { $ } = await mount({ isVerified: true, firstName, is: [] });

    expect($('.uqlCandidateInfo img')).toHaveLength(0);
    expect($('.uqlCandidateInfo').text()).toContain(shown);
    expect($('.uqlCandidateInfo .boardy-caret')).toHaveLength(1);
  });

  it.each([
    ['O&#39;Brien', "O'Brien"],
    ['Fran&ccedil;ois', 'François'],
  ])('decodes an ATS entity-encoded name %s', async (firstName, shown) => {
    const { $ } = await mount({ isVerified: true, firstName, is: [] });

    expect($('.uqlCandidateInfo').text().trim()).toBe(shown);
  });

  it('renders a cached first name as text on the fast path before the SDK answers', () => {
    const win = window as unknown as Win;
    const cached = { greeting: '&lt;img src=x&gt; O&#39;Brien', is: [], ttl: new Date(Date.now() + 60_000), photo: '' };
    win.document.body.innerHTML = PAGE;
    if (!win.jQuery) win.eval(JQUERY);
    win.localStorage.setItem('qn1', btoa(unescape(encodeURIComponent(JSON.stringify(cached)))));
    win.__shazLoadScript = vi.fn(() => new Promise<void>(() => {}));
    delete win.ShazammeWidget;
    win.eval(BUNDLE);
    win.ShazammeWidget['quick-nav']({
      element: win.document.getElementById('widget')!,
      data: { config: {}, inEditor: false, siteId: 's1', page: 'home', elementId: 'qn1' },
      $: win.jQuery,
      shazamme: {},
    });

    expect(win.jQuery('.uqlCandidateInfo img')).toHaveLength(0);
    expect(win.jQuery('.uqlCandidateInfo').text().trim()).toBe("<img src=x> O'Brien");
    expect(win.jQuery('.uqlControlLinks').hasClass('uqlHideLink')).toBe(false);
  });

  it('wires the configured links onto the template', async () => {
    const { $ } = await mount(null);

    expect($('.uqlRegisterBtn').attr('href')).toBe('/register');
    expect($('.uqlLoginBtn').attr('href')).toBe('/login');
  });

  // The widget HTML renders Duda's link setting as text, or empty on the mobile widget.
  describe('Register button href when the template renders the link itself', () => {
    const STRINGIFIED =
      '{value=register, label=, type=page, href=/register, raw_url=/site/d4aff204/register?nee=true&ed=true&preview=true}';
    const templated = (href: string) =>
      PAGE.replace('<a class="uqlItem uqlRegisterBtn" data-href="registerURL">', `<a class="uqlItem uqlRegisterBtn" href="${href}">`);

    it('replaces a stringified link object with the link href (desktop, HTTP 400)', async () => {
      const { $ } = await mount(null, { registerURL: { href: '/register', raw_url: '/site/x/register?preview=true' } }, templated(STRINGIFIED));

      expect($('.uqlRegisterBtn').attr('href')).toBe('/register');
    });

    it('falls back to /register when the link setting is empty (mobile, went home)', async () => {
      const { $ } = await mount(null, {}, templated(''));

      expect($('.uqlRegisterBtn').attr('href')).toBe('/register');
    });

    it.each([
      ['a plain string', '/join', '/join'],
      ['a stringified link object', STRINGIFIED, '/register'],
      ['an object with a blank href', { href: '  ' }, '/register'],
      ['a stringified link object with no href', '{value=register, label=, type=page}', '/register'],
    ])('reads %s', async (_, registerURL, expected) => {
      const { $ } = await mount(null, { registerURL }, templated(STRINGIFIED));

      expect($('.uqlRegisterBtn').attr('href')).toBe(expected);
    });

    it('still wires a string link on a data-href element', async () => {
      const { $ } = await mount(null, { registerURL: '/join', loginURL: { href: '/login' } });

      expect($('.uqlRegisterBtn').attr('href')).toBe('/join');
      expect($('.uqlLoginBtn').attr('href')).toBe('/login');
    });

    it.each([
      ['an object with an empty href', { href: '' }],
      ['a stringified link object with no href', '{value=login, label=, type=page}'],
    ])('keeps a rendered data-href link when the setting is %s', async (_, loginURL) => {
      const page = PAGE.replace('<a class="uqlItem uqlLoginBtn" data-href="loginURL">', '<a class="uqlItem uqlLoginBtn" data-href="loginURL" href="/kept">');
      const { $ } = await mount(null, { loginURL }, page);

      expect($('.uqlLoginBtn').attr('href')).toBe('/kept');
    });
  });

  // Duda renders the header a second time inside the hamburger menu. Handlers bound to the
  // original element never reach a copy, so the menu clicks go through the document.
  describe('menu clicks on a copy of the header (mobile hamburger menu)', () => {
    const SIGNED_IN = { isVerified: true, firstName: 'Ada', is: ['candidate'] };

    // A copy made by cloning the markup carries no jQuery handlers, like Duda's menu copy.
    function addMenuCopy(win: Win) {
      const copy = win.document.getElementById('widget')!.cloneNode(true) as HTMLElement;
      copy.id = 'menu-copy';
      win.document.body.appendChild(copy);

      return win.jQuery(copy);
    }

    it('signs out from the Signout link on a copy and shows the signed-out links on every copy', async () => {
      const { win, $ } = await mount(SIGNED_IN);
      const copy = addMenuCopy(win);

      copy.find('.uqlSignOut')[0].click();

      expect(win.__signOut).toHaveBeenCalledTimes(1);
      await vi.waitFor(() => expect($('.uqlControlLinks').filter('.uqlHideLink')).toHaveLength(2));
      expect($('.uqlLoginBtn').filter('.uqlHideLink')).toHaveLength(0);
      expect($('.uqlLoggedInItemsContainer').filter('.uqlHideLink')).toHaveLength(2);
    });

    it('signs out once from the original header too', async () => {
      const { win, $ } = await mount(SIGNED_IN);

      $('#widget .uqlSignOut')[0].click();

      expect(win.__signOut).toHaveBeenCalledTimes(1);
    });

    it('signs out once when the page holds several quick-nav instances', async () => {
      const { win } = await mount(SIGNED_IN);
      const copy = addMenuCopy(win);

      win.ShazammeWidget['quick-nav']({
        element: copy[0],
        data: { config: {}, inEditor: false, siteId: 's1', page: 'home', elementId: 'qn2' },
        $: win.jQuery,
        shazamme: win.shazamme,
      });
      await vi.waitFor(() => expect(win.shazamme.register).toHaveBeenCalledTimes(2));
      await new Promise((r) => setTimeout(r, 0));

      copy.find('.uqlSignOut')[0].click();

      expect(win.__signOut).toHaveBeenCalledTimes(1);
    });

    it('still signs out when the menu stops the click from bubbling', async () => {
      const { win } = await mount(SIGNED_IN);
      const copy = addMenuCopy(win);
      copy[0].addEventListener('click', (e: Event) => e.stopPropagation());

      copy.find('.uqlSignOut')[0].click();

      expect(win.__signOut).toHaveBeenCalledTimes(1);
    });

    it('keeps the signed-in links and logs when sign out fails', async () => {
      const { win, $ } = await mount(SIGNED_IN);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      win.__signOut = vi.fn(() => Promise.reject(new Error('offline')));

      $('#widget .uqlSignOut')[0].click();

      await vi.waitFor(() => expect(error).toHaveBeenCalled());
      expect($('.uqlControlLinks').hasClass('uqlHideLink')).toBe(false);
      error.mockRestore();
    });

    it('logs and keeps the signed-in links when the SDK throws while signing out', async () => {
      const { win, $ } = await mount(SIGNED_IN);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      win.__signOut = vi.fn(() => { throw new Error('sdk not ready'); });

      $('#widget .uqlSignOut')[0].click();

      await vi.waitFor(() => expect(error).toHaveBeenCalled());
      expect($('.uqlControlLinks').hasClass('uqlHideLink')).toBe(false);
      error.mockRestore();
    });

    it('opens the account dropdown of the copy that was tapped, not the others', async () => {
      const { win, $ } = await mount(SIGNED_IN);
      const copy = addMenuCopy(win);

      copy.find('.uqlProfileContainer')[0].click();

      expect(copy.find('.uqlLoggedInItemsContainer').hasClass('uqlHideLink')).toBe(false);
      expect($('#widget .uqlLoggedInItemsContainer').hasClass('uqlHideLink')).toBe(true);

      copy.find('.uqlProfileContainer')[0].click();

      expect(copy.find('.uqlLoggedInItemsContainer').hasClass('uqlHideLink')).toBe(true);
    });

    // The hamburger drawer is a stack of sections that are each a stacking context, so sections drawn
    // after the one holding the dropdown cover its lower part and swallow the tap on Signout.
    describe('dropdown covered by a later drawer section', () => {
      function coverDropdown(win: Win, copy: any, covered: () => boolean) {
        const section = win.document.createElement('div');
        section.id = 'later-section';
        win.document.body.appendChild(section);

        const signOut = copy.find('.uqlSignOut')[0] as HTMLElement;
        signOut.getBoundingClientRect = () => ({ left: 10, top: 20, width: 100, height: 20 }) as DOMRect;
        win.document.elementFromPoint = () => (covered() ? section : signOut);

        copy.css('position', 'relative');
        copy.parent().css('position', 'relative');
      }

      it('raises the copy above the later section while the dropdown is open and restores it on close', async () => {
        const { win } = await mount(SIGNED_IN);
        const copy = addMenuCopy(win);
        coverDropdown(win, copy, () => true);

        copy.find('.uqlProfileContainer')[0].click();

        expect((copy[0] as HTMLElement).style.zIndex).toBe('100');

        copy.find('.uqlProfileContainer')[0].click();

        expect((copy[0] as HTMLElement).style.zIndex).toBe('');
        expect(copy[0].hasAttribute('data-uql-lifted')).toBe(false);
      });

      it('restores the original z-index when it had one', async () => {
        const { win } = await mount(SIGNED_IN);
        const copy = addMenuCopy(win);
        coverDropdown(win, copy, () => true);
        (copy[0] as HTMLElement).style.zIndex = '5';

        copy.find('.uqlProfileContainer')[0].click();
        copy.find('.uqlProfileContainer')[0].click();

        expect((copy[0] as HTMLElement).style.zIndex).toBe('5');
      });

      it('leaves the layering alone when the dropdown is not covered', async () => {
        const { win } = await mount(SIGNED_IN);
        const copy = addMenuCopy(win);
        coverDropdown(win, copy, () => false);

        copy.find('.uqlProfileContainer')[0].click();

        expect((copy[0] as HTMLElement).style.zIndex).toBe('');
        expect(copy[0].hasAttribute('data-uql-lifted')).toBe(false);
      });

      it('restores the layering when the visitor signs out', async () => {
        const { win } = await mount(SIGNED_IN);
        const copy = addMenuCopy(win);
        coverDropdown(win, copy, () => true);

        copy.find('.uqlProfileContainer')[0].click();
        copy.find('.uqlSignOut')[0].click();

        await vi.waitFor(() => expect(copy[0].hasAttribute('data-uql-lifted')).toBe(false));
        expect((copy[0] as HTMLElement).style.zIndex).toBe('');
      });
    });

    it('opens the login dialog from a copy once the dialog is ready', async () => {
      const { win, w } = await mount(null, { loginURL: { href: '/login' }, loginDialogTitle: 'Welcome back' });
      const copy = addMenuCopy(win);
      win.__loginReady = true;
      const click = new win.MouseEvent('click', { bubbles: true, cancelable: true });

      copy.find('.uqlLoginBtn')[0].dispatchEvent(click);

      expect(w.pub).toHaveBeenCalledWith('login-dialog-show', { title: 'Welcome back' });
      expect(click.defaultPrevented).toBe(true);
    });

    it('lets the login link navigate while the dialog is not ready', async () => {
      const { win, w } = await mount(null);
      const copy = addMenuCopy(win);
      const click = new win.MouseEvent('click', { bubbles: true, cancelable: true });
      let preventedBeforeNavigation = true;
      // jsdom cannot navigate: record the state the link would navigate with, then stop it.
      copy.find('.uqlLoginBtn')[0].addEventListener('click', (e: Event) => {
        preventedBeforeNavigation = e.defaultPrevented;
        e.preventDefault();
      });

      copy.find('.uqlLoginBtn')[0].dispatchEvent(click);

      expect(w.pub).not.toHaveBeenCalled();
      expect(preventedBeforeNavigation).toBe(false);
    });
  });

  it('listens for sign-in from the login dialog', async () => {
    const { w } = await mount(null);

    expect(w.sub).toHaveBeenCalledWith('site-auth', expect.any(Function));
  });
});
