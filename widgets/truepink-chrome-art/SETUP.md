# TruePink Chrome Art — Duda setup

Karen's widget for the Shazamme 2027 Studio chrome ribbon (home hero and closing band), from the Shazamme 2027 widget request v01 (Iris, approved by Rick in decisions v02). Its JS is the bundle built from `index.ts` with the shared `core/motion.ts` (Pause / Resume, offscreen pause, reduced motion); Duda keeps only the template, the CSS and a loader stub. No Shazamme SDK (`settings.json` `"sdk": false`), no network calls.

## Paste into Widget Builder

| Duda box | File |
|---|---|
| HTML | `content.hbs` |
| JavaScript | `duda-paste-jsdelivr.js` (switch to `duda-paste.js` once the CloudFront deploy is done) |
| CSS | `duda-css.reference.css` |
| Desktop CSS | `duda-css.desktop.reference.css` |
| Mobile CSS | `duda-css.mobile.reference.css` |
| Duda AI (1 of 2) | `duda-ai-prompt-1-content.md` |
| Duda AI (2 of 2) | `duda-ai-prompt-2-design.md` |

The image is in the HTML tab (it is the hero LCP, eager, with width and height). The fallback image (`https://irp.cdn-website.com/aa27d590/dms3rep/multi/ribbon-floating.webp`, 711 x 275) is the Shazamme 2027 site's own ribbon: on any other site, set Artwork image, Image width and Image height. An empty Maximum width falls back to 880px. The sweep mask needs the image host to send CORS headers; irp.cdn-website.com sends `access-control-allow-origin: *`. Link fields are plain text addresses (a page path or https://), printed straight into the HTML; the script removes any address that is not http(s), a site path or an #anchor. `port.test.ts` keeps `settings.json`, the prompts and `index.ts` in step, and checks every Design Editor selector exists in the CSS.

## Accessibility: pause control (WCAG 2.2.2)

Keep "Show the pause button" on whenever motion runs for longer than 5 seconds (WCAG 2.2.2 Pause, Stop, Hide). The float, drift, sweep and tilt all loop, so turn the button off only when every motion setting for this placement is off. The widget also starts paused for visitors who ask for reduced motion and pauses itself while offscreen.

## Shipping a change

1. Edit the TypeScript, then `npm run check` and commit `dist/truepink-chrome-art`.
2. Set `TAG` in `duda-paste-jsdelivr.js` to the next free `v0.1.x`. After the merge, tag the merge commit with it and check the jsDelivr URL returns 200 with the new code.
3. Repaste the stub only when `TAG` changed. Sites don't need republishing.
