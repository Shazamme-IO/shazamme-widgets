# Showcase Filter — Duda setup

Karen's widget for the Studio client website gallery (/customer-showcase, website designs) and the home portfolio, filtered by market and type, from the Shazamme 2027 widget request v01 (Iris, approved by Rick in decisions v02). Its JS is the bundle built from `index.ts` with the shared `core/motion.ts` (Pause / Resume, offscreen pause, reduced motion); Duda keeps only the template, the CSS and a loader stub. No Shazamme SDK (`settings.json` `"sdk": false`), no network calls.

## Paste into Widget Builder

| Duda box | File |
|---|---|
| HTML | `content.hbs` |
| JavaScript | `duda-paste-jsdelivr.js` (switch to `duda-paste.js` once the CloudFront deploy is done) |
| CSS | `duda-css.reference.css` |
| Desktop CSS | `duda-css.desktop.reference.css` |
| Mobile CSS | `duda-css.mobile.reference.css` |
| Duda AI (1 of 3) | `duda-ai-prompt-1-items.md` |
| Duda AI (2 of 3) | `duda-ai-prompt-2-options.md` |
| Duda AI (3 of 3) | `duda-ai-prompt-3-design.md` |

Every card, name and link renders in the HTML tab. The script builds two button groups (`role="group"`, `aria-pressed`) from the cards' own markets and types and announces the count in a polite live region after a choice. Nothing moves on its own, so there is no pause button. Link fields are plain text addresses (a page path or https://), printed straight into the HTML; the script removes any address that is not http(s), a site path or an #anchor. `port.test.ts` keeps `settings.json`, the prompts and `index.ts` in step, and checks every Design Editor selector exists in the CSS.

## Accessibility: pause control (WCAG 2.2.2)

Nothing in this widget moves on its own, so it needs no pause button. If a future change adds motion that runs for longer than 5 seconds, it must ship with a Pause / Resume button that stays on (WCAG 2.2.2 Pause, Stop, Hide).

## Shipping a change

1. Edit the TypeScript, then `npm run check` and commit `dist/showcase-filter`.
2. Set `TAG` in `duda-paste-jsdelivr.js` to the next free `v0.1.x`. After the merge, tag the merge commit with it and check the jsDelivr URL returns 200 with the new code.
3. Repaste the stub only when `TAG` changed. Sites don't need republishing.
