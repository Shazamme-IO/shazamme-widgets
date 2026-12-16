# Better Together — Duda setup

Karen's widget for the Studio "Unlock the power of Shazamme." accordion with the per-pair visual swap, from the Shazamme 2027 widget request v01 (Iris, approved by Rick in decisions v02). Its JS is the bundle built from `index.ts` with the shared `core/motion.ts` (Pause / Resume, offscreen pause, reduced motion); Duda keeps only the template, the CSS and a loader stub. No Shazamme SDK (`settings.json` `"sdk": false`), no network calls.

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

Pairs, text and links render in the HTML tab as `<details>`, so they work by keyboard before the script loads. The eight default visuals are transparent WebP renders of the Studio scenes; upload them to the site before using the default image addresses. Link fields are plain text addresses (a page path or https://), printed straight into the HTML; the script removes any address that is not http(s), a site path or an #anchor. `port.test.ts` keeps `settings.json`, the prompts and `index.ts` in step, and checks every Design Editor selector exists in the CSS.

## Accessibility: pause control (WCAG 2.2.2)

Keep "Show the pause button" on whenever motion runs for longer than 5 seconds (WCAG 2.2.2 Pause, Stop, Hide). The float, drift, sweep and tilt all loop, so turn the button off only when every motion setting for this placement is off. The widget also starts paused for visitors who ask for reduced motion and pauses itself while offscreen.

## Shipping a change

1. Edit the TypeScript, then `npm run check` and commit `dist/better-together`.
2. Set `TAG` in `duda-paste-jsdelivr.js` to the next free `v0.1.x`. After the merge, tag the merge commit with it and check the jsDelivr URL returns 200 with the new code.
3. Repaste the stub only when `TAG` changed. Sites don't need republishing.
