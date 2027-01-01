// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { cleanHref, glueArrow, mediaUrl, wireMotion } from './motion';
import { safeUrl } from './site-jobs';

function setReduced(matches: boolean) {
  const listeners: Array<() => void> = [];
  const mq = { matches, addEventListener: (_: string, f: () => void) => listeners.push(f), removeEventListener: () => undefined };
  (window as unknown as { matchMedia: unknown }).matchMedia = () => mq;
  return { mq, fire: (m: boolean) => { mq.matches = m; listeners.forEach((f) => f()); } };
}

describe('wireMotion', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="r"><button></button></div>'; });

  it('starts playing, and the button pauses and resumes with aria-pressed and the label', () => {
    setReduced(false);
    const root = document.getElementById('r')!;
    const button = root.querySelector('button')!;
    const m = wireMotion({ root, button, pauseLabel: 'Pause', resumeLabel: 'Resume' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.textContent).toBe('Pause');
    button.click();
    expect(m.isPaused()).toBe(true);
    expect(root.classList.contains('is-paused')).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toBe('Resume');
    m.teardown();
    button.click();
    expect(m.isPaused()).toBe(true);
  });

  it('starts paused under reduced motion and marks a visitor resume', () => {
    const rm = setReduced(true);
    const root = document.getElementById('r')!;
    const button = root.querySelector('button')!;
    const m = wireMotion({ root, button, pauseLabel: 'Pause', resumeLabel: 'Resume' });
    expect(m.isPaused()).toBe(true);
    button.click();
    expect(root.classList.contains('is-resumed')).toBe(true);
    rm.fire(false);
    expect(m.isPaused()).toBe(false);
    expect(root.classList.contains('is-resumed')).toBe(false);
  });
});

describe('helpers', () => {
  it('reads an image from a string or a Duda object', () => {
    expect(mediaUrl(' https://a.test/x.webp ')).toBe('https://a.test/x.webp');
    expect(mediaUrl({ url: 'https://a.test/y.webp' })).toBe('https://a.test/y.webp');
    expect(mediaUrl(undefined)).toBe('');
  });

  it('drops unsafe hrefs, keeps paths and anchors, opens other sites in a new tab', () => {
    document.body.innerHTML = '<a id="a" href="javascript:alert(1)">x</a><a id="b" href="/p">y</a><a id="c" href="https://other.example/z">z</a><a id="d" href="#faq">d</a>';
    const get = (id: string) => document.getElementById(id) as HTMLAnchorElement;
    ['a', 'b', 'c', 'd'].forEach((id) => cleanHref(get(id), safeUrl));
    expect(get('a').hasAttribute('href')).toBe(false);
    expect(get('b').getAttribute('href')).toBe('/p');
    expect(get('b').target).toBe('');
    expect(get('c').target).toBe('_blank');
    expect(get('c').rel).toBe('noopener noreferrer');
    expect(get('d').getAttribute('href')).toBe('#faq');
  });

  it('an address the URL parser rejects loses its href instead of throwing', () => {
    document.body.innerHTML = '<a id="e" href="https://">x</a>';
    const a = document.getElementById('e') as HTMLAnchorElement;
    expect(() => cleanHref(a, safeUrl)).not.toThrow();
    expect(a.hasAttribute('href')).toBe(false);
  });
});

describe('glueArrow', () => {
  it('joins a trailing arrow to the word before it with a no-break space', () => {
    const a = document.createElement('a');
    a.textContent = 'Explore connected technology ↗';
    glueArrow(a);
    expect(a.textContent).toBe('Explore connected technology ↗');
  });

  it('leaves links without a trailing arrow unchanged', () => {
    const a = document.createElement('a');
    a.innerHTML = 'Open <b>site</b>';
    glueArrow(a);
    expect(a.innerHTML).toBe('Open <b>site</b>');
  });
});
