// @vitest-environment jsdom
// Runs the real enableProximitySearch from legacy.js against a stubbed Google Places,
// types into the geo filter the way a visitor does (type, then leave the field) and
// reads back the filter the results are shown with.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'legacy.js'), 'utf8');

new Function(readFileSync(createRequire(import.meta.url).resolve('jquery/dist/jquery.js'), 'utf8'))();
const jQuery = (window as unknown as { jQuery: JQueryLike }).jQuery;

type JQueryLike = ((sel: unknown) => { val(v?: string): never; trigger(e: string): unknown }) & Record<string, unknown>;

function extract(name: string): string {
  const start = src.indexOf(`let ${name} = `);
  expect(start, `${name} not found`).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1) + ';';
  }
  throw new Error(`${name} not terminated`);
}

interface Prediction { place_id: string; description: string }
type Filter = Record<string, unknown[]>;

// keyup debounce is 500ms, blur waits 300ms
const settle = (ms = 700): Promise<void> => new Promise((r) => setTimeout(r, ms));

function mount(predict: (input: string) => Prediction[], startFilter: Filter = {}) {
  document.body.innerHTML = `
    <div id="w">
      <div id="shmMap"></div>
      <div class="section-keyword-search">
        <input data-gapi="geo" data-gapi-text="geoAddress" id="geo">
        <div data-prediction></div>
        <input data-filter="geoRange" value="25">
      </div>
    </div>`;

  const refreshes: Filter[] = [];
  const state: { activeFilter: Filter } = { activeFilter: { ...startFilter } };

  const google = {
    maps: {
      places: {
        AutocompleteService: function AutocompleteService(this: { getPlacePredictions: unknown }) {
          // Google answers asynchronously
          this.getPlacePredictions = (q: { input: string }, cb: (r: Prediction[], s: string) => void) =>
            setTimeout(() => {
              const r = predict(q.input);
              cb(r, r.length > 0 ? 'OK' : 'ZERO_RESULTS');
            }, 10);
        },
        PlacesService: function PlacesService(this: { getDetails: unknown }) {
          this.getDetails = (_q: unknown, cb: (d: unknown, s: string) => void) =>
            cb({ geometry: { location: { lat: () => 37.74, lng: () => -84.29 } } }, 'OK');
        },
      },
    },
  };

  const run = new Function(
    '$', 'google', 'ux', 'state', 'showJobs', 'showFilters', 'shazamme',
    `const GEO_RESOLVE_TIMEOUT_MS = 4000;
     const logPlacesStatus = () => {};
     with (state) { ${extract('enableProximitySearch')} enableProximitySearch(); }`,
  );

  run(
    jQuery,
    google,
    { el: jQuery('#w') },
    state,
    () => refreshes.push(JSON.parse(JSON.stringify(state.activeFilter))),
    () => undefined,
    { pub: () => undefined },
  );

  const field = () => document.getElementById('geo') as HTMLInputElement;
  const type = async (text: string): Promise<void> => {
    jQuery('#geo').val(text);
    jQuery('#geo').trigger('keyup');
    await settle();
    jQuery('#geo').trigger('blur');
    await settle();
  };

  return { field, type, refreshes, filter: () => state.activeFilter };
}

const resolvedAs = (input: string): Prediction[] => [{ place_id: input, description: `${input} Resolved` }];

describe('job-results geo filter with a typed address and no suggestion picked', () => {
  it('filters on the first suggestion and shows it in the field', async () => {
    const w = mount(resolvedAs);
    await w.type('40475');

    expect(w.filter()).toMatchObject({
      geo: [{ lat: 37.74, lon: -84.29 }],
      geoAddress: ['40475 Resolved'],
      geoRange: ['25'],
    });
    expect(w.field().value).toBe('40475 Resolved');
  });

  it('refreshes once on blur, with the resolved location already applied', async () => {
    const w = mount(resolvedAs);
    const before = w.refreshes.length;
    await w.type('40475');

    expect(w.refreshes.slice(before)).toHaveLength(1);
    expect(w.refreshes.at(-1)).toHaveProperty('geo');
  });

  it('resolves the text again when its filter was cleared elsewhere', async () => {
    const w = mount(resolvedAs);
    await w.type('40475');
    delete w.filter().geo;
    jQuery('#geo').trigger('blur');
    await settle();

    expect(w.filter()).toHaveProperty('geo');
  });

  it('filters on the typed text when Google has no match, so field and results agree', async () => {
    const w = mount(() => []);
    await w.type('Xyzzy');

    expect(w.filter()).toMatchObject({ location: ['xyzzy'] });
    expect(w.field().value).toBe('Xyzzy');
  });

  it('drops its own location keyword when the visitor clears the field', async () => {
    const w = mount(() => []);
    await w.type('Xyzzy');
    await w.type('');

    expect(w.filter()).not.toHaveProperty('location');
  });

  it('leaves a location it did not set alone', async () => {
    const w = mount(() => []);
    await w.type('Xyzzy');
    w.filter().location = ['texas'];
    await w.type('');

    expect(w.filter()).toMatchObject({ location: ['texas'] });
  });
});
