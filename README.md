# shazamme-widgets

Permanent home for Shazamme's Duda widgets. One shared `core/`, many widgets,
each built to a self-contained bundle and served version-pinned from CloudFront
(`sdk.shazamme.io`). Duda keeps only the widget's **HTML template + CSS + a
one-line loader** — all JS lives here.

Generalizes the `shazamme-widget-test` proof-of-concept from one widget to many.

## Why

The legacy `duda-widget` repo is ~55 monolithic files, each re-declaring its own
fetch/cache/pub-sub layer (`job-results.js` alone is 112KB). That duplication is
why widgets are slow to write and slow to load. Here, that layer is written once
in `core/` and every widget imports it.

## Layout

```
core/         shared layer — fetch/cache/pubsub, config, dom, hierarchy, maps
widgets/      one folder per widget: index + template.hbs + styles.css + settings.json
build/        esbuild: each widget -> dist/<name>/<ver>/widget[.min].js
scripts/      validate.mjs (syntax + URL gate), deploy.mjs (S3 + CloudFront)
widgets/<name>/duda-paste.js   the paste-into-Duda loader for that widget
_reference/   the 3 production widgets, verbatim — reverse-engineering source + rollback
```

## Delivery & versioning

CloudFront path: `sdk.shazamme.io/js/widget/<name>/<version>/widget.min.js`.
A new version is a new S3 path — live instantly, zero risk to existing versions
(same immutable model as the screening plugin). The Duda loader pins one version
string; roll-forward/back = change that string.

## Status

Bootstrapping. First step: reverse-engineer the 3 widgets in `_reference/`,
extract `core/`, and rebuild ONE clean widget end-to-end.

## Site Configuration: responsive QA probe

`widgets/site-config` carries a responsive QA probe for Shazamme's client MCP (contract:
`shazamme-backend-clientmcp/docs/client-mcp-build-contract.md`, section 4). The client's own browser
measures their draft pages at up to 13 widths; no server, AI call or external service is involved.

- Activation is one line at the top of `legacy.js` (`shazQaProbe()`), bound by `build/build.mjs` from
  `widgets/site-config/qa-probe.ts` (a legacy body cannot `import`). It does nothing unless the URL hash starts
  with `#shz-qa=`, `window.opener` exists, the page is not a probe frame (`shz_qa_frame=1`), and the decoded
  payload passes every check in `qa-payload.ts` (UUID run, 32 to 128 char token, allowlisted origin, base equal
  to this page's `/site/<id>`, at most 100 safe paths, at most 13 integer widths from 320 to 1920). Then it
  clears the hash with `history.replaceState`, so the token never stays in the URL.
- For each page and width it makes a same-origin iframe (`width x 900`, `?preview=true&shz_qa_frame=1`), waits
  for load plus 1500 ms, scrolls once to wake lazy content, measures, and removes it. Results go only to
  `window.opener.postMessage(msg, payload.origin)`. It never fetches and never reads cookies or storage.
- Rules live in `qa-layout.ts` (O V C T S G), `qa-controls.ts` (K), `qa-buttons.ts` (BTN), `qa-focus.ts`
  (FOCUS), `qa-edges.ts` and `qa-widgets.ts` (ported from `six-tests.mjs` and `widget-probe.mjs`). Bump
  `QA_PROBE_VERSION` in `qa-limits.ts` whenever a rule changes.
- Limits: a script cannot press the Tab key, so RQA-FOCUS focuses each element with `el.focus()` and compares
  computed styles. It proves a focus style exists; it does not prove focus order, traps or keyboard menus. Those
  still need a real Tab pass (Quinn check 20). A single fresh load per width also cannot reproduce faults that
  only appear while dragging the window edge.
- Tests: `qa-*.test.ts` (jsdom has no layout, so boxes are mocked). `qa-legacy.behaviour.test.ts` proves a page
  with no hash behaves exactly as before.
