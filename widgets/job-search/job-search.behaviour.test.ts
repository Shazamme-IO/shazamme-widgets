// @vitest-environment jsdom
// Runs the real job-search legacy.js against a stubbed SDK and job feed, drives the
// keyword box the way a candidate does (type, then leave the field) and reads back the
// location dropdowns the widget rendered.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8');

type JQuery = ((sel: unknown) => { val(v: string): JQueryChain }) & {
  getScript: (url: string, ok: () => void) => void;
};
type JQueryChain = { trigger(e: string): unknown };

const $ = createRequire(import.meta.url)('jquery') as JQuery;
$.getScript = (_url, ok) => ok();

interface Job { data: Record<string, string> }

const JOBS: Job[] = [
  { data: { jobName: 'Registered Nurse', state: 'NSW', city: 'Sydney', country: 'Australia' } },
  { data: { jobName: 'Truck Driver', state: 'VIC', city: 'Melbourne', country: 'Australia' } },
];

// fetchValues debounces 80ms and the keyword blur waits 250ms
const SETTLE_MS = 400;
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, SETTLE_MS));

async function mount(jobs: Job[], config: Record<string, unknown> = {}) {
  document.body.innerHTML = `
    <div id="w" class="job-search-root">
      <input data-autocomplete="keyword">
      <select data-filter="state"></select>
      <select data-filter="city"></select>
      <select data-filter="country"></select>
      <select data-filter="workTypeID"></select>
    </div>`;

  const widget = { log: () => widget, sub: () => widget, pub: () => undefined };
  Object.assign(globalThis, {
    $,
    Fuse: function Fuse(this: { search: () => [] }) { this.search = () => []; },
    shazamme: {
      ready: () => Promise.resolve(),
      site: () => Promise.resolve({ siteID: 'site1' }),
      fetch: () => Promise.resolve(jobs.map((j) => ({ data: { ...j.data } }))),
      bag: () => ({}),
      register: () => widget,
    },
  });

  const data = { config: { toggleJobName: true, LocationsPlaceholder: 'Search location', ...config }, siteId: 'site1' };
  new Function('element', 'data', `var f; ${src}`)(document.getElementById('w'), data);
  await settle();

  const options = (filter: string): string[] =>
    [...document.querySelectorAll(`[data-filter=${filter}] option`)].map((o) => o.textContent ?? '');

  const searchKeyword = async (keyword: string): Promise<void> => {
    $('[data-autocomplete=keyword]').val(keyword).trigger('change');
    await settle();
  };

  return { options, searchKeyword };
}

describe('job-search keyword with no matching jobs', () => {
  it('shows "No jobs available" in every location dropdown', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('zzzz');

    expect(w.options('state')).toEqual(['No jobs available']);
    expect(w.options('city')).toEqual(['No jobs available']);
    expect(w.options('country')).toEqual(['No jobs available']);
  });

  it('leaves non-location dropdowns on their normal placeholder', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('zzzz');

    expect(w.options('workTypeID')).toEqual(['All Work Types']);
  });

  it('uses NoJobsPlaceholder when the site configures one', async () => {
    const w = await mount(JOBS, { NoJobsPlaceholder: 'Nothing here' });
    await w.searchKeyword('zzzz');

    expect(w.options('state')).toEqual(['Nothing here']);
  });

  it('keeps the normal placeholder when the keyword matches jobs', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('nurse');

    expect(w.options('state')).toEqual(['Search location', 'NSW (1)']);
  });

  it('keeps the normal placeholder with no keyword', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('');

    expect(w.options('state')).toEqual(['Search location', 'NSW (1)', 'VIC (1)']);
  });
});

describe('job-search keyword matching', () => {
  it('matches a partial word inside the job title', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('nur');

    expect(w.options('state')).toEqual(['Search location', 'NSW (1)']);
  });

  it('ignores case', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('NURSE');

    expect(w.options('state')).toEqual(['Search location', 'NSW (1)']);
  });

  it('matches any of several comma-separated keywords', async () => {
    const w = await mount(JOBS);
    await w.searchKeyword('driver, nurse');

    expect(w.options('state')).toEqual(['Search location', 'NSW (1)', 'VIC (1)']);
  });

  it('does not match every keyword to a job with an empty field', async () => {
    const w = await mount([
      ...JOBS,
      { data: { jobName: 'Chef', tags: '', state: 'QLD', city: 'Brisbane', country: 'Australia' } },
    ]);
    await w.searchKeyword('zzzz');

    expect(w.options('state')).toEqual(['No jobs available']);
  });
});

describe('job-search geo field with a typed address and no suggestion picked', () => {
  interface Prediction { place_id: string; description: string }

  type Predict = (input: string) => Prediction[];
  const resolvedAs: Predict = (input) => [{ place_id: input, description: `${input} Resolved` }];

  async function mountGeo(predictions: Prediction[] | Predict, delayMs = 0) {
    const predict: Predict = typeof predictions === 'function' ? predictions : () => predictions;
    document.body.innerHTML = `
      <div id="w" class="job-search-root">
        <div class="gapi-map"></div>
        <input data-gapi="geo" data-gapi-text="geoAddress" id="geoSearch">
        <select data-filter="geoRange"><option value="50" selected>50</option></select>
        <div data-prediction></div>
        <button class="searchBtn">Search</button>
      </div>`;

    const published: Record<string, unknown>[] = [];
    const handlers: Record<string, (p: unknown) => void> = {};
    const widget = {
      log: () => widget,
      sub: (m: string, h: (p: unknown) => void) => { handlers[m] = h; return widget; },
      pub: (_m: string, p: Record<string, unknown>) => { published.push({ ...p }); },
    };

    Object.assign(globalThis, {
      $,
      Fuse: function Fuse(this: { search: () => [] }) { this.search = () => []; },
      google: {
        maps: {
          places: {
            AutocompleteService: function AutocompleteService(this: { getPlacePredictions: unknown }) {
              this.getPlacePredictions = (q: { input: string }, cb: (r: Prediction[]) => void) =>
                (delayMs > 0 ? setTimeout(() => cb(predict(q.input)), delayMs) : cb(predict(q.input)));
            },
            PlacesService: function PlacesService(this: { getDetails: unknown }) {
              this.getDetails = (_q: unknown, cb: (d: unknown) => void) =>
                cb({ geometry: { location: { lat: () => 37.74, lng: () => -84.29 } } });
            },
          },
        },
      },
      shazamme: {
        ready: () => Promise.resolve(),
        site: () => Promise.resolve({ siteID: 'site1' }),
        fetch: () => Promise.resolve(JOBS.map((j) => ({ data: { ...j.data } }))),
        bag: () => ({}),
        register: () => widget,
        gapi: () => ({ maps: () => Promise.resolve() }),
      },
    });

    const data = { config: { googleApiKey: 'k', showGeoSearch: true }, siteId: 'site1' };
    new Function('element', 'data', `var f; ${src}`)(document.getElementById('w'), data);
    await settle();

    const field = () => document.getElementById('geoSearch') as HTMLInputElement;
    const type = async (text: string): Promise<void> => {
      ($('#geoSearch') as unknown as { val(v: string): { trigger(e: string): unknown } }).val(text).trigger('keyup');
      await settle();
      $('#geoSearch').val(text).trigger('blur');
      await settle();
    };
    const tapSearch = async (): Promise<void> => {
      ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
      await settle();
    };

    const pick = async (text: string): Promise<void> => {
      ($('#geoSearch') as unknown as { val(v: string): { trigger(e: string): unknown } }).val(text).trigger('keyup');
      await settle();
      await settle(); // keyup debounce is 500ms
      ($('[data-prediction] .resultText:not(.close)') as unknown as { trigger(e: string): unknown }).trigger('click');
      await settle();
    };
    const editAndTapSearch = (text: string): void => {
      ($('#geoSearch') as unknown as { val(v: string): { trigger(e: string): unknown } }).val(text).trigger('keyup');
      ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    };

    return { field, type, tapSearch, pick, editAndTapSearch, published, handlers };
  }

  it('keeps the typed ZIP in the field after it loses focus', async () => {
    const w = await mountGeo([{ place_id: 'p1', description: 'Richmond, KY 40475, USA' }]);
    await w.type('40475');

    expect(w.field().value).toBe('40475');
  });

  it('sends the first suggestion as the geo filter on search', async () => {
    const w = await mountGeo([{ place_id: 'p1', description: 'Richmond, KY 40475, USA' }]);
    await w.type('40475');
    await w.tapSearch();

    expect(w.published.at(-1)).toMatchObject({
      geo: ['37.74,-84.29'],
      geoAddress: ['Richmond, KY 40475, USA'],
      geoRange: ['50'],
    });
    expect(w.field().value).toBe('Richmond, KY 40475, USA');
  });

  it('falls back to a location keyword when Google has no suggestion', async () => {
    const w = await mountGeo([]);
    await w.type('40475');
    await w.tapSearch();

    expect(w.published.at(-1)).toMatchObject({ location: ['40475'] });
    expect(w.published.at(-1)).not.toHaveProperty('geo');
  });

  it('searches the edited text, not a stale pick, when the visitor submits straight after editing', async () => {
    const w = await mountGeo(resolvedAs);
    await w.pick('Richmond');
    expect(w.field().value).toBe('Richmond Resolved');
    w.editAndTapSearch('Lexington');
    await settle();

    expect(w.published.at(-1)).toMatchObject({ geoAddress: ['Lexington Resolved'] });
  });

  it('keeps a picked suggestion as the filter when it is still in the field', async () => {
    const w = await mountGeo(resolvedAs);
    await w.pick('Richmond');
    await w.tapSearch();

    expect(w.published.at(-1)).toMatchObject({ geoAddress: ['Richmond Resolved'] });
  });

  it('submits once when search is tapped twice during the lookup', async () => {
    const w = await mountGeo(resolvedAs, 100);
    $('#geoSearch').val('40475');
    const tap = () => ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    tap();
    tap();
    await settle();

    expect(w.published).toHaveLength(1);
  });

  it('searches the tapped text but leaves the field alone when the visitor types on', async () => {
    const w = await mountGeo(resolvedAs, 100);
    $('#geoSearch').val('40475');
    ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    $('#geoSearch').val('4047');
    await settle();

    expect(w.published.at(-1)).toMatchObject({ geoAddress: ['40475 Resolved'] });
    expect(w.field().value).toBe('4047');
  });

  it('keeps typed text when Job Results publishes its first, empty filter', async () => {
    const w = await mountGeo(resolvedAs);
    $('#geoSearch').val('40475');
    w.handlers['job-search-set']({});

    expect(w.field().value).toBe('40475');
  });

  it('clears a picked address when Job Results publishes a filter without one', async () => {
    const w = await mountGeo(resolvedAs);
    await w.pick('Richmond');
    w.handlers['job-search-set']({});

    expect(w.field().value).toBe('');
  });

  it('starts a new search when the text is edited between taps', async () => {
    const w = await mountGeo(resolvedAs, 100);
    const tap = () => ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    $('#geoSearch').val('Sydney');
    tap();
    $('#geoSearch').val('Melbourne');
    tap();
    await settle();

    expect(w.published.map((p) => p.geoAddress)).toEqual([['Sydney Resolved'], ['Melbourne Resolved']]);
  });

  it('falls back to a location keyword when Google never answers', async () => {
    const w = await mountGeo(resolvedAs, 60_000);
    $('#geoSearch').val('40475');
    ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    await new Promise((r) => setTimeout(r, 4_500));

    expect(w.published.at(-1)).toMatchObject({ location: ['40475'] });
  }, 10_000);
});

describe('job-search with the geo field off', () => {
  it('submits the same filters as before, with no Google lookup', async () => {
    document.body.innerHTML = `
      <div id="w" class="job-search-root">
        <input data-autocomplete="keyword" data-submit>
        <button class="searchBtn">Search</button>
      </div>`;

    const published: Record<string, unknown>[] = [];
    const widget = {
      log: () => widget,
      sub: () => widget,
      pub: (_m: string, p: Record<string, unknown>) => { published.push({ ...p }); },
    };

    Object.assign(globalThis, {
      $,
      google: undefined,
      Fuse: function Fuse(this: { search: () => [] }) { this.search = () => []; },
      shazamme: {
        ready: () => Promise.resolve(),
        site: () => Promise.resolve({ siteID: 'site1' }),
        fetch: () => Promise.resolve(JOBS.map((j) => ({ data: { ...j.data } }))),
        bag: () => ({}),
        register: () => widget,
      },
    });

    const data = { config: { toggleJobName: true }, siteId: 'site1' };
    new Function('element', 'data', `var f; ${src}`)(document.getElementById('w'), data);
    await settle();

    $('[data-autocomplete=keyword]').val('nurse').trigger('change');
    ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    await settle();

    expect(published).toEqual([{ keyword: ['nurse'] }]);
  });
});

describe('job-search with the geo field on but no Google key', () => {
  async function mountNoKey(config: Record<string, unknown> = { googleApiKey: '', showGeoSearch: true }) {
    document.body.innerHTML = `
      <div id="w" class="job-search-root">
        <input data-gapi="geo" data-gapi-text="geoAddress" id="geoSearch">
        <select data-filter="location"><option value=""></option><option value="Sydney">Sydney</option></select>
        <button class="searchBtn">Search</button>
      </div>`;

    const published: Record<string, unknown>[] = [];
    const widget = {
      log: () => widget,
      sub: () => widget,
      pub: (_m: string, p: Record<string, unknown>) => { published.push({ ...p }); },
    };

    Object.assign(globalThis, {
      $,
      google: undefined,
      Fuse: function Fuse(this: { search: () => [] }) { this.search = () => []; },
      shazamme: {
        ready: () => Promise.resolve(),
        site: () => Promise.resolve({ siteID: 'site1' }),
        fetch: () => Promise.resolve(JOBS.map((j) => ({ data: { ...j.data } }))),
        bag: () => ({}),
        register: () => widget,
      },
    });

    const data = { config, siteId: 'site1' };
    new Function('element', 'data', `var f; ${src}`)(document.getElementById('w'), data);
    await settle();

    return published;
  }

  const tapSearch = async (): Promise<void> => {
    ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    await settle();
  };

  it('sends the typed ZIP as a location keyword', async () => {
    const published = await mountNoKey();
    $('#geoSearch').val(' 2000 ');
    ($('.searchBtn') as unknown as { trigger(e: string): unknown }).trigger('click');
    await settle();

    expect(published).toEqual([{ location: ['2000'] }]);
  });

  it('sends no location when the field is empty or only spaces', async () => {
    const published = await mountNoKey();
    $('#geoSearch').val('   ');
    await tapSearch();

    expect(published).toEqual([{}]);
  });

  it('keeps a location chosen in another control over the typed text', async () => {
    const published = await mountNoKey();
    $('[data-filter=location]').val('Sydney').trigger('change');
    $('#geoSearch').val('2000');
    await tapSearch();

    expect(published).toEqual([{ location: ['Sydney'] }]);
  });

  it('ignores a leftover geo field when Geo Search is off', async () => {
    const published = await mountNoKey({ googleApiKey: 'k', showGeoSearch: false });
    $('#geoSearch').val('2000');
    await tapSearch();

    expect(published).toEqual([{}]);
  });
});
